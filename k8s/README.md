# ProjectPulse — Kubernetes Orchestration Manifests

This directory contains the Kubernetes manifests required to deploy ProjectPulse into a local Kubernetes cluster (such as Minikube, Kind, or K3s).

---

## 1. Manifest Files Explained

*   **configmap.yaml**: Stores non-confidential config parameters like `LLM_PROVIDER`, `APP_ENV`, and DB hosts.
*   **secret.example.yaml**: Standard template to define database passwords and the API key (`LLM_API_KEY`).
*   **db-pvc.yaml**: Defines the Persistent Volume Claim (PVC) to store MySQL data persistently across pod lifecycles.
*   **db-deployment.yaml**: Launches the MySQL database pod instance.
*   **db-service.yaml**: Exposes the database to internal backend pods on port 3306.
*   **backend-deployment.yaml**: Deploys the Laravel API server. Contains health checks (readiness and liveness probes) mapping to `/up`.
*   **backend-service.yaml**: Exposes the Laravel API container inside the cluster.
*   **web-deployment.yaml**: Deploys the Next.js admin dashboard pod.
*   **web-service.yaml**: Exposes the Next.js web application on port 3000.
*   **ingress.yaml**: Routes external traffic from host paths (e.g. `projectpulse.local`) into web and backend services.

---

## 2. Deployment Instructions

1.  **Generate Secrets**:
    Copy `secret.example.yaml` to `secret.yaml` and configure base64 encoded parameters, then apply it:
    ```bash
    kubectl apply -f secret.yaml
    ```
2.  **Apply Setup Configurations**:
    ```bash
    kubectl apply -f configmap.yaml
    kubectl apply -f db-pvc.yaml
    ```
3.  **Apply Deployments and Services**:
    ```bash
    kubectl apply -f db-deployment.yaml
    kubectl apply -f db-service.yaml
    kubectl apply -f backend-deployment.yaml
    kubectl apply -f backend-service.yaml
    kubectl apply -f web-deployment.yaml
    kubectl apply -f web-service.yaml
    ```
4.  **Expose via Ingress Route**:
    ```bash
    kubectl apply -f ingress.yaml
    ```

---

## 3. Deleting Deployments
To wipe resources from the active namespace:
```bash
kubectl delete -f ingress.yaml
kubectl delete -f web-deployment.yaml,web-service.yaml
kubectl delete -f backend-deployment.yaml,backend-service.yaml
kubectl delete -f db-deployment.yaml,db-service.yaml,db-pvc.yaml
kubectl delete -f configmap.yaml,secret.yaml
```

---

## 4. Verification and Debugging

### Check status of pods:
```bash
kubectl get pods
```

### Stream container logs:
```bash
kubectl logs -f deployment/projectpulse-backend
kubectl logs -f deployment/projectpulse-web
```

### Inspect Pod health check failures:
```bash
kubectl describe pod <pod_name>
```

### Access terminal inside backend container:
```bash
kubectl exec -it deployment/projectpulse-backend -- /bin/sh
```
