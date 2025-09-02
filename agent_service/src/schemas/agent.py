"""
...
"""

from pydantic import BaseModel


class AgentRequest(BaseModel):
    """
    Data model representing a request to an AI agent.

    Attributes:
        question: The user's question or query to be processed by the agent.
    """

    question: str
