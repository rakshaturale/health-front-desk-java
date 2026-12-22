# Health Front Desk
A basic clinic front-desk web application with a clean browser UI, a REST API, and a Playwright end-to-end test suite.

The Java app uses Spring Boot, serves a responsive single-page UI, and keeps patients, appointments, and the waiting-room queue in memory. Sample clinic data is loaded at startup, so the app runs with no external database.

## Features

1. **Patient check-in / registration** — Register a patient with name, phone, age, department, visit reason, and priority. Client and server validation return immediate feedback.
2. **Appointment scheduling** — Book a visit, view upcoming appointments, and update status from Scheduled to Checked In, Completed, or Cancelled.
3. **Waiting room / queue** — See checked-in patients, call the next patient by priority, mark a visit completed, and filter by queue status.
4. **Patient directory and search** — Search by name, ID, or phone number, view details, and edit basic patient information.

`POST /api/reset` restores the sample data so automated tests can start from a known state.

## Project structure

```
.
├── pom.xml                          # Spring Boot / Maven build
├── src/main/java/com/healthfrontdesk
│   ├── controller/                  # REST API
│   ├── service/                     # Front-desk business rules
│   ├── store/                       # In-memory clinic data
│   └── model/                       # Patients, appointments, queue entries
├── src/main/resources/static/       # HTML, CSS, and JavaScript UI
├── src/test/java/                   # Java unit tests
└── playwright-tests/                # Playwright + TypeScript Page Object Model
    ├── pages/
    ├── fixtures/
    ├── tests/
    └── playwright.config.ts
```

## Prerequisites

- Java 17 or newer
- Maven 3.8 or newer
- Node.js 18 or newer
- npm

## Start the Java application

From the repository root:

```bash
mvn spring-boot:run
```

Then open [http://localhost:8080](http://localhost:8080).

Useful endpoints:

- `GET /api/health` — application health
- `POST /api/reset` — restore sample data
- `GET /api/patients?q=` — search the directory
- `GET /api/appointments` — list appointments
- `GET /api/queue` — list the waiting room

## Run the Playwright tests

Install dependencies and the Chromium browser once:

```bash
cd playwright-tests
npm install
npx playwright install chromium
```

The Playwright config starts the Spring Boot app automatically if it is not already running.

Headless run:

```bash
npx playwright test
```

Headed run:

```bash
npx playwright test --headed
```

UI mode:

```bash
npx playwright test --ui
```

Open the HTML report after a run:

```bash
npx playwright show-report
```

If the Java app is already running on port 8080, Playwright reuses it. To skip the built-in web server:

```bash
SKIP_WEB_SERVER=1 npx playwright test
```

## Automation-friendly UI

Key controls use semantic labels and stable `data-testid` attributes, including navigation, forms, tables, status badges, and toast notifications. Tests reset clinic data through `POST /api/reset` before each case.
