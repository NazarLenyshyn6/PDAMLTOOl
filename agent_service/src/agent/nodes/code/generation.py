"""..."""

from typing import override

from agent.nodes.base import BaseNode
from agent.state import AgentState
from agent.prompts.code.generation import code_generation_prompt
from agent.models.anthropic_ import code_generation_model


class CodeGenerationNode(BaseNode):
    """..."""

    @override
    def invoke(self, state: AgentState):
        """..."""
        print("* CodeGenerationNode ->")
        state.code = self._chain.invoke(
            {
                "dependencies": state.dependencies,
                "dataset_summary": state.dataset_summary,
                "code_summary": state.code_summary,
                "code_variables": state.code_variables,
                "subtask": state.subtasks[0],
            }
        ).content

        return state


code_generation_node = CodeGenerationNode(
    model=code_generation_model, prompt=code_generation_prompt
)
