"""..."""

from typing import override

from agent.nodes.base import BaseNode
from agent.state import AgentState
from agent.prompts.code.debugging import code_debugging_prompt
from agent.models.anthropic_ import code_debugging_model


class CodeDebuggingNode(BaseNode):
    """..."""

    @override
    def invoke(self, state: AgentState):
        """..."""

        # Generate corrected code based on current code, error message, and context
        state.code = self._chain.invoke(
            {
                "question": state.subtasks[0],
                "dependencies": state.dependencies,
                "dataset_summary": state.dataset_summary,
                "code": state.code,
                "error_message": state.error_message,
                "code_summary": state.code_summary,
                "code_variables": state.code_variables.keys(),
            }
        ).content

        # Increment the debugging attempt counter
        state.current_debugging_attempt = state.current_debugging_attempt + 1


code_debugging_node = CodeDebuggingNode(
    model=code_debugging_model, prompt=code_debugging_prompt
)
