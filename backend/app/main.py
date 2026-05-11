import logging
import traceback

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text

from app.api import analytics, analysis, auth, bill, dispute, fraud, profile
from app.core.config import settings
from app.db import base  # noqa: F401
from app.db.session import engine
from app.utils.logger import setup_logging, get_logger

app = FastAPI(title=settings.app_name, version="1.0.0")


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger = get_logger(__name__)
    tb = "".join(traceback.format_exception(type(exc), exc, exc.__traceback__))
    logger.error(f"Unhandled exception on {request.method} {request.url.path}:\n{tb}")
    return JSONResponse(status_code=500, content={"detail": "Internal Server Error"})


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(profile.router)
app.include_router(bill.router)
app.include_router(analysis.router)
app.include_router(fraud.router)
app.include_router(dispute.router)
app.include_router(analytics.router)


async def apply_profile_schema_patch() -> None:
    async with engine.begin() as conn:
        await conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS active_profile_id INTEGER"))
        await conn.execute(text("ALTER TABLE patient_profiles ADD COLUMN IF NOT EXISTS relation VARCHAR(100)"))
        await conn.execute(
            text(
                """
                DO $$
                DECLARE constraint_name text;
                BEGIN
                    SELECT tc.constraint_name
                    INTO constraint_name
                    FROM information_schema.table_constraints tc
                    JOIN information_schema.constraint_column_usage ccu
                      ON tc.constraint_name = ccu.constraint_name
                     AND tc.table_schema = ccu.table_schema
                    WHERE tc.table_name = 'patient_profiles'
                      AND tc.constraint_type = 'UNIQUE'
                      AND ccu.column_name = 'user_id'
                    LIMIT 1;

                    IF constraint_name IS NOT NULL THEN
                        EXECUTE format('ALTER TABLE patient_profiles DROP CONSTRAINT %I', constraint_name);
                    END IF;
                END $$;
                """
            )
        )
        await conn.execute(
            text("CREATE INDEX IF NOT EXISTS ix_patient_profiles_user_id ON patient_profiles (user_id)")
        )
        await conn.execute(
            text(
                """
                DO $$
                BEGIN
                    IF NOT EXISTS (
                        SELECT 1
                        FROM information_schema.table_constraints
                        WHERE table_name = 'users'
                          AND constraint_name = 'users_active_profile_id_fkey'
                    ) THEN
                        ALTER TABLE users
                        ADD CONSTRAINT users_active_profile_id_fkey
                        FOREIGN KEY (active_profile_id) REFERENCES patient_profiles(id);
                    END IF;
                END $$;
                """
            )
        )
        await conn.execute(
            text(
                """
                UPDATE patient_profiles
                SET relation = 'Self'
                WHERE relation IS NULL;
                """
            )
        )
        await conn.execute(
            text(
                """
                UPDATE users u
                SET active_profile_id = p.id
                FROM patient_profiles p
                WHERE p.user_id = u.id
                  AND u.active_profile_id IS NULL;
                """
            )
        )
        await conn.execute(
            text(
                """
                UPDATE bills b
                SET patient_id = u.active_profile_id
                FROM users u
                WHERE b.user_id = u.id
                  AND b.patient_id IS NULL
                  AND u.active_profile_id IS NOT NULL;
                """
            )
        )


@app.on_event("startup")
async def on_startup():
    # Initialize logging
    setup_logging(logs_dir="logs", level=logging.DEBUG if settings.debug else logging.INFO)
    logger = get_logger(__name__)
    logger.info("=" * 60)
    logger.info(f"Starting {settings.app_name} v1.0.0")
    logger.info(f"Debug mode: {settings.debug}")
    logger.info(f"OCR Model: {settings.ocr_model}")
    logger.info(f"LLM Model: {settings.llm_model}")
    logger.info("=" * 60)
    
    # auto-create tables; replace with Alembic in production
    async with engine.begin() as conn:
        await conn.run_sync(base.Base.metadata.create_all)
    await apply_profile_schema_patch()
    logger.info("Database initialized successfully")


@app.get("/health")
async def health():
    return {"status": "ok"}
