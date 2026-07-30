# ProjectPulse — Next.js 15 Admin Dashboard Portal

This is the web-based administration dashboard for ProjectPulse, engineered using Next.js 15, React 19, TailwindCSS, and TypeScript. It is designed for Project Managers (admin roles) to execute Client CRM, Project management, AI task breakdowns, and kanban board workflows.

---

## 1. Requirements

*   Node.js 18.0 or higher
*   npm (Node Package Manager)

---

## 2. Folder Structure

```
web/
├── src/
│   ├── app/
│   │   ├── (dashboard)/    # Layout guards, Kanban pages, Clients, Tasks CRUD
│   │   ├── login/          # Admin Authentication screen
│   │   ├── layout.tsx
│   │   └── page.tsx        # Dashboard statistics charts
│   ├── components/         # Shared component assets (charts, projects wizards)
│   ├── context/            # AuthContext guard provider
│   ├── services/           # Axios instance api.ts connector
│   └── tsconfig.json
├── public/                 # Static asset folders
├── Dockerfile              # Next.js multi-stage build configuration
└── package.json
```

---

## 3. Installation

1.  Navigate to web folder:
    ```bash
    cd web
    ```
2.  Install packages:
    ```bash
    npm install
    ```

---

## 4. Environment Variables (`.env.local`)

Configure the API connection:
*   `NEXT_PUBLIC_API_URL`: `http://localhost:8000` (points to the Laravel port)

---

## 5. Development Server

Start Next.js local server with hot reloading:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) inside your web browser.

---

## 6. Production Build & Bundler

*   **Build production bundle**:
    ```bash
    npm run build
    ```
*   **Run production server**:
    ```bash
    npm run start
    ```

---

## 7. API Interceptor Configuration

The Axios client ([src/services/api.ts](file:///d:/bilcode_fullstack_test/web/src/services/api.ts)) manages request headers:
*   Automatically fetches and attaches `Bearer <token>` to request headers from `localStorage`.
*   Intercepts `401 Unauthorized` responses, flushes cookies/local storage states, and redirects the admin to `/login`.

---

## 8. Troubleshooting & Common Issues

*   **API Network Error**: Ensure the Laravel backend is serving requests on the port specified by `NEXT_PUBLIC_API_URL`.
*   **CSS / Styles Mismatch**: Next.js App Router utilizes TailwindCSS. Ensure global classes are loaded inside `src/app/globals.css`.
