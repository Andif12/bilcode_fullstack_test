# ProjectPulse — Laravel 12 API Backend Server

This is the backend REST API engine for ProjectPulse, engineered using Laravel 12. It manages authentication (via Sanctum), database models, project workflows, task breakdowns (including Gemini integrations), timesheet tracking, and database notifications.

---

## 1. Requirements

*   PHP 8.2 or higher
*   Composer package manager
*   SQLite extension (for local test running)
*   MySQL 8.0 (for production/Docker environments)

---

## 2. Folder Structure

```
backend/
├── app/
│   ├── Http/
│   │   ├── Controllers/  # Client, Auth, Task, Notification Controllers
│   │   └── Resources/    # TaskResource serialization
│   ├── Ml/               # TaskBreakdownClient (Gemini/OpenAI connector)
│   └── Models/           # Client, Project, Task, TimeLog, Notification
├── bootstrap/
├── config/               # Database and authentication configurations
├── database/
│   ├── migrations/       # Database schema versions (includes notifications)
│   └── seeders/          # DatabaseSeeder config parameters
├── routes/
│   └── api.php           # Sanctum protected routes and role guards
├── tests/                # Feature & Unit verification test suites
└── Dockerfile            # Multi-stage alpine PHP build configuration
```

---

## 3. Installation

1.  Navigate into backend:
    ```bash
    cd backend
    ```
2.  Install Composer packages:
    ```bash
    composer install
    ```
3.  Copy configurations:
    ```bash
    cp .env.example .env
    ```
4.  Generate application encryption key:
    ```bash
    php artisan key:generate
    ```

---

## 4. Environment Configuration (`.env`)

Configure the connection variables:
*   `DB_CONNECTION`: `mysql` or `sqlite`
*   `DB_DATABASE`: `database/database.sqlite` (if using SQLite locally)
*   `LLM_PROVIDER`: `gemini` (Gemini model connector)
*   `LLM_API_KEY`: `your_gemini_api_key`
*   `LLM_MODEL`: `gemini-1.5-flash`

---

## 5. Database Schema & Migration

### Migrating Schemas:
*   To migrate local databases:
    ```bash
    php artisan migrate
    ```
*   To fresh install schemas:
    ```bash
    php artisan migrate:fresh
    ```

### Running Seeders:
Seed demo accounts (5 clients, 5 projects, 20 tasks, 2 admins, 4 members) using:
```bash
php artisan db:seed
```

---

## 6. Authentication (Sanctum)

*   Tokens are generated on `POST /api/auth/login` requests and returned inside the `token` response field.
*   Token must be injected inside requests headers:
    `Authorization: Bearer <token>`
*   Logout: `POST /api/auth/logout` invalidates the active Sanctum token record on the database.

---

## 7. Automated Testing Suite

Validate models, integrations, routes, and authorization permissions:
```bash
php artisan test
```

---

## 8. Docker Build Image

*   **Dockerfile**: Optimized multi-stage Alpine configuration.
*   **Compile**:
    ```bash
    docker build -t projectpulse-backend:latest .
    ```

---

## 9. Common Commands

*   `php artisan serve` — Launch local development server (port 8000).
*   `php artisan route:list` — Inspect all API routes.
*   `php artisan test` — Run PHPUnit tests.
*   `php artisan db:seed` — Populate database fixtures.
