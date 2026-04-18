#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────
# Viled Hub — one-command starter
#
# Usage:
#   ./go.sh           → auto-detect: real mode if ANTHROPIC_API_KEY present, else demo
#   ./go.sh demo      → force demo mode (Vite dev on :3000, no AI calls)
#   ./go.sh real      → force real mode (Wrangler on :8788, requires ANTHROPIC_API_KEY)
#   ./go.sh stop      → stop all running servers
#   ./go.sh status    → show what's running and on which ports
#
# This script handles: port cleanup, dependency install, mode selection,
# key detection, and startup — so you don't have to remember commands.
# ─────────────────────────────────────────────────────────────

set -e

cd "$(dirname "$0")"

CMD="${1:-auto}"

# ─── colors
C_OK='\033[0;32m'
C_WARN='\033[1;33m'
C_ERR='\033[0;31m'
C_INFO='\033[0;36m'
C_GOLD='\033[1;33m'
C_DIM='\033[2m'
C_END='\033[0m'

banner() {
  echo ""
  echo -e "${C_GOLD}╔═══════════════════════════════════════════════════════════╗${C_END}"
  echo -e "${C_GOLD}║  Viled Hub — starter                                      ║${C_END}"
  echo -e "${C_GOLD}╚═══════════════════════════════════════════════════════════╝${C_END}"
}

# ─── stop everything
stop_all() {
  echo -e "${C_INFO}→ Stopping all Viled Hub processes…${C_END}"
  pkill -f "vite" 2>/dev/null || true
  pkill -f "wrangler" 2>/dev/null || true
  pkill -f "workerd" 2>/dev/null || true
  sleep 2
  for port in 3000 3001 8788; do
    pid=$(lsof -t -i :$port 2>/dev/null || true)
    if [ -n "$pid" ]; then
      echo -e "  ${C_DIM}killing process on :$port (pid $pid)${C_END}"
      kill -9 $pid 2>/dev/null || true
    fi
  done
  echo -e "${C_OK}✓ all stopped${C_END}"
}

# ─── show status
status() {
  echo -e "${C_INFO}→ Status:${C_END}"
  for port in 3000 8788; do
    pid=$(lsof -t -i :$port 2>/dev/null || true)
    if [ -n "$pid" ]; then
      cmd=$(ps -p $pid -o comm= 2>/dev/null || echo "?")
      echo -e "  port ${C_GOLD}:$port${C_END} → ${C_OK}busy${C_END} (${cmd}, pid $pid)"
    else
      echo -e "  port ${C_GOLD}:$port${C_END} → ${C_DIM}free${C_END}"
    fi
  done
  if [ -n "$ANTHROPIC_API_KEY" ]; then
    echo -e "  API key → ${C_OK}present${C_END} (length ${#ANTHROPIC_API_KEY})"
  else
    echo -e "  API key → ${C_WARN}missing${C_END}"
  fi
}

# ─── detect mode
detect_mode() {
  if [ -n "$ANTHROPIC_API_KEY" ]; then
    echo "real"
  else
    echo "demo"
  fi
}

# ─── ensure dependencies
ensure_deps() {
  if [ ! -d node_modules ] || [ ! -d node_modules/vite ]; then
    echo -e "${C_INFO}→ Installing dependencies (first time, ~30s)…${C_END}"
    npm install --no-audit --no-fund --prefer-offline
  fi
}

# ─── run demo mode
run_demo() {
  ensure_deps
  echo ""
  echo -e "${C_INFO}→ Starting DEMO mode (local AI simulation)${C_END}"
  echo -e "  ${C_DIM}• No API key used${C_END}"
  echo -e "  ${C_DIM}• Intake works with realistic mock AI${C_END}"
  echo -e "  ${C_DIM}• Port: 3000${C_END}"
  echo ""
  echo -e "${C_GOLD}Open in browser:${C_END} look at the PORTS tab below,"
  echo -e "find port ${C_GOLD}3000${C_END}, click the 🌐 globe icon."
  echo ""
  echo -e "${C_DIM}Press Ctrl+C to stop.${C_END}"
  echo ""
  exec npm run dev
}

# ─── run real mode
run_real() {
  if [ -z "$ANTHROPIC_API_KEY" ]; then
    echo -e "${C_ERR}✗ ANTHROPIC_API_KEY is not set in environment.${C_END}"
    echo ""
    echo -e "${C_INFO}To fix this:${C_END}"
    echo -e "  1. Go to ${C_GOLD}https://github.com/settings/codespaces${C_END}"
    echo -e "  2. Add a secret: Name=${C_GOLD}ANTHROPIC_API_KEY${C_END}, give access to repo v-media"
    echo -e "  3. Rebuild this Codespace: F1 → ${C_GOLD}Codespaces: Rebuild Container${C_END}"
    echo -e "  4. After rebuild, run ${C_GOLD}./go.sh${C_END} again"
    echo ""
    echo -e "${C_DIM}Meanwhile, falling back to demo mode…${C_END}"
    run_demo
    return
  fi

  ensure_deps
  echo -e "${C_INFO}→ Building production bundle…${C_END}"
  npm run build >/dev/null 2>&1 || { echo -e "${C_ERR}✗ build failed${C_END}"; npm run build; exit 1; }

  echo ""
  echo -e "${C_INFO}→ Starting REAL mode (Claude Sonnet 4.5 via Cloudflare Functions)${C_END}"
  echo -e "  ${C_OK}• API key present (length ${#ANTHROPIC_API_KEY})${C_END}"
  echo -e "  ${C_DIM}• Intake calls real Claude${C_END}"
  echo -e "  ${C_DIM}• Port: 8788${C_END}"
  echo ""
  echo -e "${C_GOLD}Open in browser:${C_END} PORTS tab → port ${C_GOLD}8788${C_END} → 🌐 icon."
  echo -e "Then in Intake screen, flip the toggle to ${C_GOLD}Real Claude${C_END}."
  echo ""
  echo -e "${C_DIM}Press Ctrl+C to stop.${C_END}"
  echo ""

  exec npx wrangler pages dev dist \
    --compatibility-date=2024-11-01 \
    --port 8788 \
    --ip 0.0.0.0 \
    --binding ANTHROPIC_API_KEY="$ANTHROPIC_API_KEY"
}

# ─── dispatch
banner

case "$CMD" in
  stop)
    stop_all
    ;;
  status)
    status
    ;;
  demo)
    stop_all
    run_demo
    ;;
  real)
    stop_all
    run_real
    ;;
  auto|"")
    mode=$(detect_mode)
    echo -e "${C_INFO}→ Auto-detected mode: ${C_GOLD}${mode}${C_END}"
    stop_all
    if [ "$mode" = "real" ]; then
      run_real
    else
      run_demo
    fi
    ;;
  *)
    echo -e "${C_ERR}Unknown command: $CMD${C_END}"
    echo "Usage: ./go.sh [auto|demo|real|stop|status]"
    exit 1
    ;;
esac
