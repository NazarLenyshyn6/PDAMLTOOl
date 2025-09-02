"""..."""

from typing import List, Optional, Dict

from pydantic import BaseModel, Field


class AgentState(BaseModel):
    """..."""

    # --------------------
    question: str
    dataset_summary: str
    dependencies: List[str]
    code_variables: Dict

    # --------------------
    task: Optional[str] = Field(default=None)
    code: Optional[str] = Field(default=None)

    # --------------------
    error_message: Optional[str] = Field(default=None)
    max_debugging_attempts: int = Field(default=5)
    current_debugging_attempt: int = Field(default=1)

    # --------------------
    analysis_response: Optional[List] = Field(default_factory=list)
    visualization: Optional[str] = Field(default=None)
