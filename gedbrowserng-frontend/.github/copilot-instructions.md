# Copilot Instructions for gedbrowserng-frontend

## Overview

**gedbrowserng-frontend** is an Angular 22 UI module for the gedbrowser genealogy application. It's a jar that uses Maven & Yarn for dependency management and builds, and is then a dependency of ../gedbrowserng, which bundles the front and back ends.

## Build, Test, and Lint Commands

### Full Test & Build Cycle
```bash
# Complete fresh build and test cycle (clean install, build, lint, test with coverage)
rm -rf yarn.lock node_modules/ && yarn install && yarn build && yarn lint && yarn test --coverage
```

### Individual Commands
```bash
# Install dependencies
yarn install

# Run development server (port 4200)
yarn start

# Build for production
yarn build

# Run tests once (via vitest)
yarn test

# Run tests in watch mode
yarn run test-watch

# Run specific test file
yarn test -- PersonService.spec.ts

# Run tests with coverage report
yarn test --coverage

# Linting (ESLint)
yarn lint

# Check for TypeScript errors
yarn run type-check
```

## Technology Stack

- **Framework**: Angular 22 with standalone components
- **Language**: TypeScript 6.0
- **Testing**: Vitest (recently migrated from Karma/Jasmine)
- **UI Libraries**: PrimeNG 22, Angular Material
- **Reactive**: RxJS for async operations
- **Linter**: ESLint
- **Package Manager**: Yarn (not npm)

## Project Structure

```
src/
├── app/
│   ├── components/        # Reusable UI components (dialogs, tables, galleries, menus)
│   ├── services/          # API services (extend ServiceBase<T>)
│   ├── models/            # API data models (ApiPerson, ApiSource, etc.)
│   ├── interfaces/        # Behavioral contracts (RefreshPerson, HasPerson, etc.)
│   ├── guards/            # Route guards for auth/authorization
│   ├── utils/             # Helper utilities
│   ├── bases/             # Base classes for components
│   └── modules/           # Feature modules
├── assets/                # Static assets (images, fonts, etc.)
├── styles/                # Global styles
├── test.ts                # Vitest setup file
└── main.ts                # Bootstrap file
```

## Key Conventions

### Services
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

### Components
- Use `standalone: true` with explicit `imports: [...]` declarations
- Implement Angular lifecycle hooks (OnInit, OnDestroy, etc.)
- Manage subscriptions with explicit unsubscribe or `takeUntil` pattern
- Use `@Input()` and `@Output()` for communication
- Component styles: inline in decorator or separate files
- PrimeNG components (Dialog, Table, Menu, etc.) are primary UI library

### Component Interfaces
- Create interfaces for behavior contracts (e.g., `RefreshPerson`, `HasPerson`)
- Multiple components implement same interface to ensure consistency
- Example: `RefreshPerson` interface ensures components can refresh person data
- Stored in `src/app/interfaces/` with optional corresponding `.spec.ts` files

### Dialog Components
- Use PrimeNG `DialogModule` and `Dialog` service
- Pass data via dialog config: `this.dialogService.open(MyComponent, { data: {...} })`
- Access data via `@Inject(DynamicDialogConfig) public config`
- Emit results: `DynamicDialogRef.close(result)`

## Testing with Vitest

### Configuration
- **Config file**: `vitest.config.ts`
- **Setup file**: `src/test.ts`
- **Pool**: threads with serial file execution (`pool: 'threads', fileParallelism: false`) to avoid zone.js conflicts
- **Coverage thresholds**: statements 90%, branches 80%, functions 85%, lines 90%

### Writing Tests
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

### Test Globals
- `describe` - Define test suite
- `it` - Define individual test
- `expect` - Assert condition
- `beforeEach` - Run before each test
- `vi` - Vitest API for mocking and spying

### Running Tests
```bash
yarn test                              # Run all tests once
yarn run test-watch                    # Run in watch mode
yarn test -- PersonService.spec.ts     # Run specific test
yarn test --coverage                   # Include coverage report
```

## HTTP Communication

All HTTP requests use the `HttpClient` with credentials enabled:
```typescript
this.http.get<T>(url, { withCredentials: true })
```

### API Integration Points
- Backend API endpoint: `http://localhost:8080/gedbrowserng`
- All endpoints require a `db` parameter (database name)
- Authentication via JWT tokens in HTTP headers
- CORS is configured to allow credentials

## Building & Deployment

### Production Build
```bash
yarn build
```
Output: `ui-src/META-INF/resources/` (for Maven packaging into WAR)

### Maven Integration
The frontend is built as a Maven artifact and packaged into the main gedbrowser WAR file:
```bash
# From gedbrowserng-frontend directory
mvn clean install
```
This runs the yarn build as part of Maven's build process.

## Error Handling

Frontend uses RxJS patterns for error handling:
```typescript
return this.http.get<T>(url).pipe(
  catchError(error => {
    console.error('Error fetching data:', error);
    return throwError(() => new Error('Failed to fetch'));
  })
);
```

## Development Workflow

1. **Install dependencies**: `yarn install`
2. **Start dev server**: `yarn start` (port 4200)
3. **Make changes** and browser auto-reloads
4. **Run tests**: `yarn test` or `yarn run test-watch`
5. **Lint code**: `yarn lint`
6. **Build for production**: `yarn build`
7. **Install as Maven artifact**: `mvn clean install`

## Related Documentation

- **Top-level Copilot Instructions**: `.github/copilot-instructions.md`
- **Vitest Migration Guide**: `VITEST_MIGRATION.md`
- **Main Application Architecture**: Backend and integration docs in root `.github/copilot-instructions.md`
- **Angular Documentation**: https://angular.io/
- **Vitest Documentation**: https://vitest.dev/
- **PrimeNG Components**: https://primeng.org/

## Notes

- Use `yarn` instead of `npm` for all package operations
- All TypeScript files should follow the strict mode and linting rules
- Coverage thresholds are enforced; aim for high coverage on new code
- Standalone components are required; do not use NgModule-based components
- Use `takeUntil` or explicit unsubscribe to prevent memory leaks
