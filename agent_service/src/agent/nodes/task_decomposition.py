"""..."""

from typing import override


from agent.nodes.base import BaseNode
from agent.state import AgentState
from agent.prompts.task_decomposition import task_decomposition_prompt
from agent.models.anthropic_ import medium_temp_model


class TaskDecompositionNode(BaseNode):
    """..."""

    @override
    def invoke(self, state: AgentState):
        """..."""

        print("* TaskDecompositionNode -> ")
        state.task = self._chain.invoke(
            {"question": state.question},
            config={"metadata": {"stream": False}},
        ).content

        return state


task_decomposition_node = TaskDecompositionNode(
    model=medium_temp_model,
    prompt=task_decomposition_prompt,
)
