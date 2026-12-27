import os

try:
    from pydantic_settings import BaseSettings, SettingsConfigDict
except ImportError:
    from pydantic import BaseModel
    class BaseSettings(BaseModel):  # type: ignore
        def __init__(self, **data):
            for field in self.model_fields:
                if field in os.environ and field not in data:
                    data[field] = os.environ[field]
            super().__init__(**data)
    
    def SettingsConfigDict(**kwargs):  # type: ignore
        return kwargs


class Settings(BaseSettings):

    # Project Information
    PROJECT_NAME: str = "TRAVELMATE AI"
    TAGLINE: str = "Explore More. Plan Less. Let AI Guide Your Journey."
    VERSION: str = "1.0.0"
    ENVIRONMENT: str = "development"
    ALLOWED_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:8000,http://127.0.0.1:8000,http://localhost:3000,http://127.0.0.1:3000"
    AUTH_SECRET_KEY: str = ""

    # API Keys & Secrets
    GROQ_API_KEY: str = ""
    GROQ_MODEL: str = "openai/gpt-oss-120b"
    GEMINI_API_KEY: str = ""
    OPENAI_API_KEY: str = ""
    OPENWEATHER_API_KEY: str = ""
    AMADEUS_CLIENT_ID: str = ""
    AMADEUS_CLIENT_SECRET: str = ""
    GOOGLE_MAPS_API_KEY: str = ""

    # Database Configuration
    MONGODB_URI: str = "mongodb://localhost:27017"
    MONGODB_DB_NAME: str = "travelmate_ai"

    # Server Configuration
    PORT: int = 8000
    HOST: str = "0.0.0.0"

    # Environment File Configuration
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

    # API Key Availability Checks
    @property
    def has_groq_key(self) -> bool:
        return bool(self.GROQ_API_KEY.strip())

    @property
    def has_gemini_key(self) -> bool:
        return bool(self.GEMINI_API_KEY.strip())

    @property
    def has_openai_key(self) -> bool:
        return bool(self.OPENAI_API_KEY.strip())

    @property
    def has_llm_key(self) -> bool:
        return self.has_groq_key

    @property
    def has_weather_key(self) -> bool:
        return bool(self.OPENWEATHER_API_KEY.strip())

    @property
    def has_amadeus_key(self) -> bool:
        return bool(
            self.AMADEUS_CLIENT_ID.strip()
            and self.AMADEUS_CLIENT_SECRET.strip()
        )

    @property
    def has_google_maps_key(self) -> bool:
        return bool(self.GOOGLE_MAPS_API_KEY.strip())


# Create Settings Instance
settings = Settings()
