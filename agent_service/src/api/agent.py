"""..."""

from fastapi import APIRouter
from fastapi.responses import StreamingResponse

from src.schemas.agent import AgentRequest
from src.services.agent import agent_service


router = APIRouter(prefix="/agent", tags=["Agent"])


@router.post("/stream")
async def stream(
    agent_request: AgentRequest,
):
    """
    ...
    """
    stream = agent_service.stream(
        question=agent_request.question,
    )

    return StreamingResponse(stream, media_type="text/event-stream")
