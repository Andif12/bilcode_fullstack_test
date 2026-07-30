# Architecture Decision Document — ProjectPulse

This document details the architectural decisions, database schemas, data flows, and infrastructure designs implemented in ProjectPulse.

---

## 1. Ringkasan Stack

| Layer | Pilihan | Alasan singkat |
|---|---|---|
| **Backend** | Laravel 12 (API) | Built-in authentication (Sanctum), solid ORM, robust routing, seeders, and rapid bootstrap capabilities. |
| **Web** | Next.js 15 (App Router) | Modern react application architecture, integrated TypeScript support, built-in layout management, and server/client state caching. |
| **Mobile** | Ionic / React (planned) | Leverages Web UI skills, cross-platform capabilities, and rapid compilation. |
| **Database** | MySQL 8.0 | Strong relational integrity, ACID compliance, and standard indexing support for transactions. |
| **LLM Provider** | Gemini (using 1.5-flash) | Cost-efficient, high-performance structured JSON outputs, and fast execution response times. |

---

## 2. Alur Data Utama

### Fitur 1: Admin Membuat Proyek Baru dengan AI Task Breakdown
1. **Input**: Admin inputs Project metadata (name, client, deadline) and a raw text Brief in the Next.js web application.
2. **Project Creation**: The Web app sends a `POST /api/projects` request. The backend creates the project record in MySQL.
3. **AI Task Suggestion request**: The Web app triggers `POST /api/projects/{id}/tasks/generate`.
4. **AI Generation**: The backend reads the project brief, builds a structured schema prompt, and calls the Gemini API.
5. **Fallbacks & Validation**: If the API call succeeds, the JSON response is structured, validated, and returned to the admin. If it fails or times out, a rule-based backup list is compiled.
6. **Editing Drafts**: Admin reviews suggestions in the editable web UI. Admin makes any edits, custom row additions, or removals.
7. **Task Commits**: Admin clicks "Save". The Web app sends `POST /api/projects/{id}/tasks` requests for each confirmed task. Tasks are stored in the MySQL database.

### Fitur 2: Member Melakukan Update Status Task (Mobile)
1. **Selection**: A developer member logs in via the mobile app, views their dashboard, and identifies an assigned task.
2. **State Transition**: The member drags a task card or clicks to transition the task from `todo` to `in_progress` or `review`.
3. **API Synchronization**: Mobile client invokes `PATCH /api/tasks/{id}/status` with the new status.
4. **Otorisasi Check**: The backend `EnsureUserRole` middleware verifies that the user is authenticated and authorized to perform the update.
5. **Database Update**: The task is updated in the MySQL `tasks` table, and the status change is immediately reflected on the admin's Kanban dashboard.

---

## 3. Desain Skema Database

We designed a clean normalized relational database structure:

```mermaid
erDiagram
    USERS {
        unsigned_bigint id PK
        string name
        string email
        string password
        enum role "admin, member"
        timestamp created_at
    }
    CLIENTS {
        unsigned_bigint id PK
        string name
        string company
        string contact
        timestamp created_at
    }
    PROJECTS {
        unsigned_bigint id PK
        unsigned_bigint client_id FK
        string name
        date deadline
        enum status "pending, active, completed"
        text brief
        timestamp created_at
    }
    TASKS {
        unsigned_bigint id PK
        unsigned_bigint project_id FK
        string title
        text description
        unsigned_bigint assignee_id FK
        string category "frontend, backend, design, QA"
        string estimated_effort
        date deadline
        enum status "todo, in_progress, review, done"
        timestamp created_at
    }
    TIME_LOGS {
        unsigned_bigint id PK
        unsigned_bigint task_id FK
        unsigned_bigint user_id FK
        decimal hours_logged
        text notes
        timestamp logged_at
    }

    CLIENTS ||--o{ PROJECTS : manages
    PROJECTS ||--o{ TASKS : contains
    USERS ||--o{ TASKS : assigned
    TASKS ||--o{ TIME_LOGS : logs
    USERS ||--o{ TIME_LOGS : tracks
```

---

## 4. Integrasi ML — AI Task Breakdown
- **Prompt Design**: Structured prompt instructing Gemini to return a clean JSON array of tasks matching a strict schema: `[{"title": "...", "description": "...", "category": "frontend|backend|design|QA", "estimated_effort": "..."}]`.
- **API Timeout Resiliency**: Configured an HTTP request client timeout of 10s.
- **Robust Fallback**: If the Gemini API is unconfigured, returns error status codes, or times out, the backend intercepts the failure and scans the brief for keywords (e.g. "ui", "database", "api", "test"). It automatically compiles a static list of appropriate fallback tasks (e.g. database setup, QA testing, design draft) based on those keywords to keep the user flow unblocked.

---

## 5. Autentikasi & Otorisasi
- **Token-based**: Implements token authentication using **Laravel Sanctum**. Auth tokens are stateful on the database but decoupled from browser cookies, allowing access from mobile clients and cross-domain web clients.
- **Role Control**: Role-based access control (RBAC) via the custom `EnsureUserRole` middleware checks the token's authenticated User's `role` property (`admin` or `member`), blocking unauthorized request paths with custom `401 Unauthorized` or `403 Forbidden` responses.

---

## 6. Containerization & Orchestration
- **Dockerfiles**:
  - `backend/Dockerfile`: Multi-stage PHP 8.2 alpine FPM build, includes Composer dependencies install, optimized auto-load mapping, and starts via php development server.
  - `web/Dockerfile`: Multi-stage Next.js production server optimization using `node:20-alpine`, copying optimized builds and serving via `npm run start`.
- **Scale Requirements (Scaling Backend > 1 replica)**:
  1. **Session State**: Laravel Sanctum tokens are database-stored, making backend nodes stateless regarding auth sessions.
  2. **Database Integrity**: Multiple instances of the backend write to the same single database server (`db` service). 
  3. **File uploads/Storage**: Local storage would fail across dynamic nodes. We would swap to S3/Cloud Storage adapters.
  4. **Cache & Locks**: Swap standard file cache to a central Redis deployment.

---

## 7. Error Handling & Resiliency
- API responses follow a uniform structured JSON format: `{"message": "Error details", "errors": {...}}`.
- Web UI handles API network disconnects by rendering alert banners with full stack reload controls.
- The AI generator handles missing keys or connection drops in the background and fallbacks immediately.

---

## 8. Real-time In-App Notifications
We implemented a lightweight database-driven notification framework:
- **Notification Schema**: A dedicated `notifications` table tracks `user_id`, `title`, `content`, `is_read`, and standard timestamps.
- **Trigger - Task Assignment**: When a task is created (`storeProjectTask`) or updated (`update`) and assigned to a member, the system automatically triggers `Notification::create`.
- **Trigger - Deadline H-1 Warning**: When checking notifications via `GET /api/notifications`, the system dynamically scans for tasks assigned to the current member due tomorrow (H-1). It auto-generates a warning notification if one does not exist yet.
- **Front-end Integration**: The Ionic mobile app displays a notification bell and badge count in the dashboard header. Clicking the bell opens a modal listing all notifications and allows users to mark them as read.

## 9. Trade-offs & Limitations
- **WebSockets vs Polling**: Polling was selected over WebSockets for notification state synchronization to ensure maximum compatibility with simple PHP/Apache hosting and docker runtime environments.
- **Time Logs & History**: Simplified time log tracking where logs are scoped per task and user.
