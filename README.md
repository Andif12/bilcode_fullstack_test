# ProjectPulse — Technical Candidate Submission

ProjectPulse is a Client & Project Management Portal designed to coordinate internal managers (admins) and developers/designers (members). It features a Laravel 12 Sanctum backend, a Next.js 15 Tailwind TypeScript admin dashboard, a cross-platform Ionic React mobile application, and an AI-assisted task breakdown workflow powered by Gemini API.

---

## 1. Directory Structure

```
bilcode_fullstack_test/
├── backend/               # Laravel 12 REST API Server
│   ├── app/ml/            # TaskBreakdownClient integration
│   ├── tests/             # Feature & unit test suites
│   ├── Dockerfile         # Multi-stage alpine PHP build configuration
│   └── .env.example
├── web/                   # Next.js 15 admin portal web application
│   ├── src/app/           # Next.js App Router layout and screens
│   ├── src/context/       # Client authentication context guards
│   ├── src/services/      # Axios API connector instance
│   ├── Dockerfile         # Optimized Next.js production build
│   └── tsconfig.json
├── mobile_temp/           # Ionic React mobile application (Capacitor)
│   ├── android/           # Android studio build configuration
│   ├── src/pages/         # Screen views (Dashboard, details, history, login)
│   ├── src/services/api.ts # Platform-aware Axios client configuration
│   └── capacitor.config.ts
├── k8s/                   # Kubernetes manifest configurations
│   ├── db-deployment.yaml # MySQL Deployment configuration
│   ├── backend-deployment.yaml  # Laravel API service (configured for /up probes)
│   ├── web-deployment.yaml      # Next.js client-facing pod deployment
│   ├── configmap.yaml     # Application config definitions (e.g. LLM_PROVIDER)
│   ├── secret.example.yaml # Secrets definitions template
│   └── ingress.yaml       # Path routing map (decoupled from stripping /api prefixes)
├── docs/
│   ├── architecture.md    # Architectural Decision Record (ADR)
│   └── postman_collection.json # API Documentation Postman collection
├── docker-compose.yml     # Local docker orchestration compose runner
└── README.md              # Project manual (This document)
```

---

## 2. Features Matrix

*   **Role-Based Security (Sanctum)**: Admin roles manage project creation, client CRM, and task allocations. Member roles manage assigned workspace tasks, progress updates, and timesheet logs.
*   **Kanban Task Lifecycles**: Supports a linear progression (`todo` -> `in_progress` -> `review` -> `done`) with client-side status validations.
*   **AI Task Breakdown (Gemini)**: Leverages generative prompts to map project briefs into segmented Developer, Designer, and QA tasks.
*   **Real-time Notifications**: In-app notifications notify members of new task assignments and due-tomorrow warnings (H-1).

---

## 3. Technology Stack

*   **Backend**: Laravel 12, PHP 8.2+, PHPUnit.
*   **Admin Dashboard**: Next.js 15, React 19, TailwindCSS, TypeScript.
*   **Mobile Client**: Ionic 8, Capacitor 6, React, TypeScript.
*   **Database**: MySQL 8.0, SQLite (for local fallback and test suites).
*   **Infrastructure**: Docker, Docker Compose, Kubernetes.

---

## 4. Environment Variables Setup

Ensure that environment configurations are set before running the application layers:

### Backend Configuration (`backend/.env`)
Copy `backend/.env.example` to `backend/.env`:
*   `DB_CONNECTION`: `mysql` (local dev fallback can use `sqlite`)
*   `LLM_PROVIDER`: `gemini` (or `openai`)
*   `LLM_API_KEY`: `your_api_key_here` (Key to generate task breakdowns)

### Web Configuration (`web/.env.local`)
Create `web/.env.local` to override connection ports:
*   `NEXT_PUBLIC_API_URL`: `http://localhost:8000` (points to local Laravel port)

---

## 5. Getting Started (Local Run)

### Standard Run (Docker Compose)
1.  Navigate to root folder.
2.  Start orchestration:
    ```bash
    docker-compose up --build
    ```
3.  Web Dashboard: `http://localhost:3000`
4.  Backend API: `http://localhost:8000`

### Kubernetes Deployment
1.  Create `secret.yaml` from `secret.example.yaml`:
    ```bash
    kubectl apply -f k8s/secret.yaml
    ```
2.  Apply configurations and PVC storage:
    ```bash
    kubectl apply -f k8s/configmap.yaml
    kubectl apply -f k8s/db-pvc.yaml
    ```
3.  Deploy DB, Backend, Ingress, and Web pods:
    ```bash
    kubectl apply -f k8s/db-deployment.yaml
    kubectl apply -f k8s/db-service.yaml
    kubectl apply -f k8s/backend-deployment.yaml
    kubectl apply -f k8s/backend-service.yaml
    kubectl apply -f k8s/web-deployment.yaml
    kubectl apply -f k8s/web-service.yaml
    kubectl apply -f k8s/ingress.yaml
    ```

---

## 6. Mobile Application Compilation

The mobile client is built on **Ionic React** inside the `mobile_temp/` directory.

### Build and Launch:
1.  Go to mobile directory:
    ```bash
    cd mobile_temp
    ```
2.  Install packages:
    ```bash
    npm install
    ```
3.  Run web emulator:
    ```bash
    npm run dev
    ```

### Android Studio Emulator Sync:
1.  Compile Vite web assets:
    ```bash
    npm run build
    ```
2.  Copy web bundles to Android platform resources:
    ```bash
    npx cap sync android
    ```
3.  Open the project in Android Studio:
    ```bash
    npx cap open android
    ```
4.  Select a virtual device / emulator and run the app. Cleartext traffic (`usesCleartextTraffic="true"`) is mapped to allow loops to `10.0.2.2:8000/api`.

---

## 7. Demo Accounts & Seed Data

Ensure database seeders are run (`php artisan db:seed`). The database contains the following logins:
*   **Role: admin (Project Manager)**:
    *   **Email**: `admin@example.com` or `admin2@example.com`
    *   **Password**: `password`
*   **Role: member (Developer)**:
    *   **Email**: `dev@example.com` or `backend@example.com`
    *   **Password**: `password`
*   **Role: member (Designer)**:
    *   **Email**: `designer@example.com`
    *   **Password**: `password`
*   **Role: member (Frontend Developer)**:
    *   **Email**: `frontend@example.com`
    *   **Password**: `password`

---

## 8. Walkthrough & Screenshots

### Screenshots
*   Admin Kanban Portal: `[Link/Image]`
*   AI Project Brief Task Generator: `[Link/Image]`
*   Mobile Member Tasks list: `[Link/Image]`
*   Mobile Notifications drawer: `[Link/Image]`

### Video Walkthrough
*   **Recording Link**: `[Insert Demonstration Recording Link here]`

---

## 9. Troubleshooting & Common Issues

*   **Mixed Content Error on Android**: Android WebViews block unencrypted requests. The app uses Android config settings enabling mixed content and uses `10.0.2.2` loopback for emulator-to-host backend connectivity.
*   **Stuck on "Initializing app..."**: Ensure the backend server is running and reachable. Axios configurations contain a `10000ms` request timeout to prevent infinite loops.
*   **AI Task Breakdown fails**: If Gemini API returns rate limits, key warnings, or connection drops, the system falls back to a regex keyword scanner to build tasks automatically.

---

## 10. Portfolio & Contact
*   **Portfolio URL**: `[Insert Portfolio/GitHub URL here]`
*   **Candidate Email**: `[Insert Contact Information here]`
