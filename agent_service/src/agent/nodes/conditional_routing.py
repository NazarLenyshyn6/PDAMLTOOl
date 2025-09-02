"""..."""

from agent.state import AgentState


def routing_from_code_executor(state: AgentState):
    """..."""

    if state.error_message is not None:
        """..."""
        if state.current_debugging_attempt < state.max_debugging_attempts:
            return "code_debugger"
        return "fallback_handler"
    else:
        if state.visualization:
            return "visualization_display"
        return "analysis_responder"
