# ⚡ DEDSEC AI WORKSPACE
> *"One interface. Every model. Local-first intelligence."*

DEDSEC AI WORKSPACE is a production-quality, local-first AI workstation providing a ChatGPT-class interface designed for software engineers, security researchers, and systems architects.

---

## 🚀 Key Features

- **Multi-Provider & Local-First**: Connect native **Ollama**, **llama.cpp**, **vLLM**, **OpenAI-compatible APIs**, **Groq**, **Anthropic**, **OpenRouter**, or an optional **LiteLLM Gateway**.
- **Contextual Security Policy Engine**: Authorizes deep technical exploration (ASLR, buffer overflow root causes, ROP gadgets, YARA/Sigma rules, CTF challenges) while safeguarding against real-world destructive attacks and credential theft.
- **Sandboxed Tool Execution**: Integrated execution terminal running Python, JavaScript, and shell scripts with configurable resource bounds and timeouts.
- **Hardware Telemetry**: Live CPU load, system RAM usage, NVIDIA GPU utilization, and VRAM monitoring.
- **Command Palette (`Ctrl+K` / `Cmd+K`)**: Rapid keyboard-driven navigation across workspaces, models, and system actions.
- **Real-Time Token & Budget Accounting**: Live token usage progress bar, context limit warnings, and financial hard-stop safety limits.
- **Encrypted Credential Vault**: Server-side AES-256-GCM encryption for all provider API keys with masked presentation.

---

## 🛠️ Quick Start

### 1. Prerequisites
- **Node.js**: v20+ (Node v24 supported)
- **Local Model Engine (Optional)**: [Ollama](https://ollama.com/) running on `http://127.0.0.1:11434`

### 2. Installation
```bash
git clone <repository-url>
cd models
npm install
```

### 3. Environment Configuration
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

### 4. Run the Application
```bash
# Development Mode
npm run dev

# Production Build & Start
npm run build
npm run start
```
Access the workstation in your browser at `http://localhost:3000`.

---

## 🧪 Testing

Run the automated unit & integration test suite:
```bash
npm test
```
Verifies:
- AES-256-GCM encryption and decryption roundtrip
- Secret masking algorithms
- Security Policy Engine rules (Allowed CTF/Defensive vs Blocked attacks)
- Accurate token estimation and context window utilization
- Zero-cost calculation for local models

---

## 🐳 Docker Deployment

Run with Docker Compose:
```bash
# Standard local workstation
docker compose up -d

# Local workstation + Ollama GPU acceleration
docker compose --profile local up -d

# Enterprise Gateway + PostgreSQL + Redis + LiteLLM
docker compose --profile gateway up -d
```

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl + K` / `Cmd + K` | Open Command Palette |
| `Ctrl + N` / `Cmd + N` | Create New Session |
| `Enter` | Send prompt |
| `Shift + Enter` | Newline in input |
| `/` (in prompt) | Open Slash Command Palette |

---

## 🛡️ Security Research Disclaimer
DEDSEC AI WORKSPACE is intended strictly for authorized educational research, defensive security engineering, CTF competitions, and system auditing. All activities should adhere to applicable local laws and organizational authorization policies.
