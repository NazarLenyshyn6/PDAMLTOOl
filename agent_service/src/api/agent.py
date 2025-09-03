"""

This module defines API routes for interacting with the AI agent service.
It uses FastAPI's APIRouter to register endpoints under the `/agent` prefix.

Responsibilities:
- Handle incoming requests to the agent.
- Forward validated input to the service layer.
- Stream responses back to the client using Server-Sent Events (SSE).
"""

from fastapi import APIRouter
from fastapi.responses import StreamingResponse

from schemas.agent import AgentRequest
from services.agent import agent_service


# Router configuration for agent-related endpoints
router = APIRouter(prefix="/agent", tags=["Agent"])


@router.post("/stream")
async def stream(
    agent_request: AgentRequest,
):
    """
    Stream responses from the AI agent.

    This endpoint accepts a user question, forwards it to the agent service,
    and streams back responses in real-time using Server-Sent Events (SSE).

    Args:
        agent_request (AgentRequest):
            The validated request body containing the user's question.

    Returns:
        StreamingResponse:
            A stream of events where each event is JSON-encoded.
            Possible event types:
            - {"type": "text", "data": <streamed text>}
            - {"type": "image", "data": <base64 image>}
    """
    stream = agent_service.stream(
        question=agent_request.question,
    )

    return StreamingResponse(stream, media_type="text/event-stream")
