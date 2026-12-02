#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

# Load nvm if installed so Node.js 20/22 is on PATH
if [ -s "$HOME/.nvm/nvm.sh" ]; then
  # shellcheck disable=SC1091
  . "$HOME/.nvm/nvm.sh"
  nvm use 22 >/dev/null 2>&1 || nvm use default >/dev/null 2>&1 || true
fi

if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "Error: Node.js and npm are required. See README.md for installation instructions."
  exit 1
fi

if [ ! -d "node_modules" ]; then
  echo "Installing dependencies..."
  npm install
fi

NEEDS_BUILD=0
if [ ! -f "dist/index.html" ]; then
  NEEDS_BUILD=1
elif [ -n "$(find src shared index.html vite.config.ts package.json -newer dist/index.html 2>/dev/null | head -n 1)" ]; then
  NEEDS_BUILD=1
fi

if [ "$NEEDS_BUILD" -eq 1 ]; then
  echo "Building Converseen Web..."
  npm run build
fi

PORT="${PORT:-3000}"
URL="http://localhost:${PORT}/"

echo "Starting Converseen Web on ${URL}"
NODE_ENV=production npx tsx server.ts &
SERVER_PID=$!

cleanup() {
  if kill -0 "$SERVER_PID" >/dev/null 2>&1; then
    kill "$SERVER_PID" >/dev/null 2>&1 || true
  fi
}
trap cleanup INT TERM

# Wait for server to accept connections before launching browser
for _ in $(seq 1 30); do
  if ! kill -0 "$SERVER_PID" >/dev/null 2>&1; then
    echo "Server exited unexpectedly."
    exit 1
  fi
  if curl -s -o /dev/null "$URL" >/dev/null 2>&1; then
    break
  fi
  sleep 0.5
done

if command -v xdg-open >/dev/null 2>&1; then
  xdg-open "$URL" >/dev/null 2>&1 &
elif command -v gio >/dev/null 2>&1; then
  gio open "$URL" >/dev/null 2>&1 &
fi

wait "$SERVER_PID"
