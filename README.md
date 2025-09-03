# Agent Service - ML Tool for Production Agent

A sophisticated AI-powered machine learning agent service built with FastAPI and LangGraph. This service provides an intelligent agent capable of performing time series analysis, code generation, execution, debugging, and visualization tasks through a streaming API.

## Table of Contents

- [Architecture Overview](#architecture-overview)
- [Core Components](#core-components)
- [Agent Graph Workflow](#agent-graph-workflow)
- [Node Types](#node-types)
- [Configuration](#configuration)
- [API Endpoints](#api-endpoints)
- [Dependencies](#dependencies)
- [Installation](#installation)
- [Usage](#usage)
- [Project Structure](#project-structure)

## Architecture Overview

The agent service implements a graph-based AI agent using LangGraph that processes user queries through multiple specialized nodes. The system is designed around a state-machine architecture where each node performs specific operations on the agent state.

### Key Architectural Principles

- **Graph-Based Execution**: Uses LangGraph to orchestrate execution flow between specialized nodes
- **State Management**: Centralized state (AgentState) that persists data across node executions
- **Streaming Responses**: Real-time streaming of both text and image responses via Server-Sent Events
- **Error Handling**: Automatic debugging and fallback handling for code execution failures
- **Modular Design**: Each node is independent and focused on a specific responsibility

## Core Components

### 1. Agent Graph (`src/agent/graph.py`)

The `AgentGraph` class manages the execution graph with the following nodes:
- Task Decomposition
- Code Generation  
- Code Execution
- Code Debugging
- Analysis Response
- Visualization Display
- Fallback Handling

### 2. Agent State (`src/agent/state.py`)

The `AgentState` model tracks:
- User question and dataset context
- Generated code and execution results
- Error messages and debugging attempts
- Analysis responses and visualizations
- Available variables and dependencies

### 3. FastAPI Service (`main.py`)

HTTP server with CORS configuration serving the agent API endpoints.

## Agent Graph Workflow

```
START → TaskDecomposer → CodeGenerator → CodeExecutor
                                            ↓
        FallbackHandler ← (error) ← ConditionalRouting → (success) → VisualizationDisplay
               ↓                                                           ↓
              END                        CodeDebugger ← (retry)    AnalysisResponder
                                              ↓                           ↓
                                      CodeExecutor                      END
```

### Conditional Routing Logic

After code execution, the system routes based on:
1. **Error occurred**: 
   - If debugging attempts < max attempts → CodeDebugger
   - Otherwise → FallbackHandler
2. **No error**:
   - If visualization exists → VisualizationDisplay
   - Otherwise → AnalysisResponder

## Node Types

### Base Node (`src/agent/nodes/base.py`)

Abstract base class that combines:
- ChatPromptTemplate (input formatting)
- Runnable model (execution engine) 
- Optional structured output validation

### Specialized Nodes

#### 1. TaskDecompositionNode (`src/agent/nodes/task_decomposition.py`)
- **Purpose**: Converts user questions into single actionable tasks
- **Model**: Medium temperature model (0.2)
- **Output**: Updates `state.task`

#### 2. CodeGenerationNode (`src/agent/nodes/code/generation.py`)
- **Purpose**: Generates executable Python code for time series analysis
- **Model**: Code generation model (temp=0.0, streaming enabled)
- **Input**: Task, dataset summary, dependencies, code variables
- **Output**: Updates `state.code`

#### 3. CodeExecutionNode (`src/agent/nodes/code/execution.py`)
- **Purpose**: Executes generated Python code safely
- **Features**:
  - Dynamic dependency import
  - Variable serialization filtering
  - Error capture and state management
  - Analysis report and visualization extraction
- **Output**: Updates `state.code_variables`, `state.analysis_response`, `state.visualization`

#### 4. CodeDebuggingNode (`src/agent/nodes/code/debugging.py`) 
- **Purpose**: Fixes failed code execution
- **Model**: Code debugging model (temp=0.25, streaming enabled)
- **Input**: Current code, error message, execution context
- **Output**: Updates `state.code`, increments debugging attempt counter

#### 5. AnalysisResponseNode (`src/agent/nodes/analysis_response.py`)
- **Purpose**: Formats raw analysis into human-readable reports
- **Model**: High temperature model (0.3)
- **Features**: Structured parsing of analysis reports with formatting

#### 6. VisualizationDisplayNode (`src/agent/nodes/visualization_display.py`)
- **Purpose**: Renders visualizations via streaming interface
- **Features**: Wraps visualization content in AIMessage for frontend rendering

#### 7. FallbackHandlingNode (`src/agent/nodes/fallback_handling.py`)
- **Purpose**: Handles scenarios where direct responses cannot be generated
- **Model**: High temperature model (0.3)
- **Features**: Graceful error recovery with user guidance

## Configuration

### Settings Architecture (`src/core/config.py`)

- **BaseConfig**: Base configuration with `.env` file loading
- **AnthropicModelConfig**: Anthropic API credentials
- **Settings**: Aggregated application configuration

### Model Configuration (`src/agent/models/anthropic_.py`)

Pre-configured Anthropic models:
- **Low temp model** (0.0): Deterministic operations, routing, summarization
- **Medium temp model** (0.2): Balanced reasoning
- **High temp model** (0.3): Creative/explorative tasks
- **Code generation model**: Streaming enabled, 50K max tokens
- **Code debugging model**: Higher temperature for creative debugging
- **Code summarization model**: Large context for summarization

## API Endpoints

### POST `/agent/stream`

Streams AI agent responses in real-time using Server-Sent Events.

**Request Body** (`AgentRequest`):
```json
{
  "question": "string"
}
```

**Response**: Stream of JSON events:
- Text events: `{"type": "text", "data": "<text_chunk>"}`
- Image events: `{"type": "image", "data": "<base64_image>"}`

## Dependencies

### Core Framework Dependencies
- **FastAPI**: Web framework and API server
- **LangChain/LangGraph**: AI agent orchestration
- **LangChain-Anthropic**: Claude model integration
- **Pydantic**: Data validation and settings management
- **Uvicorn**: ASGI server

### ML/Data Science Stack
- **NumPy**: Numerical computing
- **Pandas**: Data manipulation and analysis
- **Scikit-learn**: Machine learning
- **Statsmodels**: Statistical modeling
- **LightGBM/XGBoost**: Gradient boosting
- **PyTorch**: Deep learning
- **Optuna**: Hyperparameter optimization

### Visualization & NLP
- **Matplotlib/Seaborn/Plotly**: Data visualization
- **NLTK/spaCy**: Natural language processing
- **Sentence-Transformers**: Text embeddings
- **NetworkX**: Graph analysis

### Infrastructure
- **Redis**: Caching (listed as dependency)
- **PostgreSQL**: Database support (psycopg2)
- **SQLAlchemy**: ORM

## Installation

1. **Clone and navigate to agent_service directory**
```bash
cd agent_service
```

2. **Create virtual environment**
```bash
python -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate
```

3. **Install dependencies**
```bash
pip install -e .
# OR if using uv
uv pip install -e .
```

4. **Set up environment variables**
```bash
cp .env.example .env
# Edit .env with your Anthropic API key
```

5. **Ensure data file exists**
- Place your production dataset at `/Users/nleny/Desktop/MLToolForProductionAgent/data/production_.csv`
- Or update the `PRODUCTION_DATA` path in `src/services/agent.py`

## Usage

### Starting the Server

```bash
python main.py
```

The server will start on `http://localhost:8001` with auto-reload enabled.

### Example API Call

```bash
curl -X POST "http://localhost:8001/agent/stream" \
     -H "Content-Type: application/json" \
     -d '{"question": "Analyze the trend in my time series data"}'
```

### Agent Service Configuration

The service loads a production dataset and provides:
- **Dataset Summary**: Automatic summarization of data structure
- **Dependencies**: Pre-configured list of available ML libraries
- **Code Variables**: Initial variables (e.g., DataFrame) available to the agent
- **Streaming Support**: Real-time response streaming for frontend integration

## Project Structure

```
agent_service/
├── main.py                     # FastAPI application entry point
├── pyproject.toml             # Project dependencies and metadata
├── .env                       # Environment variables (API keys)
├── .env.example              # Template for environment variables
├── src/
│   ├── agent/                 # Core agent implementation
│   │   ├── graph.py          # Agent graph orchestration
│   │   ├── state.py          # Agent state model
│   │   ├── models/           # Model configurations
│   │   │   └── anthropic_.py # Anthropic model factory
│   │   ├── nodes/            # Graph node implementations
│   │   │   ├── base.py       # Base node abstract class
│   │   │   ├── task_decomposition.py
│   │   │   ├── analysis_response.py
│   │   │   ├── conditional_routing.py
│   │   │   ├── fallback_handling.py
│   │   │   ├── visualization_display.py
│   │   │   └── code/         # Code-related nodes
│   │   │       ├── generation.py
│   │   │       ├── execution.py
│   │   │       └── debugging.py
│   │   └── prompts/          # Prompt templates
│   │       ├── task_decomposition.py
│   │       ├── analysis_response.py
│   │       ├── fallback_handling.py
│   │       └── code/
│   │           ├── generation.py
│   │           └── debugging.py
│   ├── api/
│   │   └── agent.py          # FastAPI route handlers
│   ├── core/
│   │   └── config.py         # Configuration management
│   ├── schemas/
│   │   └── agent.py          # Pydantic request/response models
│   ├── services/
│   │   └── agent.py          # Agent service business logic
│   └── utils.py              # Utility functions
└── README.md                 # This documentation
```

---

## Advanced Features

### Prompt Engineering

The system uses specialized prompts for different tasks:
- **Task Decomposition**: Converts questions into single actionable tasks
- **Code Generation**: Produces beginner-friendly, error-free Python code
- **Code Debugging**: FAANG-level debugging with technical rigor
- **Analysis Response**: Conversational, structured report generation
- **Fallback Handling**: Graceful error recovery with user guidance

### Error Handling & Recovery

- **Automatic Debugging**: Up to 5 retry attempts with intelligent error fixing
- **Safe Code Execution**: Variable serialization filtering and error isolation
- **Graceful Fallbacks**: Natural language fallback when automatic recovery fails
- **Context Preservation**: Maintains execution state across debugging attempts

### Streaming Architecture

- **Real-time Responses**: Server-Sent Events for immediate feedback
- **Dual Content Types**: Supports both text streaming and base64-encoded images
- **Frontend Integration**: Designed for interactive web applications
- **Event Metadata**: Rich metadata for different response types

This service provides a production-ready foundation for building interactive AI-powered data analysis applications with sophisticated error handling and streaming capabilities.