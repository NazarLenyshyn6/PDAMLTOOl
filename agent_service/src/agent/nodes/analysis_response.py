"""..."""

from typing import override
from pprint import pformat

from agent.nodes.base import BaseNode
from agent.state import AgentState
from agent.prompts.analysis_response import analysis_response_prompt
from agent.models.anthropic_ import high_temp_model


class AnalysisResponseNode(BaseNode):
    """..."""

    @staticmethod
    def _parse_analysis_response(analysis_response: list) -> str:
        """
        Convert a raw analysis report list into a formatted string.

        Args:
            analysis_response: List of analysis steps, where each step
                                    may be a string or a dictionary.

        Returns:
            str: Formatted, human-readable string of the analysis report.
        """

        lines = []
        for i, entry in enumerate(analysis_response, 1):
            lines.append(f"Step {i}:")
            if isinstance(entry, dict):
                # Format dictionary entries with indentation for readability
                for key, value in entry.items():
                    formatted_value = pformat(value, indent=4, width=80)
                    lines.append(f"  {key}: {formatted_value}")
            else:
                lines.append(f"  {entry}")
            lines.append("")

        return "\n".join(lines)

    @override
    def invoke(self, state: AgentState):

        print("* AnalysisReportGenerationNode -> ")

        # Format raw analysis report for clarity
        analysis_responses = [
            self._parse_analysis_response(analysis_response)
            for analysis_response in state.analysis_responses
        ]

        # Generate a polished report using the model chain
        self._chain.invoke(
            {
                "question": state.question,
                "analysis_responses": analysis_responses,
            }
        ).content

        return state


analysis_response_node = AnalysisResponseNode(
    model=high_temp_model, prompt=analysis_response_prompt
)
