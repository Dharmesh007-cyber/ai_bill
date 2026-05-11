from celery import Celery

from app.core.config import settings

celery_app = Celery(
    "checkmybill",
    broker=settings.redis_url,
    backend=settings.redis_url,
    include=["app.workers.tasks"],
)

# Configure Celery to use Redis transport explicitly
celery_app.conf.update(
    broker_transport_options={"visibility_timeout": 3600},  # 1 hour
    result_backend_transport_options={"visibility_timeout": 3600},
    task_track_started=True,
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    broker_transport="redis",  # Explicitly use Redis transport
    result_backend="redis://redis:6379/0",  # Ensure backend uses Redis
)

celery_app.conf.beat_scheduler = "celery.beat:PersistentScheduler"
