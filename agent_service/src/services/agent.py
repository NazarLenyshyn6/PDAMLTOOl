"""
This module defines the AgentService class, which acts as a bridge between
a machine learning agent and external consumers (e.g., frontend/UI).

Responsibilities:
- Load and preprocess production dataset for summarization.
- Provide a list of predefined ML/AI dependencies required for dynamic code execution.
- Maintain a dictionary of code variables accessible to the agent.
- Enable asynchronous streaming of agent responses, handling both text and image outputs.

This service is designed for production use cases where interactive,
streamed model responses are required."""

import json
from typing import Any, List, Dict


import pandas as pd
from pydantic import BaseModel


from agent.graph import agent
from utils import dataset_summarization

# Path to the production dataset
PRODUCTION_DATA = "/Users/nleny/Desktop/MLToolForProductionAgent/data/production_.csv"

# Predefined list of dependencies that the agent may use when executing dynamic code
dependencies = [
    "numpy",
    "pandas",
    "scipy",
    "sklearn",
    "statsmodels.api",
    "joblib",
    "torch",
    "torchvision",
    "lightgbm",
    "xgboost",
    "optuna",
    "sentence_transformers",
    "gensim==4.3.2",
    "matplotlib.pyplot",
    "seaborn",
    "nltk",
    "spacy",
    "tqdm",
    "networkx",
]

# Load the production dataset into a DataFrame
df = pd.read_csv(PRODUCTION_DATA)

# Summarize the dataset for agent context
dataset_summary = dataset_summarization(df)

# Provide accessible variables for agent execution
code_variables = {"df": df}


class AgentService(BaseModel):
    """
    Service class for managing interactions with the ML agent.

    Attributes:
        agent (Any): The ML agent responsible for handling requests.
        dataset_summary (str): A textual summary of the production dataset.
        dependencies (List): A list of dependencies available for dynamic code execution.
        code_variables (Dict): A dictionary of variables (e.g., dataset) available for use.
    """

    agent: Any
    dataset_summary: str
    dependencies: List
    code_variables: Dict

    async def stream(self, question: str):
        """
        Asynchronously stream responses from the ML agent.

        Args:
            question (str): The user query or instruction.

        Yields:
            str: JSON-formatted server-sent events (SSE).
                 Each event is either:
                 - {"type": "image", "data": <base64-encoded image>}
                 - {"type": "text", "data": <streamed text chunk>}

        Notes:
            - The method handles both final image outputs and incremental text streaming.
            - Streaming ensures real-time interactivity for frontend/UI integration.
        """

        async for chunk in self.agent.astream_events(
            {
                "question": question,
                "dataset_summary": self.dataset_summary,
                "dependencies": self.dependencies,
                "code_variables": self.code_variables,
            },
            config={"recursion_limit": 100},
        ):
            # Handle image outputs when the chain ends and output exists
            if (
                chunk["metadata"].get("image", False)
                and chunk["event"] == "on_chain_end"
                and chunk["data"].get("output", False)
            ):
                data = chunk["data"]["output"].content
                yield f"data: {json.dumps({'type': 'image', 'data': data})}\n\n"

            # Handle text streaming from the chat model
            if chunk["event"] == "on_chat_model_stream":
                stream = chunk["metadata"].get("stream", True)
                if stream:
                    data = chunk["data"]["chunk"].content
                    yield f"data: {json.dumps({'type': 'text', 'data': data})}\n\n"


# Global preconfigured instance of the agent service
agent_service = AgentService(
    agent=agent,
    dataset_summary=dataset_summary,
    dependencies=dependencies,
    code_variables=code_variables,
)
