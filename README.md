# CloudPilot

**Full-Stack Infrastructure Monitoring and Container Deployment Platform**

CloudPilot is a full-stack infrastructure monitoring and deployment management platform built with React, FastAPI, Docker, and SQLite. It provides a centralized interface for monitoring application infrastructure, tracking resource usage, viewing historical metrics, and managing containerized deployments.

## Key Features

### Infrastructure Monitoring
- Monitor the health of the CloudPilot API, frontend, Docker Engine, and database.
- Track CPU and memory resource utilization.
- Collect monitoring metrics independently of the frontend.
- Automatically collect metrics every 30 seconds through a backend background task.
- Persist historical monitoring data in SQLite.
- Display historical CPU and memory metrics through interactive charts.
- Monitor database storage and available filesystem capacity.

### Docker Container Management
- Retrieve container information and resource statistics.
- Start, stop, and restart managed containers.
- Monitor container status.
- View resource utilization for running containers.

### Deployment Management
- Create and track deployment records.
- Monitor deployment status.
- Manage containerized application deployments.

### Dashboard and Notifications
- Centralized infrastructure dashboard.
- Infrastructure health indicators.
- Monitoring alerts and notification settings.
- Historical monitoring visualizations.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, JavaScript, Vite, React Router |
| Charts | Recharts |
| Backend | Python 3.13, FastAPI, Uvicorn |
| Database | SQLite, SQLAlchemy |
| Containerization | Docker, Docker Engine API |
| CI/CD | GitHub Actions |
| Container Registry | GitHub Container Registry (GHCR) |
| Version Control | Git, GitHub |

## Architecture

CloudPilot uses a frontend/backend architecture:

1. **React frontend:** Provides the dashboard, infrastructure monitoring interface, deployment management, and charts.
2. **FastAPI backend:** Exposes REST API endpoints and manages monitoring, deployment records, and Docker operations.
3. **Background monitoring service:** Collects infrastructure metrics every 30 seconds independently of browser activity.
4. **SQLite database:** Persists monitoring history and deployment records.
5. **Docker Engine:** Provides container execution and resource information.
6. **GitHub Actions:** Runs automated backend tests, frontend builds, and Docker image publishing.

## Background Monitoring Workflow

CloudPilot does not depend on the dashboard being open to collect metrics.

- The FastAPI application starts a background monitoring task during application startup.
- The task collects API, frontend, and Docker metrics every 30 seconds.
- Metrics are saved to SQLite.
- The frontend retrieves historical metrics through the monitoring history endpoint.
- The background task is cancelled during application shutdown.

## Getting Started

### Prerequisites

- Python 3.13
- Node.js 22
- npm
- Docker Desktop or a compatible Docker Engine
- Git

### 1. Clone the repository

```bash
git clone https://github.com/jpngoga/CloudPilot.git
cd CloudPilot
```

### 2. Start the backend

```bash
cd backend

python3 -m venv .venv
source .venv/bin/activate

pip install -r requirements.txt

uvicorn main:app --reload
```

The API will be available at:

- API: http://localhost:8000
- Interactive API documentation: http://localhost:8000/docs
- Health check: http://localhost:8000/health

The default local database is SQLite. Docker statistics and container-management functionality require access to a running Docker Engine.

### 3. Start the frontend

Open a second terminal:

```bash
cd CloudPilot/frontend

npm ci
npm run dev
```

Open:

http://localhost:5173

### 4. Build Docker images

From the project root:

```bash
docker build -t cloudpilot-backend ./backend
docker build -t cloudpilot-frontend ./frontend
```

The backend container requires a persistent database volume and access to the Docker Engine socket. Configure these according to your operating system and Docker environment.

## Monitoring API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Application health check |
| GET | `/infrastructure/api/stats` | API resource statistics |
| GET | `/infrastructure/frontend/stats` | Frontend resource statistics |
| GET | `/infrastructure/docker/stats` | Docker resource statistics |
| GET | `/infrastructure/database/stats` | Database and storage statistics |
| POST | `/infrastructure/metrics/collect` | Manually trigger metric collection |
| GET | `/infrastructure/metrics/history` | Retrieve historical monitoring data |

## CI/CD Pipeline

CloudPilot uses GitHub Actions through `.github/workflows/ci.yml`.

The pipeline runs on pushes and pull requests targeting `main`.

### Backend Tests
- Sets up Python 3.13.
- Installs backend dependencies.
- Executes automated tests using pytest.

### Frontend Build
- Sets up Node.js 22.
- Installs dependencies using `npm ci`.
- Builds the React application.

### Docker Image Publishing
On pushes to `main`, after both test and build jobs pass:

- Builds the backend Docker image.
- Builds the frontend Docker image.
- Publishes both images to GitHub Container Registry.
- Creates `latest` and commit-SHA image tags.

**Note:** The current pipeline automates testing, building, and image publishing. It does not yet deploy automatically to a remote production server.

## Testing

Run backend tests from the backend directory:

```bash
python -m pytest -v
```

Build the frontend:

```bash
cd frontend
npm run build
```

## Current Project Status

Implemented:
- Full-stack React and FastAPI application.
- Docker container monitoring and management.
- Infrastructure health monitoring.
- Independent background metric collection.
- Historical CPU and memory monitoring.
- SQLite metric persistence.
- Infrastructure dashboard and charts.
- Deployment management.
- GitHub Actions CI pipeline.
- Automated Docker image publishing to GHCR.

## Future Improvements

- Remote production deployment automation.
- Authentication and role-based access control.
- More advanced infrastructure alerting.
- Expanded monitoring and observability.
- Production database and deployment hardening.
- AI-assisted infrastructure analysis.

## Repository

GitHub: https://github.com/jpngoga/CloudPilot

---

**CloudPilot — Infrastructure visibility, container management, and automated delivery.**