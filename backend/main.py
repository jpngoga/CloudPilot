
import docker

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
app = FastAPI(
    title="CloudPilot API",
    description="Backend API for managing Docker containers",
    version="1.0.0",
)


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


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)