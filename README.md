# CloudPilot

**AI-Ready Infrastructure Monitoring and Deployment Platform**

CloudPilot is a full-stack infrastructure monitoring and deployment management platform designed to help developers monitor application health, track resource usage, and manage containerized services from a centralized interface.

The platform combines a React frontend, a Python FastAPI backend, Docker integration, and persistent SQLite storage to provide infrastructure visibility and deployment management.


## Features

### Infrastructure Monitoring
- Monitor API, frontend, Docker Engine, and database health.
- View infrastructure component availability.
- Track CPU and memory usage.
- View historical CPU and memory usage through interactive charts.
- Automatically collect monitoring metrics every 30 seconds while the Infrastructure page is open.
- Store historical monitoring records in SQLite.

### Deployment Management
- Manage application deployments.
- Track deployment status.
- Work with Docker containers and containerized applications.

### Infrastructure Dashboard
- View registered infrastructure components.
- Search and filter components by status.
- Inspect individual component details.
- View resource usage and service health information.

### Container Monitoring
- Retrieve Docker container statistics.
- Monitor running containers.
- View aggregate Docker resource metrics.


## Technology Stack

### Frontend
- React
- JavaScript
- Vite
- React Router
- Recharts
- CSS

### Backend
- Python
- FastAPI
- SQLAlchemy
- Uvicorn

### Database
- SQLite
- SQLAlchemy ORM

### Infrastructure and DevOps
- Docker
- Docker Engine API
- Docker containerization
- Git and GitHub

## Project Architecture

CloudPilot uses a frontend/backend architecture:

- **Frontend:** Provides the user interface, infrastructure dashboard, deployment pages, and monitoring charts.
- **Backend:** Provides REST API endpoints, infrastructure health checks, Docker statistics, and monitoring data collection.
- **Database:** Stores deployment information and historical monitoring metrics.
- **Docker:** Runs containerized application services and provides container statistics.

## Getting Started

Follow these steps to run CloudPilot locally.

### Prerequisites

Make sure you have installed:

- Python 3.12 or later
- Node.js and npm
- Docker Desktop
- Git

### 1. Clone the repository

```bash
git clone https://github.com/jpngoga/CloudPilot.git
cd CloudPilot
```

### 2. Set up the backend

```bash
cd backend

python -m venv .venv
source .venv/bin/activate

pip install -r requirements.txt
```

Start the FastAPI development server:

```bash
uvicorn main:app --reload
```

Backend API:

http://localhost:8000

API documentation:

http://localhost:8000/docs

### 3. Set up the frontend

Open a second terminal:

```bash
cd CloudPilot/frontend

npm install
npm run dev
```

Open the frontend in your browser:

http://localhost:5173

### 4. Docker

Make

## Monitoring API Endpoints

CloudPilot provides the following infrastructure monitoring endpoints:

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Check application health |
| GET | `/infrastructure/api/stats` | Retrieve API resource statistics |
| GET | `/infrastructure/frontend/stats` | Retrieve frontend resource statistics |
| GET | `/infrastructure/docker/stats` | Retrieve Docker resource statistics |
| GET | `/infrastructure/database/stats` | Retrieve database statistics |
| POST | `/infrastructure/metrics/collect` | Collect and store monitoring metrics |
| GET | `/infrastructure/metrics/history` | Retrieve historical monitoring data |

### Historical Monitoring

Monitoring metrics are stored in the SQLite database.

The frontend requests new measurements every 30 seconds while the Infrastructure page is open. Historical records can be retrieved through the monitoring history endpoint.

The history

## Current Project Status

CloudPilot is under active development.

Currently implemented:
- Infrastructure health monitoring.
- Docker container resource monitoring.
- Historical CPU and memory metrics.
- Interactive resource usage charts.
- SQLite metric persistence.
- Deployment management interface.
- Responsive infrastructure dashboard.

### Current Limitations

- Historical metric collection runs while the Infrastructure page is open.
- Background monitoring independent of the frontend is not yet implemented.
- Docker resource metrics represent aggregated container statistics, not direct Docker daemon CPU usage.
- AI-powered functionality is a planned direction, not a currently documented working feature.

## Future Improvements

- Background monitoring and scheduled metric collection.
- Infrastructure alerts and notifications.
- More detailed deployment history.
- Expanded container management.
- AI-assisted infrastructure insights.
- Production deployment and monitoring improvements.