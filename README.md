# ProjectPulse — Technical Candidate Submission

ProjectPulse is an internal Client & Project Management Portal designed to coordinate internal managers (admins) and developers/designers (members). It features a Laravel 12 Sanctum backend, a Next.js 15 Tailwind TypeScript admin dashboard, a cross-platform Ionic React mobile application, and an AI-assisted task breakdown workflow powered by Gemini API.

---

## 1. Project Directory Structure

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

## 2. Running Locally via Docker Compose

### Prerequisites
- Docker & Docker Compose installed.

### Setup and Running:
1. Copy backend environment configurations:
   ```bash
   cp backend/.env.example backend/.env
   ```
2. Build and start all services (database, backend API, Next.js web application) concurrently:
   ```bash
   docker-compose up --build
   ```
3. Once running:
   - **Next.js Web Portal**: Accessible at `http://localhost:3000`
   - **Laravel API Server**: Accessible at `http://localhost:8000`

---

## 3. Deploying to Kubernetes

Deploy resources to a local Kubernetes cluster (Minikube, Kind, or K3d):

1. **Set Up Credentials**:
   Copy `k8s/secret.example.yaml` to `k8s/secret.yaml` (which is excluded from Git tracking), configure your parameters (such as `LLM_API_KEY`), and apply it:
   ```bash
   kubectl apply -f k8s/secret.yaml
   ```
2. **Apply Configurations & Storage**:
   ```bash
   kubectl apply -f k8s/configmap.yaml
   ```
3. **Deploy Services**:
   Apply all deployment and service manifests:
   ```bash
   kubectl apply -f k8s/db-pvc.yaml
   kubectl apply -f k8s/db-deployment.yaml
   # Expose MySQL
   kubectl apply -f k8s/db-service.yaml
   # Deploy backend
   kubectl apply -f k8s/backend-deployment.yaml
   kubectl apply -f k8s/backend-service.yaml
   # Deploy web
   ...
   ```
4. **Deploy Ingress Routing**:
   Apply ingress paths:
   ```bash
   kubectl apply -f k8s/ingress.yaml
   ```

---

## 4. Mobile Application (Ionic React)

The mobile application is located in the `mobile_temp/` directory, designed for developer and designer members.

### Build and Run Locally:
1. Navigate to the mobile app directory:
   ```bash
   cd mobile_temp
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Launch development server:
   ```bash
   npm run dev
   ```

### Running on Android Emulator:
1. Build the production web bundle:
   ```bash
   npm run build
   ```
2. Sync the assets into the Android native platform directory:
   ```bash
   npx cap sync android
   ```
3. Open the Android project in Android Studio:
   ```bash
   npx cap open android
   ```
4. Run the app inside Android Studio on a configured **Android Emulator** or connected physical device.
   - *Note: Android cleartext traffic is enabled (`android:usesCleartextTraffic="true"`) to allow HTTP requests to communicate with the local host backend mapped to `http://10.0.2.2:8000/api`.*

---

## 5. Default Seed Credentials

Use these seeder credentials to log in:
- **Role: admin (Project Manager)**:
  - **Email**: `admin@example.com` or `admin2@example.com`
  - **Password**: `password`
- **Role: member (Developer)**:
  - **Email**: `dev@example.com`
  - **Password**: `password`
- **Role: member (Designer)**:
  - **Email**: `designer@example.com`
  - **Password**: `password`
- **Role: member (Frontend Developer)**:
  - **Email**: `frontend@example.com`
  - **Password**: `password`
- **Role: member (Backend Developer)**:
  - **Email**: `backend@example.com`
  - **Password**: `password`

---

## 6. API Documentation

An API testing schema is provided as a **Postman Collection** located in [docs/postman_collection.json](file:///d:/bilcode_fullstack_test/docs/postman_collection.json).
*   **Import**: Open Postman -> Click **Import** -> Select `docs/postman_collection.json`.
*   **Variables**: Environment defaults to `base_url` set to `http://localhost:8000/api`. Populate `auth_token` after login response.

---

## 7. Media & Walkthrough Demonstrations

### System Screenshots
*Placeholder directory for visual reviews:*
*   Admin Portal Dashboard: `[Link/Image]`
*   Kanban Projects View: `[Link/Image]`
*   Mobile Member Tasks list: `[Link/Image]`
*   Mobile Notifications drawer: `[Link/Image]`

### Video Walkthrough
*Placeholder link for submission Walkthrough:*
*   **Demo URL**: `[Insert Demonstration Recording Link here]`

---

## 8. Portfolio & Candidate Profile
*   **Developer Portfolio**: `[Insert Portfolio/GitHub URL here]`
*   **Contact/Email**: `[Insert Contact Information here]`
