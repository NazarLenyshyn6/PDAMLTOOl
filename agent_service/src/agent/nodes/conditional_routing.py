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
        if len(state.subtasks) == 0:
            return "analysis_responder"
        return "code_generator"
