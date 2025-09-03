"""
This module defines the AgentRequest data model used for structuring
requests to the AI agent. It ensures consistency and validation
of incoming user queries by leveraging Pydantic's BaseModel.
"""

from pydantic import BaseModel


class AgentRequest(BaseModel):
    """
    Data model representing a request to an AI agent.

    Attributes:
        question: The user's question or query to be processed by the agent.
    """

    question: str
