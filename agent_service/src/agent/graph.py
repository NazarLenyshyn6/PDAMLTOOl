"""

This module defines the AgentGraph class, which represents the execution
graph of an AI agent. The graph coordinates task decomposition, code
generation, execution, debugging, analysis response, visualization, and
fallback handling.

Responsibilities:
- Initialize and manage the agent's state.
- Add nodes and edges to the execution graph.
- Support conditional routing based on runtime outcomes.
- Compile the graph for execution within the agent pipeline.
"""

from typing import Any, Type

from pydantic import BaseModel, ConfigDict, PrivateAttr
from langgraph.graph import StateGraph, START, END


from agent.state import AgentState
from agent.nodes.task_decomposition import (
    TaskDecompositionNode,
    task_decomposition_node,
)
from agent.nodes.code.generation import CodeGenerationNode, code_generation_node
from agent.nodes.code.debugging import CodeDebuggingNode, code_debugging_node
from agent.nodes.code.execution import CodeExecutionNode
from agent.nodes.visualization_display import VisualizationDisplayNode
from agent.nodes.analysis_response import AnalysisResponseNode, analysis_response_node
from agent.nodes.fallback_handling import FallbackHandlingNode, fallback_handling_node
from agent.nodes.conditional_routing import routing_from_code_executor


class AgentGraph(BaseModel):
    """
    Represents the execution graph of the AI agent.

    Attributes:
        state: The agent's state model.
        task_decomposition_node: Node responsible for task decomposition.
        code_generation_node: Node responsible for generating code.
        code_debagging_node: Node responsible for debugging code.
        analysis_response_node: Node responsible for producing analysis responses.
        fallback_handling_node: Node responsible for handling fallback logic.

    Private Attributes:
        _graph (StateGraph): Internal state graph managing nodes and edges.

    """

    model_config = ConfigDict(arbitrary_types_allowed=True)

    state: Type[AgentState]
    task_decomposition_node: TaskDecompositionNode
    code_generation_node: CodeGenerationNode
    code_debagging_node: CodeDebuggingNode
    analysis_response_node: AnalysisResponseNode
    fallback_handling_node: FallbackHandlingNode

    _graph: StateGraph = PrivateAttr()

    def model_post_init(self, __context: Any) -> None:
        """
        Post-initialization hook to create a new StateGraph for the agent.

        Args:
            __context (Any): Context provided during Pydantic initialization.
        """
        self._graph = StateGraph(self.state)

    def _add_nodes(self):
        """
        Add all nodes to the internal StateGraph.

        Nodes include:
            - Task decomposition
            - Code generation
            - Code execution
            - Code debugging
            - Analysis response
            - Fallback handling
            - Visualization display
        """
        self._graph.add_node("task_decomposer", self.task_decomposition_node.invoke)
        self._graph.add_node("code_generator", self.code_generation_node.invoke)
        self._graph.add_node("code_executor", CodeExecutionNode.invoke)
        self._graph.add_node("code_debugger", self.code_debagging_node.invoke)
        self._graph.add_node("analysis_responder", self.analysis_response_node.invoke)
        self._graph.add_node("fallback_handler", self.fallback_handling_node.invoke)
        self._graph.add_node("visualization_display", VisualizationDisplayNode.invoke)

    def _add_edges(self):
        """
        Define linear edges between nodes to establish execution flow.

        Execution order:
            START -> task_decomposer -> code_generator -> code_executor
            -> code_debugger (if needed) -> analysis_responder -> END
            visualization_display -> analysis_responder
            fallback_handler -> END
        """
        self._graph.add_edge(START, "task_decomposer")
        self._graph.add_edge("task_decomposer", "code_generator")
        self._graph.add_edge("code_generator", "code_executor")
        self._graph.add_edge("code_debugger", "code_executor")
        self._graph.add_edge("visualization_display", "analysis_responder")
        self._graph.add_edge("analysis_responder", END)
        self._graph.add_edge("fallback_handler", END)

    def _add_conditional_edges(self):
        """
        Add conditional edges based on execution results from the code executor.

        Routing dictionary maps outcomes to next nodes:
            - visualization_display
            - analysis_responder
            - fallback_handler
            - code_debugger
        """
        self._graph.add_conditional_edges(
            "code_executor",
            routing_from_code_executor,
            {
                "visualization_display": "visualization_display",
                "analysis_responder": "analysis_responder",
                "fallback_handler": "fallback_handler",
                "code_debugger": "code_debugger",
            },
        )

    def compile(self):
        """
        Compile the StateGraph by adding nodes, edges, and conditional routing.

        Returns:
            StateGraph: The fully configured and compiled execution graph ready for use.
        """
        self._add_nodes()
        self._add_edges()
        self._add_conditional_edges()

        return self._graph.compile()


# Preconfigured agent graph instance, ready for execution
agent = AgentGraph(
    state=AgentState,
    task_decomposition_node=task_decomposition_node,
    code_generation_node=code_generation_node,
    code_debagging_node=code_debugging_node,
    analysis_response_node=analysis_response_node,
    fallback_handling_node=fallback_handling_node,
).compile()
