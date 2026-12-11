
import docker
import os
import shutil
import logging
import asyncio
from contextlib import asynccontextmanager
from datetime import datetime, timezone, timedelta

from fastapi import FastAPI, HTTPException, Depends, Query, Request
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from database import Base, engine, get_db, SessionLocal
from fastapi.middleware.cors import CORSMiddleware
from models import Deployment, MonitoringMetric, User
from fastapi.responses import JSONResponse
import jwt
from jwt.exceptions import InvalidTokenError
from pwdlib import PasswordHash

@asynccontextmanager
async def lifespan(app: FastAPI):
    monitoring_task = asyncio.create_task(monitoring_loop())

    try:
        yield
    finally:
        monitoring_task.cancel()

        try:
            await monitoring_task
        except asyncio.CancelledError:
            pass
app = FastAPI(
    title="CloudPilot API",
    description="Backend API for managing Docker containers",
    version="1.0.0",
    lifespan=lifespan,

    
)

APP_ENVIRONMENT = os.getenv("CLOUDPILOT_ENV", "Development")

Base.metadata.create_all(bind=engine)


password_hash = PasswordHash.recommended()
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_MINUTES = 60


class LoginRequest(BaseModel):
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=1, max_length=256)

class UserCreateRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=150)
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=12, max_length=256)
    role: str = "user"


class UserRoleRequest(BaseModel):
    role: str


class UserStatusRequest(BaseModel):
    is_active: bool


def require_admin(request: Request, db: Session):
    user = db.query(User).filter(
        User.email == request.state.user_email
    ).first()

    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="Account unavailable")

    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Administrator access required")

    return user



def create_access_token(email: str) -> str:
    secret = os.getenv("JWT_SECRET_KEY")
    if not secret:
        raise HTTPException(status_code=503, detail="Authentication is not configured")
    expires = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_MINUTES)
    return jwt.encode(
        {"sub": email, "exp": expires},
        secret,
        algorithm=JWT_ALGORITHM
    )


@app.middleware("http")
async def require_authentication(request: Request, call_next):
    public_paths = {"/", "/health", "/auth/login", "/docs", "/openapi.json", "/redoc"}
    path = request.url.path

    if path in public_paths or path.startswith(("/docs/", "/redoc/")):
        return await call_next(request)

    authorization = request.headers.get("Authorization", "")
    if not authorization.startswith("Bearer "):
        return JSONResponse(
            status_code=401,
            content={"detail": "Authentication required"}
        )

    secret = os.getenv("JWT_SECRET_KEY")
    if not secret:
        return JSONResponse(
            status_code=503,
            content={"detail": "Authentication is not configured"}
        )

    token = authorization.split(" ", 1)[1].strip()
    try:
        payload = jwt.decode(token, secret, algorithms=[JWT_ALGORITHM])
        email = payload.get("sub")
        if not email:
            raise InvalidTokenError("Missing subject")
    except InvalidTokenError:
        return JSONResponse(
            status_code=401,
            content={"detail": "Invalid or expired token"}
        )

    db = SessionLocal()
    try:
        user = db.query(User).filter(User.email == email).first()

        if not user or not user.is_active:
            return JSONResponse(
                status_code=401,
                content={"detail": "Account is inactive or unavailable"}
            )

    except Exception:
        return JSONResponse(
            status_code=503,
            content={"detail": "Unable to verify account status"}
        )
    finally:
        db.close()

    request.state.user_email = email
    return await call_next(request)


@app.post("/auth/login")
def login(credentials: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(
        User.email == credentials.email.lower().strip()
    ).first()

    if (
        not user
        or not user.is_active
        or not password_hash.verify(credentials.password, user.hashed_password)
    ):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    return {
        "access_token": create_access_token(user.email),
        "token_type": "bearer",
        "expires_in": ACCESS_TOKEN_MINUTES * 60
    }


@app.get("/auth/me")
def get_current_user(request: Request, db: Session = Depends(get_db)):
    user = db.query(User).filter(
        User.email == request.state.user_email
    ).first()

    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="User account is unavailable")

    return {
        "id": user.id,
        "email": user.email,
        "full_name": user.full_name,
        "role": user.role,
        "is_active": user.is_active
    }




@app.get("/users")
def list_users(request: Request, db: Session = Depends(get_db)):
    require_admin(request, db)

    users = db.query(User).order_by(User.id).all()

    return [
        {
            "id": user.id,
            "full_name": user.full_name,
            "email": user.email,
            "role": user.role,
            "is_active": user.is_active,
            "created_at": user.created_at
        }
        for user in users
    ]


@app.post("/users", status_code=201)
def create_user(
    data: UserCreateRequest,
    request: Request,
    db: Session = Depends(get_db)
):
    require_admin(request, db)

    full_name = data.full_name.strip()
    email = data.email.lower().strip()
    role = data.role.strip().lower()

    if len(full_name) < 2 or "@" not in email:
        raise HTTPException(status_code=400, detail="Invalid name or email")

    if role not in ("admin", "user"):
        raise HTTPException(status_code=400, detail="Invalid role")

    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=409, detail="Email already registered")

    user = User(
        full_name=full_name,
        email=email,
        hashed_password=password_hash.hash(data.password),
        role=role,
        is_active=True
    )

    db.add(user)

    try:
        db.commit()
        db.refresh(user)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Email already registered")

    return {
        "id": user.id,
        "full_name": user.full_name,
        "email": user.email,
        "role": user.role,
        "is_active": user.is_active
    }


@app.patch("/users/{user_id}/status")
def update_user_status(
    user_id: int,
    data: UserStatusRequest,
    request: Request,
    db: Session = Depends(get_db)
):
    admin = require_admin(request, db)

    user = db.query(User).filter(User.id == user_id).first()

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if user.id == admin.id and not data.is_active:
        raise HTTPException(status_code=400, detail="You cannot deactivate your own account")

    if not data.is_active and user.role == "admin" and user.is_active:
        active_admins = db.query(User).filter(
            User.role == "admin",
            User.is_active == True
        ).count()

        if active_admins <= 1:
            raise HTTPException(status_code=400, detail="Cannot deactivate the last administrator")

    user.is_active = data.is_active
    db.commit()

    return {"message": "Account status updated", "is_active": user.is_active}


@app.patch("/users/{user_id}/role")
def update_user_role(
    user_id: int,
    data: UserRoleRequest,
    request: Request,
    db: Session = Depends(get_db)
):
    admin = require_admin(request, db)

    role = data.role.strip().lower()

    if role not in ("admin", "user"):
        raise HTTPException(status_code=400, detail="Invalid role")

    user = db.query(User).filter(User.id == user_id).first()

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if user.id == admin.id and role != "admin":
        raise HTTPException(
            status_code=400,
            detail="You cannot remove your own administrator role"
        )

    if user.role == "admin" and role == "user" and user.is_active:
        active_admins = db.query(User).filter(
            User.role == "admin",
            User.is_active == True
        ).count()

        if active_admins <= 1:
            raise HTTPException(status_code=400, detail="Cannot demote the last administrator")

    user.role = role
    db.commit()

    return {"message": "Account role updated", "role": user.role}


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
@app.get("/environment")
def get_environment():
    return {
        "environment": APP_ENVIRONMENT,
    }
@app.get("/infrastructure/api/stats")
def get_api_container_stats():
    try:
        client = docker.from_env()

        try:
            container = client.containers.get("cloudpilot-api")

            if container.status != "running":
                raise HTTPException(
                    status_code=400,
                    detail="CloudPilot API container is not running",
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

            memory_percent = (
                (memory_usage / memory_limit) * 100.0
                if memory_limit > 0
                else 0.0
            )

            return {
                "container_name": container.name,
                "cpu_percent": round(cpu_percent, 2),
                "memory_usage_bytes": memory_usage,
                "memory_limit_bytes": memory_limit,
                "memory_percent": round(memory_percent, 2),
            }

        finally:
            client.close()

    except docker.errors.DockerException:
        raise HTTPException(
            status_code=503,
            detail="Unable to retrieve API container statistics",
        )
@app.get("/infrastructure/frontend/stats")
def get_frontend_container_stats():
    try:
        client = docker.from_env()

        try:
            container = client.containers.get("cloudpilot-frontend")

            if container.status != "running":
                raise HTTPException(
                    status_code=400,
                    detail="Frontend container is not running",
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

            memory_percent = (
                (memory_usage / memory_limit) * 100.0
                if memory_limit > 0
                else 0.0
            )

            return {
                "container_name": container.name,
                "cpu_percent": round(cpu_percent, 2),
                "memory_usage_bytes": memory_usage,
                "memory_limit_bytes": memory_limit,
                "memory_percent": round(memory_percent, 2),
            }

        finally:
            client.close()

    except docker.errors.DockerException:
        raise HTTPException(
            status_code=503,
            detail="Unable to retrieve frontend container statistics",
        )

@app.get("/health")
def health_check():
    checks = {
        "api": "healthy",
        "docker": "unavailable",
        "database": "unavailable",
    }

    try:
        client = docker.from_env()
        client.ping()
        client.close()
        checks["docker"] = "healthy"
    except docker.errors.DockerException:
        checks["docker"] = "unhealthy"

    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        checks["database"] = "healthy"
    except Exception:
        checks["database"] = "unhealthy"

    overall_status = (
        "healthy"
        if all(value == "healthy" for value in checks.values())
        else "degraded"
    )

    return {
        "status": overall_status,
        "components": checks,
    }

@app.get("/infrastructure/docker/stats")
def get_docker_stats():
    try:
        client = docker.from_env()

        try:
            containers = client.containers.list()

            total_cpu = 0.0
            total_memory = 0
            total_memory_limit = 0

            for container in containers:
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

                if system_delta > 0 and cpu_delta >= 0:
                    total_cpu += (
                        (cpu_delta / system_delta)
                        * online_cpus
                        * 100.0
                    )

                memory_stats = stats["memory_stats"]

                total_memory += memory_stats["usage"]
                total_memory_limit += memory_stats["limit"]

            memory_percent = (
                (total_memory / total_memory_limit) * 100.0
                if total_memory_limit > 0
                else 0.0
            )

            return {
                "running_containers": len(containers),
                "cpu_percent": round(total_cpu, 2),
                "memory_usage_bytes": total_memory,
                "memory_limit_bytes": total_memory_limit,
                "memory_percent": round(memory_percent, 2),
            }

        finally:
            client.close()

    except docker.errors.DockerException:
        raise HTTPException(
            status_code=503,
            detail="Unable to retrieve Docker resource statistics",
        )



@app.get("/infrastructure/metrics/history")
def get_monitoring_history(
    component: str = None,
    limit: int = 50,
    db: Session = Depends(get_db),
):
    query = db.query(MonitoringMetric)

    if component:
        query = query.filter(
            MonitoringMetric.component == component
        )

    metrics = (
        query
        .order_by(MonitoringMetric.recorded_at.desc())
        .limit(limit)
        .all()
    )

    return [
        {
            "component": metric.component,
            "cpu_percent": metric.cpu_percent,
            "memory_percent": metric.memory_percent,
            "recorded_at": metric.recorded_at.isoformat(),
        }
        for metric in reversed(metrics)
    ]


def save_monitoring_metrics(db: Session):
    components = [
        ("CloudPilot API", get_api_container_stats),
        ("Frontend", get_frontend_container_stats),
        ("Docker", get_docker_stats),
    ]

    recorded = 0

    for component, stats_function in components:
        try:
            stats = stats_function()

            metric = MonitoringMetric(
                component=component,
                cpu_percent=stats["cpu_percent"],
                memory_percent=stats["memory_percent"],
            )

            db.add(metric)
            recorded += 1

        except HTTPException:
            logging.exception(
                "Failed to collect metrics for %s",
                component,
            )

    db.commit()

    return {
        "message": "Monitoring metrics collected",
        "recorded": recorded,
    }


def collect_background_metrics():
    db = SessionLocal()

    try:
        result = save_monitoring_metrics(db)
        logging.info("%s", result)

    except Exception:
        db.rollback()
        logging.exception("Background monitoring collection failed")

    finally:
        db.close()


async def monitoring_loop():
    while True:
        await asyncio.to_thread(collect_background_metrics)
        await asyncio.sleep(30)


@app.post("/infrastructure/metrics/collect")
def collect_monitoring_metrics(db: Session = Depends(get_db)):
    return save_monitoring_metrics(db)
    
@app.get("/infrastructure/database/stats")
def get_database_stats(db: Session = Depends(get_db)):
    database_path = "/data/cloudpilot.db"
    storage_path = "/data"

    try:
        db.execute(text("SELECT 1"))

        # Database file size
        database_size_bytes = os.path.getsize(database_path)

        # Total application storage used
        application_storage_bytes = 0

        for root, dirs, files in os.walk(storage_path):
            for file in files:
                file_path = os.path.join(root, file)

                if os.path.isfile(file_path):
                    application_storage_bytes += os.path.getsize(file_path)

        # Filesystem capacity and available space
        storage = shutil.disk_usage(storage_path)

        storage_used_percent = round(
            (storage.used / storage.total) * 100,
            2,
        )

        return {
            "status": "healthy",
            "database_size_bytes": database_size_bytes,
            "database_size_mb": round(
                database_size_bytes / (1024 * 1024), 2
            ),
            "application_storage_bytes": application_storage_bytes,
            "application_storage_mb": round(
                application_storage_bytes / (1024 * 1024), 2
            ),
            "storage_total_bytes": storage.total,
            "storage_used_bytes": storage.used,
            "storage_free_bytes": storage.free,
            "storage_used_percent": storage_used_percent,
        }

    except Exception:
        raise HTTPException(
            status_code=503,
            detail="Unable to retrieve storage statistics",
        )
    database_path = "/data/cloudpilot.db"

    try:
        db.execute(text("SELECT 1"))

        database_size_bytes = os.path.getsize(database_path)

        return {
            "status": "healthy",
            "database_size_bytes": database_size_bytes,
            "database_size_mb": round(
                database_size_bytes / (1024 * 1024), 2
            ),
        }

    except Exception:
        raise HTTPException(
            status_code=503,
            detail="Unable to retrieve database statistics",
        )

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

@app.get("/logs")
def get_system_logs(
    container_id: str | None = Query(default=None),
    level: str | None = Query(default=None),
    limit: int = Query(default=100, ge=1, le=1000),
):
    allowed_levels = {"INFO", "WARNING", "ERROR", "DEBUG"}

    if level and level.upper() not in allowed_levels:
        raise HTTPException(
            status_code=400,
            detail="Invalid log level",
        )

    try:
        client = docker.from_env()

        try:
            containers = client.containers.list(
                all=True,
                filters={"label": "com.cloudpilot.managed=true"},
            )

            if container_id:
                containers = [
                    container
                    for container in containers
                    if container.id.startswith(container_id)
                    or container.name == container_id
                ]

                if not containers:
                    raise HTTPException(
                        status_code=404,
                        detail="CloudPilot-managed container not found",
                    )

            logs = []

            for container in containers:
                try:
                    output = container.logs(
                        stdout=True,
                        stderr=True,
                        timestamps=True,
                        tail=limit,
                    )

                    for line in output.decode(
                        "utf-8",
                        errors="replace",
                    ).splitlines():

                        parts = line.split(" ", 1)

                        if len(parts) != 2:
                            continue

                        timestamp, message = parts

                        message_upper = message.upper()

                        if "ERROR" in message_upper or "EXCEPTION" in message_upper:
                            log_level = "ERROR"
                        elif "WARNING" in message_upper or "WARN" in message_upper:
                            log_level = "WARNING"
                        elif "DEBUG" in message_upper:
                            log_level = "DEBUG"
                        else:
                            log_level = "INFO"

                        if level and log_level != level.upper():
                            continue

                        logs.append({
                            "container_id": container.short_id,
                            "container_name": container.name,
                            "timestamp": timestamp,
                            "level": log_level,
                            "message": message,
                        })

                except docker.errors.DockerException:
                    continue

            logs.sort(
                key=lambda entry: entry["timestamp"],
                reverse=True,
            )

            return {
                "total": len(logs),
                "logs": logs[:limit],
            }

        finally:
            client.close()

    except docker.errors.DockerException:
        raise HTTPException(
            status_code=503,
            detail="Unable to retrieve Docker container logs",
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
    allow_headers=["Content-Type", "Authorization"],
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

@app.post("/deployments/{deployment_id}/redeploy")
def redeploy_deployment(
    deployment_id: int,
    db: Session = Depends(get_db),
):
    deployment = db.query(Deployment).filter(
        Deployment.id == deployment_id
    ).first()

    if not deployment:
        raise HTTPException(
            status_code=404,
            detail="Deployment not found",
        )

    client = docker.from_env()

    try:
        # Pull the image before replacing the existing container.
        client.images.pull(deployment.image)

        # Find the existing container by its stored name.
        try:
            old_container = client.containers.get(
                deployment.container_name
            )

            if old_container.labels.get("com.cloudpilot.managed") != "true":
                raise HTTPException(
                    status_code=409,
                    detail="Container is not managed by CloudPilot",
                )

            old_container.reload()

            if old_container.status == "running":
                old_container.stop()

            old_container.remove()

        except docker.errors.NotFound:
            pass

        deployment.status = "pending"
        db.commit()

        # Create the replacement container.
        container = client.containers.run(
            deployment.image,
            name=deployment.container_name,
            detach=True,
            labels={"com.cloudpilot.managed": "true"},
        )

        deployment.container_id = container.id
        deployment.status = "running"

        db.commit()
        db.refresh(deployment)

        return {
            "message": "Redeployment successful",
            "deployment_id": deployment.id,
            "container_id": container.short_id,
            "container_name": container.name,
            "status": deployment.status,
        }

    except docker.errors.DockerException as error:
        deployment.status = "failed"
        db.commit()

        raise HTTPException(
            status_code=502,
            detail=f"Docker redeployment failed: {str(error)}",
        )

    finally:
        client.close()
