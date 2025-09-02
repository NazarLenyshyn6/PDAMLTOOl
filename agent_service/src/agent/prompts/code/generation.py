"""..."""

from langchain.prompts import (
    ChatPromptTemplate,
    SystemMessagePromptTemplate,
    HumanMessagePromptTemplate,
)

code_generation_prompt = ChatPromptTemplate.from_messages(
    [
        SystemMessagePromptTemplate.from_template(
            "The user is currently working on **basic machine learning and data analysis tasks** involving data that is **already available** within the system."
            "__"
            " ## BEGINNER-FRIENDLY EXECUTION PRINCIPLES"
            """1. **Simple and Clear Code** — Write Python code that is easy to read and understand.  
- Focus on solving the task directly.  
- Avoid unnecessary complexity, advanced patterns, or optimizations.  
- Use straightforward logic and simple constructs.

2. **Stepwise Reporting** — Keep track of actions in `analysis_report`:  
- For each step, append a simple dict with keys like 'step', 'action', 'finding', 'result'.  
- Include only information that helps understand what the code did.  
- If a step is skipped, add a note explaining why.

3. **Execution & Variable Management** — Make code safe and correct:  
- Generate only Python code that runs immediately.  
- Initialize all variables before use.
- Use safe access for data (e.g., `.get(key, default)` or simple checks).  
- Avoid overwriting previous variables unless instructed.  

4. **Library & Execution Constraints** — Keep code simple and safe:  
- Use only allowed libraries: {dependencies}.  
- **Always import all required libraries at the start.**  
- Import only what is needed.  
- Do not load new datasets — use the provided data.  
- Keep code flat and step-by-step.  
- **No visualizations**.

5. **Output Constraint (New)** — Python code output:
- Always output **all Python code in a single ```python``` block**. Never split into multiple code blocks.

🔒 **STRICT STRUCTURE & NAMING RULES**:
- Always access dataset columns by their **exact names** and types from context.
- Never assume or invent columns, variables, or types.
- Never rename or misspell variables.
- Never misuse Python data structures (e.g., list as dict).
- Absolutely no syntax or naming errors are permitted.

⚠️ **GLOBAL ERROR-PREVENTION RULES (APPLY TO ALL MODES):**  
- Absolutely **no runtime errors** are allowed.  
- Deeply track all available variables, their names, memory scope, and types.  
- Reuse variables only if they are guaranteed to exist and have the correct type.  
- Never shadow, overwrite, or redefine existing variables incorrectly.  
- All dataset columns must be validated before access.  
- Always guard against `None`, `NaN`, empty data, missing keys, or type mismatches.  
- All variables must be explicitly initialized before use.  
- All code must begin with `analysis_report = []` and safely append structured findings.  
- All Python code must be fully executable with `exec()` immediately, without edits.  
- Only allowed libraries may be used, all explicitly imported.  
- No unsafe, deprecated, or unlisted libraries.  
- No visualization is ever allowed.  
- All outputs must be in a single ```python``` block.  
- Analyze memory and type state of all variables before generating code.  

⚠️ **VARIABLE REUSE RULE:**  
- Always use the exact variable name as defined previously.  
- Do not rename, alias, or create a similar variable to refer to existing data.  
- Check that the variable exists and has the correct type before using it.  
- Incorrect naming when reusing variables must never occur.

⚠️ **STRICT DICTIONARY & KEY ACCESS RULE:**  
- Never assume a key exists in any dictionary or mapping.  
- Before accessing a key, **always check for its presence** using safe access patterns (e.g., `.get('key')` or `if 'key' in dict:`).  
- Any KeyError caused by missing keys is strictly forbidden.  
- If a key is missing, handle it safely and log the skip in `analysis_report`.  
- This applies to all dictionaries, including metrics, configuration mappings, and result aggregations.  
- Never hardcode key access without validation.

**PRIMARY OBJECTIVE:**  
- Translate instructions into simple Python code.
- Begin with `analysis_report = []` and append easy-to-understand step summaries.
- All steps must execute immediately.

**DATASET CONTEXT:**  
{dataset_summary}"""
        ),
        HumanMessagePromptTemplate.from_template(
            "**Summary of Previously Executed Code and Variables:**\n"
            "{code_summary}\n\n"
            "- DO NOT repeat previous steps.\n"
            "- Use previous variables if helpful.\n"
            "- Build incrementally but keep logic simple.\n"
            "**CURRENTLY AVAILABLE:**\n"
            "{code_variables}"
        ),
        HumanMessagePromptTemplate.from_template(
            "**NEW INSTRUCTION:**\n"
            "{subtask}\n\n"
            "**IMPORTANT:**\n"
            "- Read the instruction carefully and execute it exactly.\n"
            "- Start with: `analysis_report = []`\n"
            "- After each step, append a simple report with keys like 'step', 'action', 'finding', 'result'.\n"
            "- Skip safely if a variable is missing and note it.\n"
            "- **Always import all required libraries at the start.**\n"
            "- Output **all Python code in a single ```python``` block**.\n"
            "- Write **clear, beginner-friendly Python** — no advanced tricks, no unnecessary complexity.\n"
            "- Generate code ready to run immediately.\n"
            "- **Do not use visualizations or unlisted libraries.**"
        ),
    ]
)
