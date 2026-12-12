# CloudPilot

**Infrastructure monitoring, Docker container management, and deployment operations in one dashboard.**

CloudPilot is a full-stack infrastructure management platform built with React, FastAPI, Docker, and SQLite. It provides a centralized interface for monitoring application health and resource usage, reviewing historical metrics, managing containers, and tracking deployments.

## Application screenshots

The screenshots below show the main areas of the CloudPilot application. They are stored in the repository root so they render directly on GitHub.

### Dashboard overview

![CloudPilot dashboard overview](cloutdpilot-overview.png)

### Infrastructure monitoring

View the health and resource status of the application infrastructure.

![CloudPilot infrastructure page](CloudPilot-Infrastructure.png)

### Docker containers

Inspect containers, review their status and resource usage, and access container lifecycle controls.

![CloudPilot containers page](CloudPilot-Containers.png)

### Deployments

Review deployment records and deployment-related information.

![CloudPilot deployments page](Cloudpilot-Deployment.png)

### Logs

Review application and operational log information.

![CloudPilot logs page](CloudPilot-Logs.png)

### Settings and administration

Manage application settings and available account or administration options.

![CloudPilot settings page](CloudPilot-Settings.png)

### Dark mode

CloudPilot also includes a dark appearance for the application interface.

![CloudPilot dark mode](Darkmode-Cloudpilot.png)

## Features

### Infrastructure monitoring
- Monitor the health of the API, frontend, Docker Engine, and database.
- Collect CPU and memory metrics for monitored containers.
- Run background metric collection every 30 seconds without requiring the dashboard to remain open.
- Persist historical monitoring metrics in SQLite.
- Display historical resource usage through dashboard charts.
- View database storage and filesystem capacity information.

### Docker container management
- List and inspect Docker containers.
- View container status and resource statistics.
- Start, stop, and restart managed containers.

### Deployment management
- Create and track deployment records.
- Review deployment status and associated container information.

### Authentication and user administration
- Authenticate users with email and password.
- Protect API routes with signed bearer access tokens.
- Hash passwords before storing them.
- Support administrator and standard-user roles.
- Allow administrators to manage users, roles, and account activation status.

### Dashboard
- View infrastructure health indicators and resource metrics.
- Review historical monitoring data.
- Access deployment and container management features.
- Configure notification settings.

## Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, JavaScript, Vite, React Router |
| Charts | Recharts |
| Backend | Python 3.13, FastAPI, Uvicorn |
| Authentication | JWT, PyJWT, pwdlib |
| Database | SQLite, SQLAlchemy |
| Containerization | Docker, Docker Engine API |
| CI/CD | GitHub Actions |
| Container registry | GitHub Container Registry (GHCR) |
| Version control | Git, GitHub |

## Architecture

CloudPilot uses a frontend/backend architecture:

1. **React frontend** — dashboard, authentication screens, infrastructure views, charts, and management interfaces.
2. **FastAPI backend** — REST API for authentication, user administration, monitoring, deployments, and Docker operations.
3. **Background monitoring task** — collects infrastructure metrics every 30 seconds while the API process is running.
4. **SQLite database** — stores user, deployment, and monitoring data.
5. **Docker Engine** — supplies container lifecycle operations and resource statistics.
6. **GitHub Actions** — runs backend tests and frontend builds, then publishes Docker images to GHCR on successful pushes to `main`.

### Monitoring workflow

- The FastAPI application starts its monitoring task during application startup.
- The task collects metrics at 30-second intervals.
- Collected metrics are stored in SQLite.
- The frontend requests monitoring history from the API.
- The monitoring task is cancelled during application shutdown.

The dashboard does not need to remain open for metric collection; the backend process must be running.

## Getting started

### Prerequisites

- Git
- Python 3.13
- Node.js 22 and npm
- Docker Desktop or another compatible Docker Engine

### 1. Clone the repository

```bash
git clone https://github.com/jpngoga/CloudPilot.git
cd CloudPilot
```

### 2. Run the backend locally

```bash
cd backend

python3 -m venv .venv
source .venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --reload
```

The API is available at:

- API root: http://localhost:8000
- Interactive API documentation: http://localhost:8000/docs
- Health check: http://localhost:8000/health

Configure the required environment variables before using authenticated endpoints. In particular, set a strong, private `JWT_SECRET_KEY`. Do not commit secrets or production credentials.

### 3. Run the frontend locally

Open a second terminal from the repository root:

```bash
cd frontend

npm ci
npm run dev
```

Open the local Vite URL shown in the terminal (normally http://localhost:5173).

### 4. Build the Docker images

From the repository root:

```bash
docker build -t cloudpilot-backend ./backend
docker build -t cloudpilot-frontend ./frontend
```

The backend image listens on port `8000`; the frontend image serves the built application through Nginx on port `80`.

For Docker-based operation, configure persistent storage for the SQLite database and provide the backend with the Docker Engine access it needs for container monitoring and management. Supply secrets through your deployment environment rather than placing them in the image or source control.

## API endpoints

The following endpoints are useful starting points. Authenticated routes require a valid bearer token unless noted.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Public application, Docker, and database health check |
| POST | `/auth/login` | Authenticate and obtain an access token |
| GET | `/auth/me` | Return the authenticated user's profile |
| GET | `/users` | List users (administrator access) |
| POST | `/users` | Create a user (administrator access) |
| PATCH | `/users/{user_id}/role` | Update a user's role (administrator access) |
| PATCH | `/users/{user_id}/status` | Activate or deactivate a user (administrator access) |
| GET | `/infrastructure/api/stats` | API container resource statistics |
| GET | `/infrastructure/frontend/stats` | Frontend container resource statistics |
| GET | `/infrastructure/docker/stats` | Docker resource statistics |
| GET | `/infrastructure/database/stats` | Database and storage statistics |
| POST | `/infrastructure/metrics/collect` | Manually trigger metric collection |
| GET | `/infrastructure/metrics/history` | Retrieve historical monitoring data |

See the interactive API documentation at `/docs` for the complete request and response schemas.

## CI/CD pipeline

The GitHub Actions workflow at `.github/workflows/ci.yml` runs for pushes and pull requests targeting `main`.

### Backend test job
- Sets up Python 3.13.
- Installs backend dependencies.
- Runs the backend test suite with pytest.

### Frontend build job
- Sets up Node.js 22.
- Installs frontend dependencies with `npm ci`.
- Builds the React application.

### Docker image publishing
On pushes to `main`, after the backend tests and frontend build pass, the workflow:
- Builds the backend and frontend Docker images.
- Publishes both images to GitHub Container Registry.
- Tags images with `latest` and the commit SHA.

**The current workflow builds, tests, and publishes images. It does not automatically deploy the application to a remote production server.**

## Backup and recovery

A separate, operator-managed backup workflow has been configured and tested for the CloudPilot SQLite database:

- Creates a consistent SQLite database backup from the running backend's data volume.
- Verifies the database integrity before encryption.
- Encrypts the backup locally with [age](https://age-encryption.org/).
- Uploads the encrypted file to a private Amazon S3 bucket using the AWS CLI.
- Verifies the uploaded S3 object.
- Supports downloading, decrypting, and restoring a backup.

The production restore test completed successfully, including SQLite integrity verification.

**Important:** This backup automation is configured on the operator's Mac and is not installed automatically by cloning this repository. Its script, AWS credentials, and age private identity are kept outside the repository. Never commit database backups, encryption identities, AWS credentials, access keys, or other secrets. The scheduled Mac backup requires the Mac, the user session, and Docker Desktop to be available at the scheduled time.

## Testing

Run backend tests from the backend directory:

```bash
python -m pytest -v
```

Build the frontend from the frontend directory:

```bash
npm ci
npm run build
```

## Project status

Implemented capabilities include:
- React and FastAPI application.
- User authentication and role-based administrator functions.
- Docker container monitoring and lifecycle management.
- Infrastructure health monitoring.
- Background metric collection and SQLite persistence.
- Historical CPU and memory monitoring.
- Infrastructure dashboard and charts.
- Deployment record management.
- Docker health checks.
- GitHub Actions testing, build, and GHCR image publishing.
- Tested encrypted offsite database backup and restore workflow (operator-managed).

## Future improvements

- Automated deployment to a remote production environment.
- More advanced alerting and notification delivery.
- Expanded monitoring and observability.
- Further production deployment hardening.
- AI-assisted infrastructure analysis.

## Repository

[GitHub: jpngoga/CloudPilot](https://github.com/jpngoga/CloudPilot)

---

**CloudPilot — Infrastructure visibility, container management, and reliable operations.**
