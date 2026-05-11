"""Async SQLAlchemy session and engine setup.

Connection URL comes from DATABASE_URL (see .env). For DBeaver on the host, use a normal
PostgreSQL connection to localhost:5434 (see docker-compose host port), not the asyncpg+ SQLAlchemy URL.
"""
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase

from app.core.config import settings


class Base(DeclarativeBase):
    pass


# Force a PG-known zone so connections work when the OS/JVM uses legacy names (e.g. Asia/Calcutta).
engine = create_async_engine(
    settings.database_url,
    echo=settings.debug,
    future=True,
    connect_args={"server_settings": {"timezone": "UTC"}},
)
AsyncSessionLocal = async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)


async def get_session() -> AsyncSession:
    async with AsyncSessionLocal() as session:
        yield session
