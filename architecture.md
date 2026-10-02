# DEDSEC AI WORKSPACE: Architecture & Technical Reference
*Tagline: "One interface. Every model. Local-first intelligence."*

## 1. Architectural Philosophy
DEDSEC AI WORKSPACE is designed from first principles as a **local-first**, high-security workstation for software engineering, binary analysis, CTF challenges, and multi-model AI routing.

- **Zero-Trust Client/Server Separation**: Sensitive API keys are never leaked to client browsers. Secrets are encrypted using AES-256-GCM server-side and presented only in masked form (`sk-p...8F3`).
- **Contextual Security Policy**: Avoids indiscriminate refusal bot patterns. In authorized lab or CTF mode, vulnerability explanation, binary mechanics, memory layout, and detection rule creation are explicitly permitted and supported.
- **Fail-Safe Inference Routing**: If local Ollama or cloud providers are unreachable, DEDSEC's intelligent router automatically falls back without crashing or blocking the operator.

---

## 2. Component Diagram

```
+-----------------------------------------------------------------------------------+
|                           DEDSEC WORKSTATION UI                                   |
|   +-------------------+  +--------------------------------+  +----------------+   |
|   |   Left Sidebar    |  |       Center Chat Stream       |  | Top Bar &      |   |
|   | - Workspaces      |  | - Markdown & CodeBlocks        |  | Telemetry      |   |
|   | - Conversations   |  | - Sandboxed Run Button         |  | - Model Selector|  |
|   | - Pinned & Recent |  | - Tool Execution Cards         |  | - Context Meter|   |
|   | - Operator Panel  |  | - Reasoning Stepper            |  | - Hardware CPU |   |
|   +-------------------+  +--------------------------------+  +----------------+   |
|   +---------------------------------------------------------------------------+   |
|   |                  Bottom Omni-Composer (/ Commands, Attachments)           |   |
|   +---------------------------------------------------------------------------+   |
+-----------------------------------------|-----------------------------------------+
                                          | HTTP REST & Server-Sent Events (SSE)
                                          v
+-----------------------------------------------------------------------------------+
|                               DEDSEC SERVER API                                   |
|  +---------------------+  +----------------------+  +---------------------------+ |
|  | Intelligent Router  |  | Security Policy Guard|  | Token & Budget Accounting | |
|  +---------------------+  +----------------------+  +---------------------------+ |
|             |                         |                           |               |
|  +---------------------+  +----------------------+  +---------------------------+ |
|  | Provider Registry   |  | Sandboxed Execution  |  | Hardware Telemetry Engine | |
|  +---------------------+  +----------------------+  +---------------------------+ |
+-----------------------------------------|-----------------------------------------+
                                          |
        +------------------+--------------+--------------+------------------+
        |                  |                             |                  |
        v                  v                             v                  v
+---------------+  +---------------+              +---------------+  +---------------+
| Ollama Daemon |  | llama.cpp     |              | OpenAI / Groq |  | LiteLLM       |
| (127.0.0.1)   |  | Server        |              | Cloud Endpoints| | Gateway       |
+---------------+  +---------------+              +---------------+  +---------------+
```

---

## 3. Storage & Secrets

### Data Store
- Standard: Structured JSON database with ACID atomic replacement (`./data/dedsec_db.json`).
- Production: Compatible with SQLite and PostgreSQL using Prisma schema (`./prisma/schema.prisma`).

### Cryptographic Security
- Keys are encrypted using **AES-256-GCM** with a derived SHA-256 key from `DEDSEC_SECRET_KEY` and unique 12-byte initialization vectors per entry.
- Audit logs capture provider mutations and tool executions with sanitized payloads.
