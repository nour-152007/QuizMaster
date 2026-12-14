# QuizMaster

## Account features

The login, registration, profile, dashboard, and progression screens are a **local browser prototype**. Accounts, quiz attempts, XP, and quiz drafts are stored in `localStorage`; the app has no server, database, email delivery, or approval console. Browser storage and client side route guards are editable by the user, so this prototype must not be used to protect private data, claim authoritative XP, or grant real teacher privileges. Production authentication and progression require a backend that hashes passwords with a unique salt, issues secure sessions, validates roles and quiz submissions on every protected request, and stores attempt rewards in an atomic database transaction. It also needs an administrator workflow for teacher approval and password reset.

Create a student account through **Sign up** to try the student dashboard. Teacher sign up is recorded as pending; this project currently has no approval workflow. Student XP rewards (20 XP for completion, score bonuses of 10/20/30 XP, and a 10 XP first completion bonus) and levels are computed from completed local attempts and are for demonstration only. The existing quiz catalog and Passage Quiz remain available. Teacher quiz creation saves drafts in the existing browser quiz store.

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.3.0.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
