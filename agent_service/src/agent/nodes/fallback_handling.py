"""..."""

from typing import override

from agent.nodes.base import BaseNode
from agent.state import AgentState
from agent.prompts.fallback_handling import fallback_handling_prompt
from agent.models.anthropic_ import high_temp_model


class FallbackHandlingNode(BaseNode):
    """..."""

    @override
    def invoke(self, state: AgentState):
        """..."""
        self._chain.invoke({"question": state.subtasks[0]})

        return state


fallback_handling_node = FallbackHandlingNode(
    model=high_temp_model, prompt=fallback_handling_prompt
)
