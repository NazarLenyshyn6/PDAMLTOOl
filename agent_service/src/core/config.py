""" """

from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class BaseConfig(BaseSettings):
    """
    Base configuration class that loads environment variables from a `.env` file.

    This class provides a reusable configuration foundation by extending
    Pydantic's `BaseSettings`. It enforces type safety, environment-based
    overrides, and ignores any extra undefined environment variables.

    Attributes:
        model_config: Configuration specifying the path to
            the `.env` file and behavior for handling extra variables.
    """

    model_config = SettingsConfigDict(
        env_file=Path(__file__).resolve().parent.parent.parent / ".env", extra="ignore"
    )


class AnthropicModelConfig(BaseConfig):
    """
    Configuration class for Anthropic model API integration.

    Attributes:
        ANTHROPIC_API_KEY: API key for authenticating requests
            to Anthropic's services.
    """

    ANTHROPIC_API_KEY: str


class Settings(BaseSettings):
    """
    Aggregated application settings class.

    This class bundles together all individual configurations
    into a single entry point for accessing environment-driven
    application settings.

    Attributes:
        anthropic_model: Anthropic model API configuration.
    """

    anthropic_model: AnthropicModelConfig = AnthropicModelConfig()


# Global settings instance for use throughout the application
settings = Settings()
