# ProjectPulse — Technical Candidate Submission

ProjectPulse is an internal Client & Project Management Portal designed to coordinate internal managers (admins) and developers/designers (members). It features a Laravel 12 Sanctum backend, a Next.js 15 Tailwind TypeScript admin dashboard, and an AI-assisted task breakdown workflow powered by Gemini API.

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
│   ├── Dockerfile         # Optimized multi-stage Next.js production build
│   └── tsconfig.json
├── k8s/                   # Kubernetes manifest configurations
│   ├── db-pvc.yaml        # Local Persistent volume claim
│   ├── db-deployment.yaml # MySQL Deployment configuration
│   ├── db-service.yaml    # Internal MySQL Service expose
│   ├── backend-deployment.yaml  # Laravel API service (configured for /up probes)
│   ├── backend-service.yaml
│   ├── web-deployment.yaml      # Next.js client-facing pod deployment
│   ├── web-service.yaml
│   ├── configmap.yaml     # Application config definitions (e.g. LLM_PROVIDER)
│   ├── secret.example.yaml # Secrets definitions template
│   └── ingress.yaml       # Path routing map (decoupled from stripping /api prefixes)
├── docs/
│   └── architecture.md    # Architectural Decision Record (ADR)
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
   Copy `k8s/secret.example.yaml` to `k8s/secret.yaml` (which is excluded from Git tracking via `.gitignore`), configure your true parameters (such as `LLM_API_KEY`), and apply it:
   ```bash
   kubectl apply -f k8s/secret.yaml
   ```
2. **Apply Configurations & Storage**:
   ```bash
   kubectl apply -f k8s/configmap.yaml
   kubectl apply -f k8s/db-pvc.yaml
   ```
3. **Deploy Services**:
   Apply all deployment and service manifests:
   ```bash
   kubectl apply -f k8s/db-deployment.yaml
   kubectl apply -f k8s/db-service.yaml
   kubectl apply -f k8s/backend-deployment.yaml
   kubectl apply -f k8s/backend-service.yaml
   kubectl apply -f k8s/web-deployment.yaml
   kubectl apply -f k8s/web-service.yaml
   ```
4. **Deploy Ingress Routing**:
   Apply ingress paths:
   ```bash
   kubectl apply -f k8s/ingress.yaml
   ```
   *Note: Add `projectpulse.local` to your local `/etc/hosts` file mapping to your Kubernetes ingress IP.*

---

## 4. Default Seed Credentials

Use the database seeder credentials to log in:
- **Role: admin (PM)**:
  - **Email**: `admin@example.com`
  - **Password**: `password`
- **Role: member (Developer/Designer)**:
  - **Email**: `member1@example.com` or `member2@example.com`
  - **Password**: `password`

---

## 5. Development & Troubleshooting

### Running Tests
To execute backend verification tests locally:
```bash
cd backend
php artisan test
```

### AI Task Breakdown Fallback
If the Gemini API key is unconfigured or a timeout occurs, the system triggers keyword analysis on the project brief text. It automatically compiles design, development, and QA tasks matching your brief keywords so project creation remains unblocked.
