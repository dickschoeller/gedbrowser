# Copilot Instructions for gedbrowser

## Overview

**gedbrowser** is a multi-module genealogy application that displays GEDCOM file data in a web browser. The stack includes:
- **Backend**: Spring Boot (Java 25) with REST APIs
- **Frontend**: Angular 22 standalone components
- **Database**: MongoDB
- **Geo Services**: Separate microservice for geocoding and mapping
- **Build Tool**: Maven (parent pom.xml coordinates all modules)

The application loads GEDCOM files, stores them in MongoDB, and provides a web UI for browsing genealogy data with role-based access control.

## Build, Test, and Lint Commands

### Full Multi-Module Build
```bash
mvn clean install                        # Build all modules, run tests
mvn clean verify                         # Build, test, and run static analysis (SonarQube)
mvn clean install -DskipTests            # Build without running tests
mvn clean install -DskipITs             # Build without integration tests
```

### Individual Module Operations
```bash
# Java modules (gedbrowserng, geoservice, etc.)
cd gedbrowserng
mvn clean install
mvn test                                 # Run unit tests for this module only
mvn verify                               # Build + test + SonarQube analysis

# Frontend (Angular/TypeScript) - uses yarn
cd gedbrowserng-frontend
yarn test                                # Run tests once (via vitest)
yarn run test-watch                      # Run tests in watch mode
yarn build                               # Build for production
mvn clean install                        # Build and install as Maven artifact
```

### Running Tests in IDE
```bash
# From Maven: Run tests in IDE with Maven support
# Run as JUnit test: Right-click on test class or method in IDE

# TypeScript tests: Use vitest integration in IDE
```

### Single Test Execution
```bash
# Java
mvn -Dtest=PersonsControllerTest test

# TypeScript (yarn)
yarn test -- PersonService.spec.ts
# or in watch mode:
yarn run test-watch -- PersonService.spec.ts
```

### Linting and Code Quality
```bash
# Frontend (yarn)
yarn lint                                # ESLint; output: lint-output.json

# Java (via Maven): checkstyle, spotbugs, PMD are run automatically during verify
mvn clean verify                         # Runs all static analysis
```

### Running the Application Locally
```bash
# Backend requires MongoDB running
# Start MongoDB (via Docker or native)
docker run --rm -p 27017:27017 mongo:4.4

# Run main application (port 8080)
cd gedbrowserng
mvn clean install
java -jar target/gedbrowser-1.3.0-RC3-SNAPSHOT.jar
# or from IDE: Run org.schoellerfamily.gedbrowser.api.Application

# Run geoservice separately (port 8082)
cd geoservice
mvn clean install
java -jar target/geoservice-*.jar

# Frontend dev server (port 4200) - only needed during frontend development
cd gedbrowserng-frontend
yarn start
# Then navigate to http://localhost:4200/
```

### Configuration and Deployment
```bash
# Default config location:
gedbrowserng/src/main/resources/application.yml

# Environment variables for Docker:
export GEDBROWSER_HOME=/var/lib/gedbrowser
export DATA_DIR=~/data
export GEOSERVICE_PORT=8082

# Key ports:
# 8080 - Main gedbrowser application
# 8081 - Management port (health, info, mappings, restore endpoints)
# 8082 - Geoservice microservice
# 4200 - Frontend dev server
# 27017 - MongoDB (default)
```

## Architecture

### Module Organization
```
gedbrowser/
├── gedbrowser-datamodel/      # Core data models (Person, Source, Family, etc.)
├── gedbrowser-reader/         # GEDCOM file parsing and loading
├── gedbrowser-writer/         # Data serialization and export
├── gedbrowser-dao/            # Data access object interfaces
├── gedbrowser-mongo-dao/      # MongoDB implementation of DAOs
├── gedbrowser-analytics/      # Statistics and analytics queries
├── gedbrowser-security/       # JWT token helpers (HS512 HMAC)
├── gedbrowserng/              # Main Spring Boot application (APIs, controllers)
├── gedbrowserng-frontend/     # Angular 22 UI
├── geoservice/                # Geo geocoding/mapping microservice
├── geoservice-common/         # Shared geo models
├── geoservice-client/         # HTTP client for geo service
├── geoservice-persistence/    # Geo persistence interfaces
└── geoservice-persistence-mongo/ # Geo MongoDB implementation
```

### Backend Architecture

**REST API Endpoints** (in `gedbrowserng/src/main/java/org/schoellerfamily/gedbrowser/api/controller/`):
- `PersonsController` - Person lookups, queries
- `SourcesController` - Source/document management
- `ChildrenController` - Family relationships (children)
- `SpousesController` - Marriage/spouse relationships
- `MapKeyController` - Google Maps API keys
- `RestoreController` - GEDCOM reload functionality (management port 8081)

**Data Models** (in `gedbrowser-datamodel`):
- Use **visitor pattern** for data traversal (PersonVisitor, PersonConfidentialVisitor)
- Confidential data filtering via `PersonConfidentialVisitor`
- Models include GEDCOM-style IDs (I001, F001, etc.)

**Security**:
- JWT-based authentication via `gedbrowser-security` module
- Role-based access control (USER, ADMIN roles)
- Credentials stored in `userFile.csv` (username, first name, last name, email, password, roles)
- HS512 HMAC signing; configurable secret in `application.yml` (key: `jwt.secret`)
- For production: use 64-byte Base64-encoded key; for dev: short strings are auto-expanded via SHA-512

**Database**:
- MongoDB for persistence
- DAOs in `gedbrowser-mongo-dao` module
- GEDCOM data lazy-loaded from files into MongoDB on first access
- Reload via management endpoint `/actuator/restore`

### Frontend Architecture

**Technologies**:
- Angular 22 with standalone components
- TypeScript 6.0
- Vitest for unit testing (recently migrated from Karma/Jasmine)
- PrimeNG 22 + Angular Material for UI
- RxJS for reactive programming
- HttpClient with credentials: `withCredentials: true`

**Directory Structure** (in `gedbrowserng-frontend/src/app/`):
- `components/` - Reusable UI components (dialogs, tables, galleries, menus)
- `services/` - API services (extend `ServiceBase<T>`)
- `models/` - API data models (`ApiPerson`, `ApiSource`, etc.)
- `interfaces/` - Behavioral contracts (`RefreshPerson`, `HasPerson`, etc.)
- `guards/` - Route guards for auth/authorization
- `utils/` - Helper utilities
- `bases/` - Base classes for components
- `modules/` - Feature modules

**Output**:
- Production build output: `ui-src/META-INF/resources/` (for Maven packaging)
- Served by Spring Boot at application root when packaged
- Dev server runs on port 4200

### Geoservice Microservice

**Purpose**: Geocoding and Google Maps integration
- Calls Google Maps API for coordinates and place data
- Separate process (port 8082) decouples from main gedbrowser
- Used by frontend for location-based features

## Key Conventions

### Java Service/DAO Pattern
- DAOs inherit from base interface in `gedbrowser-dao`
- Implementations in `gedbrowser-mongo-dao` using Spring Data MongoDB
- Use `@Repository` annotation
- Return types: `Optional<T>`, `List<T>`, or `long` (for counts)

### REST Controllers
- Extend Spring's `RestController`
- Use `@RequestMapping` for URL patterns; map to database name param
- Example: `@GetMapping("/{db}/persons/{id}")` retrieves person by ID from specified database
- Return `ResponseEntity<ApiObject>` or `ResponseEntity<List<ApiObject>>`
- Handle 404 cases with `.orElseThrow(() -> new ResponseStatusException(...))`

### Java Testing
- Unit tests in `src/test/java` mirroring source structure
- Use JUnit 5 (Jupiter), Mockito for mocks
- Test files: `*Test.java` or `*Tests.java`
- Run via `mvn test` or IDE JUnit runner

### Frontend Services
- Extend `ServiceBase<T>` where `T` is the API model type
- Use `@Injectable()` decorator
- Implement abstract `url(db: string): string` to define API endpoint
- Use `HttpClient` with `{ withCredentials: true }` for auth
- Return Observables from methods
- Include logging via `console.info()` and `console.error()`

```typescript
@Injectable()
export class PersonService extends ServiceBase<ApiPerson> {
  constructor(@Inject(HttpClient) http: HttpClient) {
    super(http);
  }
  
  url(db: string): string {
    return this.baseUrl(db) + '/persons';
  }
}
```

### Frontend Testing (Vitest)
- Tests run serially (`pool: 'threads', fileParallelism: false`) to avoid zone.js conflicts
- Use vitest globals: `describe`, `it`, `expect`, `beforeEach`, `vi`
- Configuration: `vitest.config.ts`; setup file: `src/test.ts`
- Coverage thresholds: statements 90%, branches 80%, functions 85%, lines 90%
- Reference: `VITEST_MIGRATION.md` for migration details

```typescript
import { describe, it, expect, beforeEach, vi } from 'vitest';

describe('PersonService', () => {
  let service: PersonService;
  
  beforeEach(() => {
    service = new PersonService(mockHttpClient);
  });
  
  it('should fetch a person', async () => {
    const result = service.getById('I001');
    expect(result).toBeDefined();
  });
});
```

### Frontend Components
- Use standalone components: `standalone: true` with explicit `imports: [...] `
- Implement Angular lifecycle hooks (OnInit, OnDestroy, etc.)
- Manage subscriptions with explicit unsubscribe or `takeUntil` pattern
- Use `@Input()` and `@Output()` for communication
- Component styles: inline in decorator or separate files
- PrimeNG components (Dialog, Table, Menu, etc.) are primary UI library

### Frontend Component Interfaces
- Create interfaces for behavior contracts (e.g., `RefreshPerson`, `HasPerson`)
- Multiple components implement same interface to ensure consistency
- Example: `RefreshPerson` interface ensures components can refresh person data
- Stored in `src/app/interfaces/` with optional corresponding `.spec.ts` files

### Frontend Dialog Components
- Use PrimeNG `DialogModule` and `Dialog` service
- Pass data via dialog config: `this.dialogService.open(MyComponent, { data: {...} })`
- Access data via `@Inject(DynamicDialogConfig) public config`
- Emit results: `DynamicDialogRef.close(result)`

### Error Handling
- Java: Use `ResponseStatusException` for HTTP errors; log with `SLF4J`
- Frontend: Use RxJS `catchError()` and `throwError()`; log via `console.error()` with context

## Important Notes

### GEDCOM Integration
- GEDCOM files are loaded from `${GEDBROWSER_HOME}/*.ged` (default: `/var/lib/gedbrowser/`)
- Files are parsed once and stored in MongoDB
- Reload via management endpoint (port 8081): `POST /actuator/restore`
- GEDCOM IDs (I001, F001, etc.) are preserved as string identifiers

### Security Configuration
- JWT secret configured in `application.yml`: `jwt.secret`
- For dev: short strings auto-expanded via SHA-512 to 64 bytes
- For production: provide 512-bit Base64-encoded key
- Example key generation: `openssl rand -base64 64`
- User file format: `username,first name,last name,email,password,role,...`
- Supported roles: `USER`, `ADMIN`

### Frontend-Backend Integration
- Frontend calls backend APIs prefixed with `/gedbrowserng` (via `server.servlet.context-path`)
- All HTTP requests include credentials for auth
- API calls pass `db` parameter for multi-database support
- Frontend must be built via `mvn clean install` for Spring Boot to pick up latest artifact

### Development Workflow
1. Make backend changes in Java modules → `mvn clean install` from module
2. Make frontend changes in Angular → `yarn start` for dev server (port 4200) or `yarn build` for production
3. After frontend changes, run `mvn clean install` in `gedbrowserng-frontend/` to install artifact
4. Run main app: `java -jar gedbrowserng/target/gedbrowser-*.jar`
5. Run all tests: `mvn clean verify` from root (includes frontend yarn test via Maven)

### Ports and Services
| Port | Service |
|------|---------|
| 8080 | Main gedbrowser application (web UI + APIs) |
| 8081 | gedbrowserng management port (actuator endpoints) |
| 8082 | Geoservice microservice (geocoding) |
| 4200 | Frontend dev server (ng serve) |
| 27017 | MongoDB (default) |

### Linting and Code Quality
- **Java**: Checkstyle, SpotBugs, PMD run automatically during `mvn verify`
- **Frontend**: ESLint via `npm run lint` (output: `lint-output.json`)
- SonarQube integration via `sonar-maven-plugin` (requires `SONAR_TOKEN`)
- Coverage reports via Jacoco (Java) and vitest (TypeScript)
- Published to Coveralls.io via GitHub Actions

### Docker Deployment
```bash
# Build/run full stack with Docker
export DATA_DIR=~/data
export GEDBROWSER_HOME=/var/lib/gedbrowser

# 1. MongoDB
docker run --rm -v ${DATA_DIR}:/data/db --name mongo -p 27017:27017 -d mongo:4.4

# 2. Geoservice
docker run --link mongo:mongo -v ${GEDBROWSER_HOME}:/var/lib/gedbrowser \
  -p 8086:8080 --name geoservice -d dickschoeller/geoservice

# 3. Gedbrowser
docker run --link geoservice:geoservice --link mongo:mongo \
  -v ${GEDBROWSER_HOME}:/var/lib/gedbrowser \
  -p 8080:8080 -p 8081:8081 --name gedbrowser -d dickschoeller/gedbrowser

# Access at http://localhost:8080
```

## Common Tasks

### Add a New REST Endpoint
1. Create controller in `gedbrowserng/src/main/java/.../api/controller/`
2. Use `@RestController` and `@RequestMapping`
3. Inject service or DAO via constructor
4. Use `ResponseEntity<ApiModel>` return type
5. Add unit test in parallel test directory

### Add a New Angular Component
1. Create component in `gedbrowserng-frontend/src/app/components/`
2. Use `standalone: true` and import dependencies explicitly
3. If it needs API data, inject service (extends `ServiceBase<T>`)
4. Add `.spec.ts` test file and test with vitest
5. Run `npm run test` to verify

### Update GEDCOM Data
1. Place `.ged` file in `${GEDBROWSER_HOME}/`
2. Restart gedbrowser or call management API: `POST http://localhost:8081/actuator/restore`
3. Check logs for parse errors

### Configure JWT Secret
1. Generate key: `openssl rand -base64 64`
2. Set in `application.yml` or env var: `jwt.secret=<base64-string>`
3. Restart application

## References

- **README.md**: Installation, Docker deployment, tech stack overview
- **gedbrowser-security/README.md**: JWT configuration details
- **gedbrowserng-frontend/VITEST_MIGRATION.md**: Vitest setup and migration notes
- **gedbrowserng-frontend/.github/copilot-instructions.md**: Frontend-specific guidance
- Maven POM files: Dependency versions, build plugins, profiles
- SonarQube: https://sonarcloud.io/summary/new_code?id=dickschoeller_gedbrowser
- Coverage: https://coveralls.io/github/dickschoeller/gedbrowser

