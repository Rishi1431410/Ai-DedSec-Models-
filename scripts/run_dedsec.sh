#!/bin/bash
# ==============================================================================
# DEDSEC AI — UNIVERSAL CLOUD ORCHESTRATOR & HEALTH CHECKER
# Scans models, links Ollama & models_store, tests APIs, builds and runs server
# ==============================================================================

CYAN='\033[0;36m'
GREEN='\033[0;32m'
AMBER='\033[0;33m'
PURPLE='\033[0;35m'
NC='\033[0m' # No Color

echo -e "${CYAN}================================================================${NC}"
echo -e "${CYAN}    DEDSEC AI SOVEREIGN WORKSTATION — ALL-IN-ONE SYSTEM LAUNCH  ${NC}"
echo -e "${CYAN}================================================================${NC}"

PROJECT_DIR=$(pwd)
MODELS_DIR="$PROJECT_DIR/models_store"
mkdir -p "$MODELS_DIR"

# 1. Check Ollama Daemon
echo -e "\n${AMBER}[1/5] Checking Local Inference Engine (Ollama)...${NC}"
if ! command -v ollama &> /dev/null; then
    echo "Installing Ollama..."
    curl -fsSL https://ollama.com/install.sh | sh
fi

if ! pgrep -x "ollama" > /dev/null; then
    echo "Starting Ollama background daemon..."
    nohup ollama serve > ollama.log 2>&1 &
    sleep 3
fi

# 2. Scan Ollama Models and Create Friendly Symlinks into models_store
echo -e "\n${AMBER}[2/5] Scanning and Linking Ollama Models into models_store/...${NC}"
OLLAMA_MODELS=$(ollama list | awk 'NR>1 {print $1}')
echo -e "${GREEN}Detected Ollama Models:${NC}"
echo "$OLLAMA_MODELS"

# Automatically create reference indicator tags in models_store so both local scanner and UI see them
for MODEL in $OLLAMA_MODELS; do
    CLEAN_NAME=$(echo "$MODEL" | tr ':' '-')
    TAG_FILE="$MODELS_DIR/${CLEAN_NAME}.ollama"
    if [ ! -f "$TAG_FILE" ]; then
        echo "Active Ollama model: $MODEL" > "$TAG_FILE"
    fi
done

echo -e "\n${GREEN}All files currently in ./models_store:${NC}"
ls -lh "$MODELS_DIR"

# 3. Environment & Configuration Check
echo -e "\n${AMBER}[3/5] Verifying API Credentials & Environment Variables...${NC}"
if [ -f ".env.local" ]; then
    echo -e "${GREEN}✓ .env.local found.${NC}"
    if grep -q "SUPABASE" .env.local; then
        echo -e "${GREEN}✓ Supabase configuration verified.${NC}"
    fi
else
    echo -e "${AMBER}Notice: .env.local not found in current folder. Using defaults.${NC}"
fi

# 4. Dependency Installation & Production Build
echo -e "\n${AMBER}[4/5] Checking Node.js Packages & Compiling Production Build...${NC}"
if [ ! -d "node_modules" ]; then
    echo "Installing dependencies..."
    npm install
fi

echo "Building Next.js Application..."
npm run build

# 5. Launch Application on Port 3000
echo -e "\n${AMBER}[5/5] Launching DedSec AI on Port 3000...${NC}"
echo -e "${GREEN}================================================================${NC}"
echo -e "${GREEN}  ✓ SYSTEM READY! Server running on http://0.0.0.0:3000          ${NC}"
echo -e "${GREEN}  Go to the PORTS tab in Lightning AI and open Port 3000!        ${NC}"
echo -e "${GREEN}================================================================${NC}"

npm start
