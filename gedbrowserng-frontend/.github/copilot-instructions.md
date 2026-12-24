# Copilot Instructions for gedbrowserng-frontend

## Overview

This is an **Angular 22** frontend for gedbrowser, a Spring Boot application that displays genealogy data from GEDCOM files using MongoDB. The frontend is built as a standalone web application and packaged as a Maven artifact for integration with the Java backend.

## Build, Test, and Lint Commands

### Development Server
```bash
npm run start  # or: ng serve
# Navigate to http://localhost:4200/
```

### Build
```bash
npm run build
# Production output goes to: ui-src/META-INF/resources/
```

Build for Maven (installs to local Maven repository):
```bash
mvn -DskipTests clean install
```

### Testing
**Run all tests once:**
```bash
npm test  # or: vitest --run
```

**Run tests in watch mode:**
```bash
npm run test-watch  # or: vitest
```

**Run specific test file:**
```bash
vitest --run src/app/services/person.service.spec.ts
```

**Run with coverage report:**
```bash
vitest --coverage --run
```

### Linting
```bash
npm run lint
# Output: lint-output.json
```

## Architecture

### Frontend Structure
- **src/app/components/** - Reusable UI components (dialogs, menus, galleries, etc.)
- **src/app/services/** - API services inheriting from `ServiceBase<T>`
- **src/app/models/** - Data models for API objects (`ApiPerson`, `ApiSource`, etc.)
- **src/app/interfaces/** - Component interfaces for behavior contracts (e.g., `RefreshPerson`, `HasPerson`, `RefreshSource`)
- **src/app/guards/** - Route guards for authentication/authorization
- **src/app/utils/** - Utility classes and helpers
- **src/app/bases/** - Base classes for components
- **src/app/modules/** - Feature modules

### Key Technologies
- **Angular 22** with standalone components
- **TypeScript 6.0**
- **RxJS** for reactive programming
- **Vitest** for unit testing (recently migrated from Karma/Jasmine)
- **ESLint** for linting
- **PrimeNG 22** for UI components
- **Angular Material** for additional components
- **jsdom** for DOM testing environment
- **Maven frontend-maven-plugin** for Node/Yarn management

### Integration with Backend
The frontend is built to `ui-src/META-INF/resources/` for production. This output is then packaged as a JAR artifact and included in the Spring Boot `gedbrowserng` application, which serves it at the application root.

## Key Conventions

### Services
- Extend `ServiceBase<T>` where `T` is the API model type
- Use `@Injectable()` decorator
- Implement abstract `url(db: string)` method to define the API endpoint
- Use `HttpClient` with credentials: `{ withCredentials: true }`
- Return Observables from methods
- Include logging via `console.info()` and `console.error()` with API context

```typescript
@Injectable()
export class PersonService extends ServiceBase<ApiPerson> {
  constructor(@Inject(HttpClient) http: HttpClient) {
    super(http);
  }
  
  url(db): string {
    return this.baseUrl(db) + '/persons';
  }
}
```

### Testing with Vitest
- Use `vitest` globals instead of Jasmine (describe, it, expect, beforeEach, etc.)
- Use `jsdom` environment for DOM testing (configured in vitest.config.ts)
- Run tests serially (`pool: 'threads', fileParallelism: false`) to avoid zone.js conflicts
- Coverage thresholds: statements 90%, branches 80%, functions 85%, lines 90%
- Mock external services using `vi.fn()` from vitest

```typescript
import { describe, it, expect, beforeEach, vi } from 'vitest';

describe('MyService', () => {
  let service: MyService;
  
  beforeEach(() => {
    service = new MyService(mockDependencies);
  });
  
  it('should do something', () => {
    expect(service.method()).toBe(expected);
  });
});
```

### Components
- Use standalone components with `standalone: true` and `imports: [...]`
- Use Angular form reactive patterns with `FormGroup` and `FormControl`
- Implement lifecycle interfaces (`OnInit`, `OnDestroy`, etc.)
- Handle subscriptions with explicit unsubscribe or `takeUntil` pattern
- Use `@Input()` and `@Output()` for component communication
- PrimeNG components (dialogs, tables, etc.) are primary UI library

### Interfaces and Contracts
- Create interfaces for component behaviors (e.g., `RefreshPerson`, `HasPerson`)
- Use interfaces to define contracts that multiple components implement
- Example: `RefreshPerson` interface ensures a component can refresh its person data
- Interfaces live in `src/app/interfaces/` with optional corresponding `.spec.ts` files

### Models
- API models extend or implement `ApiObject` base type
- Models include GEDCOM-specific properties (string IDs like 'I001', 'F001', etc.)
- Example models: `ApiPerson`, `ApiSource`, `ApiFamily`

### Styling and CSS
- Use `src/styles.css` for global styles
- Component styles defined inline in component `@Component` decorator or external files
- PrimeNG themes configured via imports

## Recent Changes

### Vitest Migration (Completed)
- Migrated from Karma/Jasmine to Vitest
- Configuration: `vitest.config.ts`
- Tests run serially with single-threaded execution for Angular compatibility
- Setup file: `src/test.ts` (removed Karma-specific code)
- Reference: See `VITEST_MIGRATION.md` for detailed changes

## Common Patterns

### Dialog Components
- Use PrimeNG `DialogModule` and `Dialog` service
- Pass data via dialog config: `this.dialogService.open(MyComponent, { data: {...} })`
- Access data in component via `@Inject(DynamicDialogConfig) public config`
- Emit results via `DynamicDialogRef.close(result)`

### Parent-Child Communication
- Use interfaces to define expected behavior (RefreshPerson, HasPerson, etc.)
- Components implement interfaces and provide refresh methods
- Parent calls refresh methods on child component via `@ViewChild()`

### Error Handling
- API errors logged with context (operation, URL, status, message)
- Use RxJS `catchError()` and `throwError()` for error propagation
- Console output includes structured error information

## Important Notes

- **Credentials**: All HTTP requests include `withCredentials: true` for authentication
- **Zone.js**: Tests run serially to avoid zone.js conflicts when using Vitest
- **Maven Integration**: Frontend must be installed via `mvn clean install` for the Java backend to pick up the latest build
- **Port 4200**: Dev server runs on port 4200; ensure no conflicts with other services
- **Production Build Output**: Automatically placed in `ui-src/META-INF/resources/` for Maven packaging
