
from pydantic import BaseModel, ConfigDict, Field, field_validator


class AnalysisRequest(BaseModel):
    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid",
    )

    client_request: str = Field(
        ...,
        min_length=30,
        max_length=20000,
        description="The original client request that needs requirement analysis.",
    )

    @field_validator("client_request")
    @classmethod
    def validate_client_request(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Client request cannot be empty or whitespace only.")

        return value
