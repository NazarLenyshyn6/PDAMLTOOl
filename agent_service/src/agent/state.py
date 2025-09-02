"""..."""

from typing import List, Optional, Dict, Deque

from pydantic import BaseModel, Field


class AgentState(BaseModel):
    """..."""

    # --------------------
    question: str
    dataset_summary: str
    dependencies: List[str]

    # --------------------
    subtasks: Optional[Deque[str]] = Field(default=None)
    code: Optional[str] = Field(default=None)

    # --------------------
    max_debugging_attempts: int = Field(default=5)
    current_debugging_attempt: int = Field(default=1)

    # --------------------
    error_message: Optional[str] = Field(default=None)
    code_summary: Optional[str] = Field(default="")
    code_variables: Dict

    # --------------------
    analysis_responses: Optional[List] = Field(default_factory=list)

    ## --------------------
    visualization: Optional[str] = Field(default=None)
