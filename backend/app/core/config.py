"""Application configuration settings."""

from pydantic import Field

try:
    from pydantic_settings import BaseSettings, SettingsConfigDict
except ImportError:  # pragma: no cover - fallback for pydantic v1 environments
    from pydantic import BaseSettings  # type: ignore
    SettingsConfigDict = None  # type: ignore


class Settings(BaseSettings):
    if SettingsConfigDict is not None:
        model_config = SettingsConfigDict(env_file=".env", case_sensitive=False)

    app_name: str = "CheckMyBill.AI"
    debug: bool = False

    database_url: str = Field(
        "postgresql+asyncpg://postgres:postgres@localhost:5434/checkmybill", env="DATABASE_URL"
    )
    redis_url: str = Field("redis://localhost:6379/0", env="REDIS_URL")

    jwt_secret_key: str = Field("super-secret-key", env="JWT_SECRET_KEY")
    jwt_algorithm: str = "HS256"
    jwt_access_token_expire_minutes: int = Field(60 * 24 * 7, env="JWT_EXPIRE_MIN")  # 7 days

    upload_dir: str = Field("/data/uploads", env="UPLOAD_DIR")

    openrouter_api_key: str = Field("", env="OPENROUTER_API_KEY")
    openrouter_base_url: str = Field("https://openrouter.ai/api/v1", env="OPENROUTER_BASE_URL")
    # free, high-quality defaults on OpenRouter (can override via env)
    ocr_model: str = Field("nvidia/nemotron-nano-12b-v2-vl:free", env="OCR_MODEL")
    ocr_model_fallback: str = Field("qwen/qwen2-vl:free", env="OCR_MODEL_FALLBACK")

    llm_model: str = Field("nvidia/nemotron-nano-12b-v2-vl:free", env="LLM_MODEL")
    llm_model_fallback: str = Field("qwen/qwen2.5-72b-instruct:free", env="LLM_MODEL_FALLBACK")
    
    if SettingsConfigDict is None:
        class Config:
            env_file = ".env"
            case_sensitive = False


settings = Settings()
