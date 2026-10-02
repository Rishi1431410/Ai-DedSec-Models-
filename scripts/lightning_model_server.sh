#!/bin/bash
# ==============================================================================
# DEDSEC AI — LIGHTNING AI 24/7 DEDICATED MODEL INFERENCE ENGINE
# Keeps Ollama alive, runs Cloudflare Tunnel, and prevents studio idle shutdown
# ==============================================================================

CYAN='\033[0;36m'
GREEN='\033[0;32m'
AMBER='\033[0;33m'
PURPLE='\033[0;35m'
NC='\033[0m'

echo -e "${CYAN}================================================================${NC}"
echo -e "${CYAN}   DEDSEC AI — 24/7 LIGHTNING AI INFERENCE & CLOUDFLARE BRIDGE  ${NC}"
echo -e "${CYAN}================================================================${NC}"

# 1. Install & Run Ollama
if ! command -v ollama &> /dev/null; then
    echo -e "${AMBER}Installing Ollama...${NC}"
    curl -fsSL https://ollama.com/install.sh | sh
fi

# Configure Ollama to listen globally on all interfaces (0.0.0.0)
export OLLAMA_HOST="0.0.0.0:11434"
export OLLAMA_ORIGINS="*"

if ! pgrep -x "ollama" > /dev/null; then
    echo -e "${GREEN}Starting Ollama server on 0.0.0.0:11434...${NC}"
    nohup ollama serve > ollama.log 2>&1 &
    sleep 3
else
    echo -e "${GREEN}Ollama is already running.${NC}"
fi

# 2. Check Installed Models
echo -e "\n${AMBER}Checking Available Models in Ollama:${NC}"
ollama list

# 3. Setup Cloudflare Tunnel for secure remote access
echo -e "\n${AMBER}Checking Cloudflare Tunnel client...${NC}"
if ! command -v cloudflared &> /dev/null; then
    echo "Installing cloudflared binary..."
    curl -L --output cloudflared.deb https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb
    sudo dpkg -i cloudflared.deb || true
    rm -f cloudflared.deb
fi

# 4. Start Cloudflare Tunnel pointing to Ollama 11434
echo -e "\n${CYAN}Starting Cloudflare Tunnel to expose Ollama on Port 11434...${NC}"
nohup cloudflared tunnel --url http://127.0.0.1:11434 > cloudflared.log 2>&1 &
sleep 4

TUNNEL_URL=$(grep -o 'https://[-a-zA-Z0-9.]*\.trycloudflare\.com' cloudflared.log | head -n 1)

echo -e "${GREEN}================================================================${NC}"
echo -e "${GREEN}  ✓ OLLAMA ENGINE RUNNING 24/7                                  ${NC}"
if [ -n "$TUNNEL_URL" ]; then
    echo -e "${PURPLE}  TUNNEL URL: ${TUNNEL_URL}${NC}"
    echo -e "${CYAN}  --> Copy this URL into Vercel Settings -> Environment Variables:${NC}"
    echo -e "${CYAN}      OLLAMA_BASE_URL = ${TUNNEL_URL}${NC}"
else
    echo -e "${AMBER}  Checking tunnel in cloudflared.log (type 'cat cloudflared.log')...${NC}"
fi
echo -e "${GREEN}================================================================${NC}"

# 5. Heartbeat loop to keep Lightning AI awake 24/7
echo -e "\n${GREEN}Starting 24/7 Keep-Alive Heartbeat (pings local model engine every 3 minutes)...${NC}"
while true; do
    curl -s http://127.0.0.1:11434/api/tags > /dev/null || true
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] Heartbeat active - Lightning AI kept awake."
    sleep 180
done
