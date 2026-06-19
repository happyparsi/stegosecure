from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    # Environment
    ENVIRONMENT: str = "local"
    DEBUG: bool = True

    # Database
    DATABASE_URL: str = "sqlite:///./stegosecure_dev.db"

    # JWT
    JWT_PRIVATE_KEY: str
    JWT_PUBLIC_KEY: str
    JWT_EXPIRE_MINUTES: int = 15
    REFRESH_EXPIRE_DAYS: int = 7

    # Storage
    STORAGE_TYPE: str = "local"
    LOCAL_STORAGE_PATH: str = "./local_store"
    MAX_UPLOAD_MB: int = 50

    # Celery
    CELERY_BROKER_URL: str = "db+sqlite:///./celerydb.sqlite"
    CELERY_RESULT_BACKEND: str = "db+sqlite:///./celerydb.sqlite"
    CELERY_TASK_ALWAYS_EAGER: bool = True

    class Config:
        env_file = "../.env"
        env_file_encoding = "utf-8"

settings = Settings()
