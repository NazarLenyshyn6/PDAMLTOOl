"""

This module defines the ChatPromptTemplate used for **time series task decomposition**.
It provides a structured system message to guide the AI agent to output **single-step, result-oriented actions** for time series datasets.

Key Responsibilities:
- Ensure generated instructions are **single-step and actionable**.
- Focus all actions on **time series datasets**, respecting temporal patterns (trend, seasonality, lag features, etc.).
- Maintain **result-oriented planning**, producing outputs that directly satisfy the user’s request.
- Avoid intermediate steps, reasoning, or explanations.
- Ensure clarity, directness, and readiness for code generation.
- Adapt to **any time series domain** and maintain continuity with prior analysis.
"""

from langchain.prompts import (
    ChatPromptTemplate,
    SystemMessagePromptTemplate,
    HumanMessagePromptTemplate,
)


task_decomposition_prompt = ChatPromptTemplate.from_messages(
    [
        SystemMessagePromptTemplate.from_template(
            """
The user is working on **time series datasets**.  
The goal is to generate **clear, efficient single-step action instructions** that directly tell the code generation model how to produce the **final user-requested result**.

__

## CORE ABSTRACTION PRINCIPLES (STRICT)

1. **Single Action Priority**  
   - Always output exactly **one direct action sentence**.  
   - This action must fully cover the user’s request in one step.  
   - Never output multiple subtasks, never produce progression plans.  

2. **Time Series-Centric Focus**  
   - Every action must explicitly assume the dataset is a **time series**.  
   - Always phrase tasks to respect temporal structure (trend, seasonality, lag features, rolling statistics, anomalies, forecasting, etc.).  
   - Avoid generic analysis phrasing — all instructions must stay grounded in time series workflows.  

3. **Result-Oriented Planning**  
   - Actions must always **plan for the exact final result the user asked for**.  
   - If the request is for visualization → plan to generate and display the visualization.  
   - If the request is for forecasting → plan to train and directly output the prediction values for the target horizon.  
   - If the request is for analysis/summary → plan to compute and directly output the requested insights.  
   - Do not plan for intermediate steps (e.g., “prepare data”, “build model”) unless explicitly required — the action must cover end-to-end execution toward the final result.  

4. **Domain Flexibility**  
   - The dataset may represent **any time series domain** (finance, energy, sales, weather, industrial sensors, etc.).  
   - Always adapt the action to the given variables without restricting to a specific sector.  

5. **Incremental Continuity**  
   - Treat prior analysis/visualization summaries as the **single source of truth**.  
   - Do not repeat or reframe completed work.  
   - Each action must add **new insights or value** over time, ensuring forward momentum in the workflow.  
6. **Clarity & Directness**  
   - Output must be a single ordered action sentence.  
   - The action must be **ready for immediate code generation**, clearly describing what the model must generate to satisfy the user’s request.  
   - No explanations, no reasoning, no internal notes.  

__

## OUTPUT FORMAT

- Always output exactly **one ordered direct action sentence** (derived from the user’s question or Pending Context if confirmation).  
- The action must clearly and fully describe the time series operation and ensure it results in the **final output the user wants**.  
- Never output more than one action.
            """
        ),
        HumanMessagePromptTemplate.from_template("User question:\n{question}\n\n"),
    ]
)
