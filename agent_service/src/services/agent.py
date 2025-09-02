"""..."""

import json
from typing import Any, List, Dict


import pandas as pd
from pydantic import BaseModel


from agent.graph import agent
from utils import dataset_summarization

PRODUCTION_DATA = "/Users/nleny/Desktop/MLToolForProductionAgent/data/production_.csv"

# Predefined data
dependencies = [
    "numpy",  # import numpy as np
    "pandas",  # import pandas as pd
    "scipy",  # import scipy
    "sklearn",  # from sklearn import ...
    "statsmodels.api",  # import statsmodels.api as sm
    "joblib",  # import joblib
    "torch",  # import torch
    "torchvision",
    "lightgbm",
    "xgboost",
    "optuna",
    "sentence_transformers",
    "gensim==4.3.2",
    "matplotlib.pyplot",  # import matplotlib.pyplot as plt
    "seaborn",  # import seaborn as sns
    "plotly.express",  # import plotly.express as px
    "nltk",  # import nltk
    "spacy",  # import spacy
    "tqdm",  # from tqdm import tqdm
    "networkx",  # import networkx as nx]
]
df = pd.read_csv(PRODUCTION_DATA)
dataset_summary = dataset_summarization(df)
code_variables = {"df": df}


class AgentService(BaseModel):
    """..."""

    agent: Any
    dataset_summary: str
    dependencies: List
    code_variables: Dict

    async def stream(self, question: str):
        """..."""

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


# Global preconfigured service instance
agent_service = AgentService(
    agent=agent,
    dataset_summary=dataset_summary,
    dependencies=dependencies,
    code_variables=code_variables,
)
