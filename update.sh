#!/usr/bin/env bash
# ===================================================
#   Updating Cheat Clip PRO from GitHub (Linux / macOS)
# ===================================================
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

REPO_URL="https://github.com/Bayunity-Brkhstd/clip-new.git"
BRANCH="main"

echo "==================================================="
echo "  Updating Cheat Clip PRO from GitHub ($BRANCH)"
echo "==================================================="

# Setup virtual environment path
if [ -d "$SCRIPT_DIR/venv/bin" ]; then
    export PATH="$SCRIPT_DIR/venv/bin:$PATH"
    PY_BIN="$SCRIPT_DIR/venv/bin/python"
elif [ -d "$SCRIPT_DIR/.venv/bin" ]; then
    export PATH="$SCRIPT_DIR/.venv/bin:$PATH"
    PY_BIN="$SCRIPT_DIR/.venv/bin/python"
else
    PY_BIN="python3"
fi

# 1. Pull latest code from public GitHub repo
echo ""
echo "[1/3] Checking updates from GitHub..."
if ! command -v git &> /dev/null; then
    echo "[ERROR] Git tidak ditemukan di PATH!"
    exit 1
fi

if [ ! -d "$SCRIPT_DIR/.git" ]; then
    echo "[WARNING] Folder ini belum terhubung ke Git (kemungkinan hasil download ZIP)."
    echo "Untuk auto-update dengan update.sh, clone repo dengan perintah:"
    echo "  git clone $REPO_URL"
    exit 1
fi

git fetch origin "$BRANCH"
git pull --ff-only origin "$BRANCH"

# 2. Update Node dependencies
echo ""
echo "[2/3] Checking Node modules..."
if command -v npm &> /dev/null; then
    npm install
else
    echo "[!] npm tidak ditemukan, lewati npm install."
fi

# 3. Update Python dependencies
echo ""
echo "[3/3] Checking Python dependencies..."
"$PY_BIN" -m pip install -r "$SCRIPT_DIR/backend/requirements.txt"

echo ""
echo "==================================================="
echo "  Update selesai! Jalankan ./start.sh untuk memulai."
echo "==================================================="
