
import docker

from fastapi import FastAPI, HTTPException, Depends
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from database import Base, engine, get_db
from fastapi.middleware.cors import CORSMiddleware
from models import Deployment

app = FastAPI(
    title="CloudPilot API",
    description="Backend API for managing Docker containers",
    version="1.0.0",
    
)

Base.metadata.create_all(bind=engine)

class DeploymentCreate(BaseModel):
    project_name: str = Field(min_length=2, max_length=100)
    image: str = Field(min_length=1, max_length=255)
    container_name: str = Field(min_length=2, max_length=100)

@app.get("/")
def root():
    return {
        "message": "Welcome to CloudPilot API",
        "status": "online",
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
    }


@app.get("/containers")
def list_containers():
    try:
        client = docker.from_env()

        try:
            containers = client.containers.list(
    all=True,
    filters={"label": "com.cloudpilot.managed=true"},
)

            return [
              {
    "id": container.short_id,
    "name": container.name,
    "image": container.attrs.get("Image", "unknown"),
    "status": container.status,
    "created": container.attrs.get("Created"),
}
                for container in containers
            ]

        finally:
            client.close()

    except docker.errors.DockerException:
        raise HTTPException(
            status_code=503,
            detail="Unable to connect to Docker Engine",
        )
@app.post("/containers/{container_id}/stop")
def stop_container(container_id: str):

    try:
        client = docker.from_env()

        try:
            container = client.containers.get(container_id)

            if not container.labels.get("com.cloudpilot.managed") == "true":
                raise HTTPException(
                    status_code=403,
                    detail="This container is not managed by CloudPilot",
                )

            container.stop()

            return {
                "message": f"Container {container.name} stopped successfully",
                "status": "stopped",
            }

        finally:
            client.close()

    except docker.errors.NotFound:
        raise HTTPException(
            status_code=404,
            detail="Container not found",
        )
    except docker.errors.DockerException:
        raise HTTPException(
            status_code=503,
            detail="Unable to perform Docker operation",
        )
@app.post("/containers/{container_id}/start")
def start_container(container_id: str):
    try:
        client = docker.from_env()

        try:
            container = client.containers.get(container_id)

            if container.labels.get("com.cloudpilot.managed") != "true":
                raise HTTPException(
                    status_code=403,
                    detail="This container is not managed by CloudPilot",
                )

            container.start()

            return {
                "message": f"Container {container.name} started successfully",
                "status": "running",
            }

        finally:
            client.close()

    except docker.errors.NotFound:
        raise HTTPException(
            status_code=404,
            detail="Container not found",
        )
    except docker.errors.DockerException:
        raise HTTPException(
            status_code=503,
            detail="Unable to perform Docker operation",
        )
@app.post("/containers/{container_id}/restart")
def restart_container(container_id: str):
    try:
        client = docker.from_env()

        try:
            container = client.containers.get(container_id)

            if container.labels.get("com.cloudpilot.managed") != "true":
                raise HTTPException(
                    status_code=403,
                    detail="This container is not managed by CloudPilot",
                )

            container.restart()

            return {
                "message": f"Container {container.name} restarted successfully",
                "status": "running",
            }

        finally:
            client.close()

    except docker.errors.NotFound:
        raise HTTPException(
            status_code=404,
            detail="Container not found",
        )
    except docker.errors.DockerException:
        raise HTTPException(
            status_code=503,
            detail="Unable to perform Docker operation",
        )


@app.get("/containers/{container_id}/stats")
def get_container_stats(container_id: str):
    try:
        client = docker.from_env()

        try:
            container = client.containers.get(container_id)

            if container.labels.get("com.cloudpilot.managed") != "true":
                raise HTTPException(
                    status_code=403,
                    detail="This container is not managed by CloudPilot",
                )

            if container.status != "running":
                raise HTTPException(
                    status_code=400,
                    detail="Container must be running to retrieve statistics",
                )

            stats = container.stats(stream=False)

            cpu_stats = stats["cpu_stats"]
            precpu_stats = stats["precpu_stats"]

            cpu_delta = (
                cpu_stats["cpu_usage"]["total_usage"]
                - precpu_stats["cpu_usage"]["total_usage"]
            )

            system_delta = (
                cpu_stats["system_cpu_usage"]
                - precpu_stats["system_cpu_usage"]
            )

            online_cpus = cpu_stats.get(
                "online_cpus",
                len(cpu_stats["cpu_usage"].get("percpu_usage", [])),
            )

            cpu_percent = 0.0

            if system_delta > 0 and cpu_delta >= 0:
                cpu_percent = (
                    (cpu_delta / system_delta)
                    * online_cpus
                    * 100.0
                )

            memory_stats = stats["memory_stats"]

            memory_usage = memory_stats["usage"]
            memory_limit = memory_stats["limit"]

            memory_percent = 0.0

            if memory_limit > 0:
                memory_percent = (
                    memory_usage / memory_limit
                ) * 100.0

            networks = stats.get("networks", {})

            network_rx_bytes = sum(
                network.get("rx_bytes", 0)
                for network in networks.values()
            )

            network_tx_bytes = sum(
                network.get("tx_bytes", 0)
                for network in networks.values()
            )

            return {
                "container_id": container.short_id,
                "container_name": container.name,
                "cpu_percent": round(cpu_percent, 2),
                "memory_usage_bytes": memory_usage,
                "memory_limit_bytes": memory_limit,
                "memory_percent": round(memory_percent, 2),
                "network_rx_bytes": network_rx_bytes,
                "network_tx_bytes": network_tx_bytes,
            }

        finally:
            client.close()

    except docker.errors.NotFound:
        raise HTTPException(
            status_code=404,
            detail="Container not found",
        )

    except docker.errors.DockerException:
        raise HTTPException(
            status_code=503,
            detail="Unable to retrieve Docker statistics",
        )


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

@app.get("/deployments")
def list_deployments(db: Session = Depends(get_db)):
    deployments = (
        db.query(Deployment)
        .order_by(Deployment.created_at.desc())
        .all()
    )

    return [
        {
            "id": deployment.id,
            "project_name": deployment.project_name,
            "image": deployment.image,
            "status": deployment.status,
            "created_at": deployment.created_at.isoformat()
            if deployment.created_at else None,
        }
        for deployment in deployments
    ]


@app.post("/deployments", status_code=201)
def create_deployment(
    request: DeploymentCreate,
    db: Session = Depends(get_db),
):
    existing = db.query(Deployment).filter(
        Deployment.container_name == request.container_name,
        Deployment.status == "running",
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="A deployment with this container name is already running",
        )

    deployment = Deployment(
        project_name=request.project_name,
        image=request.image,
        container_name=request.container_name,
        status="pending",
    )

    db.add(deployment)
    db.commit()
    db.refresh(deployment)

    try:
        client = docker.from_env()

        try:
            client.images.pull(request.image)

            container = client.containers.run(
                request.image,
                name=request.container_name,
                detach=True,
                labels={"com.cloudpilot.managed": "true"},
            )

            deployment.container_id = container.id
            deployment.status = "running"

            db.commit()
            db.refresh(deployment)

            return {
                "message": "Deployment successful",
                "deployment_id": deployment.id,
                "container_id": container.short_id,
                "container_name": container.name,
                "status": deployment.status,
            }

        finally:
            client.close()

    except docker.errors.DockerException as error:
        deployment.status = "failed"
        db.commit()

        raise HTTPException(
            status_code=502,
            detail=f"Docker deployment failed: {str(error)}",
        )


