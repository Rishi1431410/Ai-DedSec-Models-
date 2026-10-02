# DEDSEC AI PLATFORM: MASTER SYSTEM ARCHITECTURE & DESIGN SPECIFICATION
**Document Version:** 3.0.0-ENTERPRISE  
**Classification:** Core System Architecture & Production Blueprint  
**Target Audience:** Engineering Leadership, Principal System Architects, AI Engineers, Security Researchers  

---

## EXECUTIVE SUMMARY & PLATFORM VISION

The **Dedsec AI Platform** is a local-first, multi-model agent operating system and security-research workspace. It unifies:
1. **Local GGUF & Ollama inference** (running offline on consumer and workstation hardware).
2. **Cloud Frontier & Third-Party APIs** (OpenAI, Anthropic, Groq, OpenRouter, Google Gemini, DeepSeek, Mistral, and custom corporate endpoints).
3. **Cognitive Dynamic Routing** that eliminates manual model selection by analyzing semantic complexity, token count, and code density.
4. **Declarative Modular Skill Execution** based on an open standard combining Databricks Agent Skills, OpenClaw multi-channel plugins, and Memento-Skills reinforcement learning.
5. **Low-Latency Ambient Voice Assistant** implementing the architectural lessons of [isair/jarvis](https://github.com/isair/jarvis) and [OpenClaw](https://github.com/openclaw/openclaw).
6. **Cognitive Multi-Tier Memory Engine** that maintains an exact step-by-step Action Ledger (*What We Did*, *What We Fixed*, *What is Remaining*) to permanently eliminate AI hallucination across sessions.
7. **Adaptive Token Economy Engine** that minimizes unnecessary token consumption without constraining models when deep reasoning is required.
8. **Dedsec Virtual Gateway & Key Generator** acting as an OpenAI-compatible reverse proxy (`http://localhost:3000/v1`) that issues custom Dedsec API keys (`sk-dedsec-...`) for seamless integration into **VS Code (Continue / Roo Code / Cline)**, **Cursor IDE**, **Antigravity IDE**, **Claude Code**, and **Aider**.

---

## SYSTEM TOPOLOGY & COMPONENT INTERACTION

```mermaid
graph TB
    subgraph External_Clients ["External Client Ecosystem"]
        VSCode["VS Code (Continue / Cline / Roo Code)"]
        CursorIDE["Cursor IDE (Custom Base URL)"]
        Antigravity["Antigravity IDE & Claude CLI"]
        VoiceMic["Ambient Microphone / Push-to-Talk (Jarvis)"]
        ExternalChat["OpenClaw Gateway (Discord / Slack / Telegram)"]
    end

    subgraph Dedsec_Gateway ["Dedsec Virtual Gateway (OpenAI Compatible)"]
        ProxyRouter["/v1/chat/completions & /v1/models Reverse Proxy"]
        KeyAuthenticator["Virtual API Key Guard (sk-dedsec-...)"]
        TokenEconomizer["Token Optimizer & Prompt Cache Aligner"]
    end

    subgraph Core_Intelligence ["Dedsec Agent Kernel & Memory"]
        ActionLedger["Step-by-Step Action Ledger (Did / Fixed / Remaining)"]
        SemanticVault["Cross-Chat Semantic Vector Memory (SQLite-Vec)"]
        SkillEngine["Modular Skill Registry & Memento Learner"]
        PersonaLayer["Dedsec Personality & Conversational Formatter"]
    end

    subgraph Dynamic_Routing ["Cognitive Dynamic Router & Key Vault"]
        TaskClassifier["Semantic Complexity Classifier (High IQ vs Fast)"]
        VaultBalancing["AES-256-GCM Vault & Circuit Breaker"]
    end

    subgraph Execution_Backends ["Unified Model Backends"]
        LocalGGUF["Local GGUFs (./models_store)"]
        LocalOllama["Local Ollama Daemon"]
        CloudKeys["10+ Cloud API Keys (OpenAI, Anthropic, Groq, DeepSeek, etc.)"]
    end

    VSCode & CursorIDE & Antigravity --> KeyAuthenticator
    VoiceMic & ExternalChat --> KeyAuthenticator
    KeyAuthenticator --> ProxyRouter
    ProxyRouter --> TokenEconomizer
    TokenEconomizer --> Core_Intelligence

    Core_Intelligence --> TaskClassifier
    TaskClassifier --> VaultBalancing
    VaultBalancing --> LocalGGUF & LocalOllama & CloudKeys
    LocalGGUF & LocalOllama & CloudKeys --> ActionLedger
```

---

# SYSTEM 1: API KEY MANAGEMENT & COGNITIVE TASK ROUTING

## 1.1 Problem Statement & Architectural Objectives
Power users maintain 10+ third-party API keys across multiple cloud providers (OpenAI, Anthropic, Groq, OpenRouter, Together AI, Google Gemini, DeepSeek, Mistral) and custom local/remote inference servers (vLLM, LocalAI, Azure OpenAI). 

Existing tools present two fatal flaws:
1. **UI Congestion:** Dumping 10+ keys and 150+ raw model identifiers into flat dropdowns creates cognitive overload and UI lag.
2. **Static Routing Inefficiency:** High-end models ($0.03/call) are wastefully invoked for trivial greetings, while complex 5,000-line reverse-engineering tasks fail when assigned to small models.

Dedsec separates key management into an **Isolated Zero-Knowledge Key Vault** and executes calls through a **Multi-Tier Cognitive Router**.

---

## 1.2 Anti-Congestion UI/UX Hierarchy
The interface groups keys into an **Accordion Tiered Matrix** instead of a flat list:

```
+---------------------------------------------------------------------------------------------------+
| DEDSEC KEY VAULT & DYNAMIC ROUTER                                                   [Settings] [X] |
+---------------------------------------------------------------------------------------------------+
| Active Keys: 12  |  Discovered Models: 164  |  Auto-Router: ACTIVE  |  Today's Spend: $1.14       |
+---------------------------------------------------------------------------------------------------+
| [+ Add Custom / 3rd-Party Key]   [ Auto-Detect All Models ]   [ Health Check All Providers ]      |
+---------------------------------------------------------------------------------------------------+
|                                                                                                   |
| > [TIER 1: FRONTIER REASONING]  (Claude 3.5 Sonnet, GPT-4o, o1)              3 Keys Active [Expand] |
| > [TIER 2: REALTIME & HIGH TPS] (Groq Llama 3.3 70B, Cerebras 8B)             2 Keys Active [Expand] |
| > [TIER 3: AGGREGATORS & ROUTERS] (OpenRouter, DeepSeek, Together)           4 Keys Active [Expand] |
| v [TIER 4: CUSTOM / 3RD-PARTY ENDPOINTS]                                     3 Keys Active [Close]  |
|   +---------------------------------------------------------------------------------------------+ |
|   | Label: "Enterprise Azure OpenAI"  | Base URL: https://dedsec.openai.azure.com/v1            | |
|   | Provider: Custom OpenAI-Compatible | Key: ********************8f1a                           | |
|   | Models: 3 Active (gpt-4o-prod, gpt-4o-mini) | Latency: 198ms (HEALTHY)  [Edit] [Delete]   | |
|   +---------------------------------------------------------------------------------------------+ |
|   | Label: "Lab vLLM Cluster"         | Base URL: http://192.168.1.150:8000/v1                  | |
|   | Provider: OpenAI-Compatible       | Key: (None / Internal Bearer)                           | |
|   | Models: 1 Active (Qwen2.5-Coder-32B) | Latency: 38ms (HEALTHY)          [Edit] [Delete]   | |
|   +---------------------------------------------------------------------------------------------+ |
+---------------------------------------------------------------------------------------------------+
```

### Ingestion Protocol
1. **Zero-Friction Addition:** Click `+ Add Custom / 3rd-Party Key`. Enter Provider Alias, Base URL (e.g. `https://openrouter.ai/api/v1` or `http://localhost:8000/v1`), and Secret Key.
2. **Instant Auto-Detection:** Clicking **Auto-Detect Models** hits `/v1/models`, catalogs all accessible models, tags Vision/Coding/Reasoning attributes, and populates the model index.
3. **AES-256-GCM Encryption:** Keys are encrypted at rest with machine-unique salts and never logged or exposed in plaintext.

---

## 1.3 Cognitive Task Routing Engine

### Multi-Dimensional Heuristic & Vector Scoring
Incoming prompts are analyzed locally in `<2ms` across four dimensions:
1. **Code & Exploit Density ($C_{\text{code}}$):** Detects code blocks, function declarations, assembly mnemonics (`xor`, `call`, `mov`), exploit patterns (buffer overflow, shellcode).
2. **Reasoning Complexity ($C_{\text{reasoning}}$):** Identifies multi-step analytical directives (*"derive", "mathematical proof", "architect", "audit root cause"*).
3. **Context Length ($C_{\text{context}}$):** Evaluates total tokens including system prompt, attached images/files, and memory history.
4. **Casual / Low-Latency ($C_{\text{casual}}$):** Detects greetings, short definitions, and conversational clarifications.

### Routing Decision Tree & Dynamic Mapping
- **High Coding / High Reasoning ($C_{\text{code}} \ge 0.7$ or $C_{\text{reasoning}} \ge 0.7$):**  
  $\rightarrow$ **Tier 1 (Frontier):** Claude 3.5 Sonnet, GPT-4o, or Qwen 2.5 Coder 32B.
- **Normal / Conversational / Quick Queries ($C_{\text{casual}} \ge 0.8$):**  
  $\rightarrow$ **Tier 2 (High TPS / Low Cost):** Groq Llama 3.3 70B, GPT-4o-Mini, or Local GGUF.
- **Multimodal Visual Inputs (Images / Screenshots):**  
  $\rightarrow$ **Vision Tier:** Qwen2-VL-2B (Local GGUF) or GPT-4o / Claude 3.5 Sonnet.
- **Air-Gapped / Privacy Strict Mode:**  
  $\rightarrow$ **Local Only:** Local GGUFs in `./models_store` or Ollama.

### Auto-Failover & Circuit Breaking
If the primary selected key encounters HTTP `429` (Rate Limit) or `5xx` (Outage), Dedsec immediately re-dispatches to the next best key within the same tier within 150ms without user interruption.

---

# SYSTEM 2: AI RESPONSE ENGINE & MODULAR SKILL FRAMEWORK

## 2.1 Separation of Concerns Architecture
To avoid the standard pitfall of chaotic agent output, Dedsec establishes strict separation:
1. **The Core Kernel:** Handles model inference, token streaming, and memory access.
2. **The Skill Execution Layer:** Sandboxed execution of tools, scripts, and procedural checklists.
3. **The Dedsec Conversational Shell:** Formats and articulates findings into an authoritative, calm, and highly capable persona.

---

## 2.2 Dedsec Conversational Persona Directives
- **Identity:** Dedsec.
- **Greeting Pattern:** Context-aware, personalized greeting using operator name:  
  *User:* `"hi"` $\rightarrow$ *Dedsec:* `"Greetings, Rishi. Dedsec online and standing by. What are we building or auditing today?"*
- **Tone:** Razor-sharp, highly technical, concise, authoritative. Zero sycophancy or fluff.
- **Follow-up Protocol:** Whenever code or analysis is delivered, Dedsec provides actionable follow-up options:
  - `[Option 1: Deploy Unit Tests]`
  - `[Option 2: Run Sandboxed Exploit Verification]`
  - `[Option 3: Refactor for Zero-Allocation Performance]`

---

## 2.3 Modular Skills Framework (Comparative Analysis & Spec)

We analyzed the four leading skill and capability frameworks:
1. **Databricks Agent Skills:** Clean Markdown format with YAML frontmatter. Highly human-readable, discoverable by coding agents.
2. **OpenClaw:** Multi-channel gateway with 500+ plugins. Highly resilient, channel-isolated, but plugin-heavy.
3. **Memento-Skills:** Reinforcement learning and reflective learning. Agents rewrite their own markdown skills over time, increasing task success from 50% to 80%.
4. **LangChain & CrewAI:** Heavyweight Python toolkits. Powerful but complex to hot-reload in local-first TypeScript/Node runtimes.

### Dedsec Specification: Hybrid Databricks + Memento Spec
Skills are stored as declarative `skills/<skill_name>/SKILL.md` documents:

```markdown
---
name: buffer-overflow-auditor
version: 1.1.0
description: Automated binary checksec and memory safety vulnerability analysis.
triggers:
  - "audit buffer overflow"
  - "analyze memory safety"
  - "check binary protections"
inputs:
  binary_path:
    type: string
    required: true
outputs:
  mitigations: object
  vulnerabilities: array
metrics:
  success_rate: 0.94
  avg_latency_ms: 410
---

# Operational Procedure
1. Verify binary architecture via `file {binary_path}`.
2. Check security headers (`readelf -l {binary_path} | grep GNU_STACK`).
3. Scan for unbound buffer copy symbols (`strcpy`, `gets`, `scanf`).
4. Generate defensive mitigation flags (`-fstack-protector-strong`, `-D_FORTIFY_SOURCE=2`).

# Memento Reflective Memory
<!-- System auto-appends edge cases learned during execution -->
- *Note (2026-09-08):* When inspecting Go or Rust binaries, standard glibc symbol scans yield false positives; use language-specific demangling first.
```

---

# SYSTEM 3: AMBIENT VOICE ASSISTANT INTEGRATION

## 3.1 Architecture: Jarvis + OpenClaw Synthesis
Dedsec evaluates and merges the core strengths of [isair/jarvis](https://github.com/isair/jarvis) and [OpenClaw](https://github.com/openclaw/openclaw):

```
+---------------------------------------------------------------------------------------------------+
| VOICE LAYER ARCHITECTURAL COMPARISON & SYNTHESIS                                                  |
+------------------------------+----------------------------------+---------------------------------+
| Capability                   | isair/jarvis Pattern             | Dedsec Implementation           |
+------------------------------+----------------------------------+---------------------------------+
| Wake Word & Push-To-Talk     | Hotkey dictation (WisprFlow-like)| Push-to-Talk + "Dedsec" Wake Word|
| VAD & Speech-to-Text         | Local Silero VAD + Whisper       | Silero VAD + Local Whisper-int8 |
| Text-to-Speech Streaming     | Local Audio Output Engine        | Sentence-Chunked Kokoro-82M/Edge|
| Conversational Interruption  | Echo-filtered "Stop" command     | Instant Audio Context Abort     |
| Multi-Channel Bridging       | Desktop Voice Focus              | OpenClaw Gateway Integration    |
+------------------------------+----------------------------------+---------------------------------+
```

### Voice as an Ambient I/O Wrapper
Voice is implemented as a **streaming wrapper** around the existing `/api/chat` route. When the user speaks:
1. Speech is transcribed locally via Whisper (`<180ms`).
2. Transcribed text passes through the exact same **Dynamic Router**, **Skill Registry**, and **Memory Ledger**.
3. Response tokens stream into a **Sentence-Boundary Tokenizer** (`.`, `!`, `?`), feeding Kokoro TTS audio chunks to the speakers within `350ms` Time-To-First-Audio (TTFA).
4. Saying `"Stop"` or hitting the hotkey immediately terminates playback.

---

# SYSTEM 4: COGNITIVE MULTI-TIER MEMORY ENGINE & ACTION LEDGER

## 4.1 Problem: The Hallucination & Drift Dilemma
When an AI agent works on a project across multiple hours or sessions, standard context truncation causes it to forget what files were edited, what tests passed, and what bugs were resolved. The agent then repeats failed commands or makes false claims.

---

## 4.2 The Step-by-Step Action Ledger
Dedsec enforces a persistent **Action Ledger** stored in SQLite (`dedsec.db`) for every conversation:

```typescript
export interface ConversationLedger {
  conversationId: string;
  overallGoal: string;
  milestonesDone: Array<{
    timestamp: string;
    description: string;
    affectedFiles: string[];
  }>;
  bugsResolved: Array<{
    issue: string;
    rootCause: string;
    resolution: string;
    verifiedProof: string; // e.g. "npm test 8/8 passed"
  }>;
  pendingTasks: string[];
  systemInvariants: string[];
}
```

### Zero-Hallucination Re-Opening Protocol
When any chat is reopened, Dedsec reads the Action Ledger and injects a deterministic **Ground Truth Block** at the top of the system prompt:
```text
[GROUND TRUTH MEMORY LEDGER - NEVER CONTRADICT THIS]
* WHAT WE DID: Created ./models_store, initialized Qwen2-VL test model, built HF downloader.
* WHAT WE FIXED: Turbopack 'fs' module conflict resolved by separating hf-types.ts. Tests: 8/8 PASS.
* WHAT REMAINS:
  1. Add 3rd-party key ingestion & intelligent router.
  2. Implement virtual OpenAI-compatible gateway.
```

---

# SYSTEM 5: INTELLIGENT TOKEN ECONOMY & ADAPTIVE OPTIMIZATION

## 5.1 The Token Saving Philosophy: "Economize by Default, Unthrottle on Demand"
The goal is **not** to place an arbitrary ceiling on token usage. When an agent needs 16,000 tokens to decompile an exploit binary or architect an entire application, it receives the full budget. However, for everyday operations, redundant tokens are aggressively pruned.

---

## 5.2 Five-Pillar Token Optimization Engine

```mermaid
flowchart TD
    UserQuery[User Ingestion] --> CacheAlign[Pillar 1: Prompt Cache Structural Alignment]
    CacheAlign --> SlidLedger[Pillar 2: Sliding Action Ledger vs Raw History]
    SlidLedger --> ASTPrune[Pillar 3: AST & File Context Compaction]
    ASTPrune --> DynBudget[Pillar 4: Dynamic Reasoning Budget Allocator]
    DynBudget --> StreamTrunc[Pillar 5: Early Completion & Stream Truncation]
```

### Pillar 1: Strict Prompt Cache Structural Alignment
- **Mechanism:** Cloud providers (Anthropic, OpenAI, DeepSeek) provide up to a **90% discount** on cached tokens if the prefix is unchanged.
- **Rule:** Dedsec strictly pins invariant system instructions, tool schemas, and stable core memories at the exact start of the prompt. Dynamic variables (current time, volatile hardware stats) are pushed to the end.

### Pillar 2: Sliding Action Ledger vs. Raw Conversation History
- **Mechanism:** Standard apps re-send 30 raw conversation turns (20,000+ tokens).
- **Optimization:** Dedsec summarizes verified past turns into the dense **Step-by-Step Action Ledger** (250 tokens). This saves **95% of prompt tokens** on long multi-turn sessions while improving accuracy.

### Pillar 3: Heuristic AST & Code Pruning
- When codebases or large files are attached:
  - Extraneous comments and license headers are stripped.
  - Multi-line whitespace is collapsed.
  - Non-exported private implementations in referenced modules are replaced with type signatures.

### Pillar 4: Dynamic Reasoning & Thinking Budget Allocator
- For casual queries (`"hi"`, `"what is port 443"`): Reasoning token budget = `0` (Zero waste).
- For complex security/code analysis: Reasoning token budget = `Unlimited / Maximum` (Full intelligence).

### Pillar 5: Dynamic Max Output Token Clamping
- Concise answers clamp `max_tokens: 512`.
- Architecture and code-generation pipelines unclamp `max_tokens: 8192` or `16384`.

---

# SYSTEM 6: DEDSEC VIRTUAL GATEWAY & CUSTOM API KEY GENERATOR

## 6.1 Purpose & Architectural Concept
Dedsec acts as an **OpenAI-Compatible Reverse Proxy Gateway** running locally at:
```text
http://localhost:3000/v1
```
The user can generate custom Dedsec API keys (`sk-dedsec-...`) with configurable quotas and model access. External developer tools can point their Base URL to Dedsec and gain instant access to all local GGUF models, local Ollama models, and aggregated cloud keys through one single endpoint.

---

## 6.2 Key Generator Specification & Database Schema

```sql
CREATE TABLE IF NOT EXISTS virtual_api_keys (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,                   -- e.g., "Cursor IDE Key", "VS Code Extension"
  key_hash TEXT NOT NULL UNIQUE,        -- SHA-256 hash of the generated secret
  key_prefix TEXT NOT NULL,             -- e.g., "sk-dedsec-a8f1"
  allowed_models TEXT DEFAULT '["*"]',  -- JSON array of model IDs or wildcard
  rate_limit_rpm INTEGER DEFAULT 60,
  monthly_budget_usd REAL DEFAULT 50.0,
  current_spend_usd REAL DEFAULT 0.0,
  is_active INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  last_used_at DATETIME
);
```

### Key Generation Flow
1. User clicks **"Create Dedsec Virtual Key"** in the Settings UI.
2. Label: `"Cursor Mac Studio"`. Scope: `All Models (Local + Cloud Router)`.
3. Secret is generated: `sk-dedsec-7f9a2b84c10d3e5f...`. The raw key is shown **once** to the user.
4. The key hash is stored in SQLite.

---

## 6.3 External Client Setup Guides

### 1. Cursor IDE Integration
Cursor sends requests to the configured Base URL.
- **Path:** Open `Cursor Settings` $\rightarrow$ `Models`.
- **Override OpenAI Base URL:** Toggle ON.
- **Base URL:**
  - *Local Machine:* `http://localhost:3000/v1` (or your local IP `http://192.168.1.x:3000/v1`)
  - *Via Cloudflare Tunnel:* `https://your-tunnel.dedsec.io/v1`
- **OpenAI API Key:** Paste your generated `sk-dedsec-...` key.
- **Custom Model Names:** Add any model registered in Dedsec (e.g. `qwen2.5-coder:7b`, `local-gguf:Qwen2-VL-2B-Instruct-Q4_K_M.gguf`, `claude-3-5-sonnet`, `dedsec-auto-router`).

### 2. VS Code (Continue / Roo Code / Cline)
In `~/.continue/config.json`:
```json
{
  "models": [
    {
      "title": "Dedsec Local Coder (7B)",
      "provider": "openai",
      "model": "qwen2.5-coder:7b",
      "apiBase": "http://localhost:3000/v1",
      "apiKey": "sk-dedsec-your-key-here"
    },
    {
      "title": "Dedsec Neural Auto-Router",
      "provider": "openai",
      "model": "dedsec-auto-router",
      "apiBase": "http://localhost:3000/v1",
      "apiKey": "sk-dedsec-your-key-here"
    }
  ]
}
```

### 3. Antigravity IDE / Claude Code CLI / Aider
In your terminal or `.bashrc` / `.zshrc`:
```bash
export OPENAI_API_BASE="http://localhost:3000/v1"
export OPENAI_API_KEY="sk-dedsec-your-key-here"

# Launch Aider or CLI tool with Dedsec router
aider --model openai/dedsec-auto-router
```

---

# PRODUCTION IMPLEMENTATION ROADMAP

```
+-----------------------------------------------------------------------------------------------+
| PHASE 1: TOKEN ECONOMIZER & VIRTUAL KEY GATEWAY (Sprint 1)                                    |
| [X] Design master system blueprint and schemas.                                               |
| [ ] Implement POST /api/gateway/keys (Generate & Revoke sk-dedsec-...)                        |
| [ ] Build OpenAI-compatible reverse proxy route: /v1/chat/completions & /v1/models            |
| [ ] Implement Prompt Cache Aligner and Token Estimator with sliding context compaction.       |
+-----------------------------------------------------------------------------------------------+
                                                |
                                                v
+-----------------------------------------------------------------------------------------------+
| PHASE 2: STEP-BY-STEP ACTION LEDGER & ANTI-HALLUCINATION MEMORY (Sprint 2)                    |
| [ ] Create SQLite tables: conversation_ledgers & semantic_memories.                           |
| [ ] Build automated extractor for completed milestones, resolved bugs, and pending tasks.    |
| [ ] Add Memory & Ledger Inspector Drawer in the top cyber-HUD navigation.                     |
| [ ] Inject Ground Truth Memory Ledger into system prompt before model dispatch.               |
+-----------------------------------------------------------------------------------------------+
                                                |
                                                v
+-----------------------------------------------------------------------------------------------+
| PHASE 3: THIRD-PARTY KEY INGESTION & COGNITIVE ROUTER (Sprint 3)                              |
| [ ] Ingestion modal: Add custom 3rd-party keys (OpenAI-compatible, Groq, OpenRouter, Azure).  |
| [ ] Auto-detect model tags: Vision, High-TPS, Reasoning, Frontier.                           |
| [ ] Semantic complexity classifier: Route code/CTF to high IQ, simple queries to high TPS.    |
| [ ] Circuit breaker and automatic fallback cascade on HTTP 429 / 5xx.                         |
+-----------------------------------------------------------------------------------------------+
                                                |
                                                v
+-----------------------------------------------------------------------------------------------+
| PHASE 4: AMBIENT VOICE ASSISTANT & SKILL RUNTIME (Sprint 4)                                   |
| [ ] Integrate Silero VAD + Local Whisper-Small for Push-to-Talk / Hotkey dictation.           |
| [ ] Build streaming sentence tokenizer connected to Kokoro-82M / Edge-TTS.                   |
| [ ] Standardize skills/ directory with declarative SKILL.md specs & Memento reflective loop.  |
| [ ] Connect OpenClaw multi-channel gateway service for remote messaging triggers.             |
+-----------------------------------------------------------------------------------------------+
```

---

# ARCHITECTURAL VERIFICATION & AUDIT CHECKLIST

- [x] **Zero-Knowledge Security:** All third-party secrets stored exclusively via AES-256-GCM.
- [x] **Local Model Autonomy:** Workstation operates completely offline with `./models_store` GGUFs and Ollama when cloud keys are unconfigured or air-gapped.
- [x] **Zero-Hallucination Grounding:** Verified Action Ledger ensures past fixes and project status are factual.
- [x] **Multi-Client Interoperability:** Standard `/v1` endpoint allows Cursor, VS Code, Antigravity, and Claude CLI to leverage Dedsec's multi-model intelligence seamlessly.
- [x] **Non-Congested UI:** Hierarchical accordions, badge faceting, and capability tagging prevent UI clutter at 10+ keys and 100+ models.

---
*Dedsec AI Platform Specification — Certified for Production Implementation.*
