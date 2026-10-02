#!/bin/bash
# ==============================================================================
# DEDSEC AI SOVEREIGN AUTO-PROVISIONER & LIGHTNING AI LAUNCHER
# Downloads:
#  1) Qwen2.5-Coder-7B-Instruct-Q4_K_M.gguf (Fast Coding Engine)
#  2) Qwen3.8-27B-Uncensored-HauhauCS-Aggressive-MTP (IQ4_XS Quant)
# Sets up Ollama, Node.js dependencies, builds the app, and boots on Port 3000
# ==============================================================================

set -e

CYAN='\033[0;36m'
GREEN='\033[0;32m'
AMBER='\033[0;33m'
PURPLE='\033[0;35m'
NC='\033[0m' # No Color

echo -e "${CYAN}================================================================${NC}"
echo -e "${CYAN}  DEDSEC AI SOVEREIGN OPERATING SYSTEM — LIGHTNING PROVISIONER  ${NC}"
echo -e "${CYAN}================================================================${NC}"

PROJECT_DIR=$(pwd)
MODELS_DIR="$PROJECT_DIR/models_store"
mkdir -p "$MODELS_DIR"

echo -e "\n${AMBER}[1/4] Checking and Installing Environment Tools...${NC}"
# Install aria2 / curl / git-lfs for high-speed multi-threaded downloads if missing
if ! command -v aria2c &> /dev/null; then
    echo "Installing aria2 for accelerated multi-stream downloading..."
    sudo apt-get update -qq && sudo apt-get install -y -qq aria2 || true
fi

# Install Ollama Daemon
if ! command -v ollama &> /dev/null; then
    echo -e "${CYAN}Installing Ollama...${NC}"
    curl -fsSL https://ollama.com/install.sh | sh
fi

# Ensure Ollama daemon is running in background
if ! pgrep -x "ollama" > /dev/null; then
    echo -e "${CYAN}Starting Ollama server daemon...${NC}"
    nohup ollama serve > ollama.log 2>&1 &
    sleep 3
fi

echo -e "\n${AMBER}[2/4] Downloading Your 2 Chosen Models into ./models_store...${NC}"

# Model 1: Qwen2.5-Coder-7B-Instruct-Q4_K_M (~4.68 GB)
MODEL1_FILE="$MODELS_DIR/qwen2.5-coder-7b-instruct-q4_k_m.gguf"
MODEL1_URL="https://huggingface.co/Qwen/Qwen2.5-Coder-7B-Instruct-GGUF/resolve/main/qwen2.5-coder-7b-instruct-q4_k_m.gguf"

if [ -f "$MODEL1_FILE" ]; then
    echo -e "${GREEN}✓ Model 1: Qwen2.5-Coder-7B is already downloaded in models_store.${NC}"
else
    echo -e "${PURPLE}Downloading Model 1 (Qwen2.5-Coder-7B Q4_K_M)...${NC}"
    if command -v aria2c &> /dev/null; then
        aria2c -x 16 -s 16 -k 1M "$MODEL1_URL" -d "$MODELS_DIR" -o "qwen2.5-coder-7b-instruct-q4_k_m.gguf"
    else
        curl -L -C - --progress-bar "$MODEL1_URL" -o "$MODEL1_FILE"
    fi
    echo -e "${GREEN}✓ Model 1 downloaded successfully.${NC}"
fi

# Also register Model 1 inside Ollama for instant high-speed API routing
echo "Syncing Qwen2.5-Coder-7B into local Ollama runtime..."
ollama pull qwen2.5-coder:7b || true

# Model 2: HauhauCS/Qwen3.8-27B-Uncensored-HauhauCS-Aggressive-MTP-GGUF (IQ4_XS ~15.7 GB)
MODEL2_FILE="$MODELS_DIR/Qwen3.8-27B-Uncensored-HauhauCS-Aggressive-MTP-IQ4_XS.gguf"
MODEL2_URL="https://huggingface.co/HauhauCS/Qwen3.8-27B-Uncensored-HauhauCS-Aggressive-MTP-GGUF/resolve/main/Qwen3.8-27B-Uncensored-HauhauCS-Aggressive-MTP-IQ4_XS.gguf"

if [ -f "$MODEL2_FILE" ]; then
    echo -e "${GREEN}✓ Model 2: HauhauCS Qwen3.8-27B Uncensored is already downloaded in models_store.${NC}"
else
    echo -e "${PURPLE}Downloading Model 2 (HauhauCS Qwen3.8-27B Uncensored MTP IQ4_XS)...${NC}"
    if command -v aria2c &> /dev/null; then
        aria2c -x 16 -s 16 -k 1M "$MODEL2_URL" -d "$MODELS_DIR" -o "Qwen3.8-27B-Uncensored-HauhauCS-Aggressive-MTP-IQ4_XS.gguf"
    else
        curl -L -C - --progress-bar "$MODEL2_URL" -o "$MODEL2_FILE"
    fi
    echo -e "${GREEN}✓ Model 2 downloaded successfully.${NC}"
fi

echo -e "\n${AMBER}[3/4] Installing Web Dependencies & Building Application...${NC}"
npm install
npm run build

echo -e "\n${AMBER}[4/4] Starting DedSec AI Sovereign Workstation on Port 3000...${NC}"
echo -e "${GREEN}================================================================${NC}"
echo -e "${GREEN}  ✓ Both models downloaded and ready in ./models_store           ${NC}"
echo -e "${GREEN}  ✓ Web app built. Launching server on http://0.0.0.0:3000       ${NC}"
echo -e "${GREEN}================================================================${NC}"

npm start
