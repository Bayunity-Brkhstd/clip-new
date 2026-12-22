import importlib
import importlib.metadata
import os
import platform
import shutil
import subprocess
import sys
import threading
import time
from pathlib import Path
from typing import Dict, List, Optional

from fastapi import APIRouter
from pydantic import BaseModel

from backend.config import logger

router = APIRouter(tags=["setup"])

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
BACKEND_REQ_FILE = PROJECT_ROOT / "backend" / "requirements.txt"

_INSTALL_LOCK = threading.Lock()
_INSTALL_STATE: Dict = {
    "running": False,
    "target": None,
    "status": "idle",  # idle | running | success | error
    "logs": [],
    "started_at": None,
    "finished_at": None,
    "error": None,
}


def _append_log(line: str):
    clean = str(line).rstrip("\r\n")
    if not clean:
        return
    with _INSTALL_LOCK:
        _INSTALL_STATE["logs"].append(clean)
        if len(_INSTALL_STATE["logs"]) > 200:
            _INSTALL_STATE["logs"] = _INSTALL_STATE["logs"][-200:]


def _pkg_version(import_name: str, dist_name: Optional[str] = None) -> Optional[str]:
    try:
        importlib.import_module(import_name)
    except Exception:
        return None
    try:
        return importlib.metadata.version(dist_name or import_name)
    except Exception:
        return "installed"


def _cmd_version(cmd: List[str], timeout: int = 5) -> Optional[str]:
    try:
        res = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            timeout=timeout,
            shell=False,
        )
        out = (res.stdout or res.stderr or "").strip()
        if res.returncode == 0 and out:
            return out.splitlines()[0][:80]
    except Exception:
        pass
    return None


def _build_status_payload() -> Dict:
    items: List[Dict] = []

    # 1. Python Runtime
    py_ver = f"{sys.version_info.major}.{sys.version_info.minor}.{sys.version_info.micro}"
    items.append({
        "id": "python",
        "name": "Python Runtime",
        "category": "Core Runtime",
        "description": "Mesin utama backend FastAPI & pemrosesan video.",
        "required": True,
        "status": "ready",
        "version": f"Python {py_ver}",
        "install_action": None,
    })

    # 2. Node.js + node_modules
    node_path = shutil.which("node")
    node_ver = _cmd_version([node_path, "-v"]) if node_path else None
    has_node_modules = (PROJECT_ROOT / "node_modules").exists()
    items.append({
        "id": "node_modules",
        "name": "Node.js & Frontend Modules",
        "category": "Core Runtime",
        "description": "Dependensi UI React + Vite (node_modules).",
        "required": True,
        "status": "ready" if (node_path and has_node_modules) else "missing",
        "version": f"{node_ver} ({'modules OK' if has_node_modules else 'node_modules missing'})" if node_ver else None,
        "install_action": "node_modules" if node_path else None,
    })

    # 3. FFmpeg (Video engine)
    ffmpeg_path = shutil.which("ffmpeg")
    ffmpeg_ver = _cmd_version([ffmpeg_path, "-version"]) if ffmpeg_path else None
    items.append({
        "id": "ffmpeg",
        "name": "FFmpeg Engine",
        "category": "Mesin Video & Download",
        "description": "Mesin potong, crop, filter, dan render video MP4 + subtitle ASS.",
        "required": True,
        "status": "ready" if ffmpeg_path else "missing",
        "version": ffmpeg_ver,
        "install_action": "ffmpeg",
    })

    # 4. yt-dlp
    ytdlp_ver = _pkg_version("yt_dlp", "yt-dlp")
    ytdlp_cli = shutil.which("yt-dlp")
    ytdlp_ok = bool(ytdlp_ver or ytdlp_cli)
    items.append({
        "id": "yt_dlp",
        "name": "yt-dlp Downloader",
        "category": "Mesin Video & Download",
        "description": "Mesin download video, audio, dan transkrip YouTube/Twitch.",
        "required": True,
        "status": "ready" if ytdlp_ok else "missing",
        "version": ytdlp_ver or (_cmd_version([ytdlp_cli, "--version"]) if ytdlp_cli else None),
        "install_action": "yt_dlp",
    })

    # 5. OpenCV + NumPy + Pillow (Vision & Face Tracking)
    cv2_ver = _pkg_version("cv2", "opencv-python")
    np_ver = _pkg_version("numpy", "numpy")
    pil_ver = _pkg_version("PIL", "Pillow")
    vision_ok = bool(cv2_ver and np_ver and pil_ver)
    items.append({
        "id": "opencv",
        "name": "OpenCV, NumPy & Pillow",
        "category": "Mesin Video & Download",
        "description": "Mesin deteksi wajah (face tracking) & overlay gambar/emoji.",
        "required": True,
        "status": "ready" if vision_ok else "missing",
        "version": f"cv2 {cv2_ver} · np {np_ver} · PIL {pil_ver}" if vision_ok else None,
        "install_action": "python_requirements",
    })

    # 6. Core Backend Python packages (FastAPI + Uvicorn + Pydantic + Google GenAI + httpx)
    fastapi_ver = _pkg_version("fastapi", "fastapi")
    genai_ver = _pkg_version("google.genai", "google-genai")
    httpx_ver = _pkg_version("httpx", "httpx")
    core_py_ok = bool(fastapi_ver and genai_ver and httpx_ver)
    items.append({
        "id": "python_requirements",
        "name": "Backend AI & API Packages",
        "category": "AI & Transkripsi",
        "description": "FastAPI, Google GenAI SDK, httpx, dan dependensi backend/requirements.txt.",
        "required": True,
        "status": "ready" if core_py_ok else "missing",
        "version": f"fastapi {fastapi_ver} · genai {genai_ver}" if core_py_ok else None,
        "install_action": "python_requirements",
    })

    # 7. Optional: Whisper / Faster-Whisper (Local transcription)
    fw_ver = _pkg_version("faster_whisper", "faster-whisper")
    wh_ver = _pkg_version("whisper", "openai-whisper")
    whisper_ok = bool(fw_ver or wh_ver)
    items.append({
        "id": "whisper",
        "name": "Whisper Local Transcriber",
        "category": "AI & Transkripsi",
        "description": "Opsional — transkripsi audio lokal dengan timing per kata.",
        "required": False,
        "status": "ready" if whisper_ok else "optional",
        "version": (f"faster-whisper {fw_ver}" if fw_ver else f"openai-whisper {wh_ver}") if whisper_ok else "Opsional (belum terpasang)",
        "install_action": "whisper",
    })

    total = len(items)
    ready_count = sum(1 for i in items if i["status"] == "ready")
    core_items = [i for i in items if i["required"]]
    core_ready_count = sum(1 for i in core_items if i["status"] == "ready")
    missing_core = [i for i in core_items if i["status"] != "ready"]

    return {
        "os": platform.system(),
        "total": total,
        "ready_count": ready_count,
        "core_total": len(core_items),
        "core_ready_count": core_ready_count,
        "core_ready": len(missing_core) == 0,
        "all_ready": ready_count == total,
        "items": items,
        "install_state": {
            "running": _INSTALL_STATE["running"],
            "target": _INSTALL_STATE["target"],
            "status": _INSTALL_STATE["status"],
        },
    }


def _run_install_job(target: str):
    py = sys.executable
    is_win = platform.system() == "Windows"

    commands: List[List[str]] = []
    if target == "python_requirements":
        if BACKEND_REQ_FILE.exists():
            commands.append([py, "-m", "pip", "install", "-r", str(BACKEND_REQ_FILE)])
        else:
            commands.append([py, "-m", "pip", "install", "fastapi", "uvicorn", "pydantic", "httpx", "google-genai", "opencv-python", "numpy", "Pillow", "yt-dlp"])
    elif target == "yt_dlp":
        commands.append([py, "-m", "pip", "install", "-U", "yt-dlp"])
    elif target == "whisper":
        commands.append([py, "-m", "pip", "install", "-U", "faster-whisper"])
    elif target == "ffmpeg":
        if is_win and shutil.which("winget"):
            commands.append([
                "winget", "install", "--id", "Gyan.FFmpeg", "-e",
                "--accept-source-agreements", "--accept-package-agreements",
            ])
        elif shutil.which("brew"):
            commands.append(["brew", "install", "ffmpeg"])
        else:
            _append_log("[ERROR] winget/brew tidak ditemukan. Install FFmpeg manual dari https://ffmpeg.org/download.html")
            with _INSTALL_LOCK:
                _INSTALL_STATE["running"] = False
                _INSTALL_STATE["status"] = "error"
                _INSTALL_STATE["error"] = "winget/brew not available"
                _INSTALL_STATE["finished_at"] = time.time()
            return
    elif target == "node_modules":
        npm_cmd = shutil.which("npm.cmd" if is_win else "npm") or "npm"
        commands.append([npm_cmd, "install"])
    elif target == "all_core":
        if shutil.which("node") and not (PROJECT_ROOT / "node_modules").exists():
            npm_cmd = shutil.which("npm.cmd" if is_win else "npm") or "npm"
            commands.append([npm_cmd, "install"])
        if BACKEND_REQ_FILE.exists():
            commands.append([py, "-m", "pip", "install", "-r", str(BACKEND_REQ_FILE)])
        if not shutil.which("ffmpeg") and is_win and shutil.which("winget"):
            commands.append([
                "winget", "install", "--id", "Gyan.FFmpeg", "-e",
                "--accept-source-agreements", "--accept-package-agreements",
            ])
    else:
        _append_log(f"[ERROR] Target install tidak dikenal: {target}")
        with _INSTALL_LOCK:
            _INSTALL_STATE["running"] = False
            _INSTALL_STATE["status"] = "error"
            _INSTALL_STATE["error"] = f"Unknown target: {target}"
            _INSTALL_STATE["finished_at"] = time.time()
        return

    try:
        for cmd in commands:
            _append_log(f"$ {' '.join(cmd)}")
            proc = subprocess.Popen(
                cmd,
                cwd=str(PROJECT_ROOT),
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                text=True,
                shell=False,
            )
            if proc.stdout:
                for line in proc.stdout:
                    _append_log(line)
            code = proc.wait()
            if code != 0:
                raise RuntimeError(f"Command failed with exit code {code}")
        _append_log("[DONE] Instalasi selesai! Memeriksa ulang status mesin...")
        with _INSTALL_LOCK:
            _INSTALL_STATE["running"] = False
            _INSTALL_STATE["status"] = "success"
            _INSTALL_STATE["error"] = None
            _INSTALL_STATE["finished_at"] = time.time()
    except Exception as exc:
        logger.warning(f"[Setup Installer] Error installing {target}: {exc}")
        _append_log(f"[ERROR] {exc}")
        with _INSTALL_LOCK:
            _INSTALL_STATE["running"] = False
            _INSTALL_STATE["status"] = "error"
            _INSTALL_STATE["error"] = str(exc)
            _INSTALL_STATE["finished_at"] = time.time()


class SetupInstallRequest(BaseModel):
    target: str


@router.get("/api/setup/status")
def get_setup_status():
    """Returns live readiness diagnostics for runtime, engines, and requirements."""
    return _build_status_payload()


@router.post("/api/setup/install")
def start_setup_install(req: SetupInstallRequest):
    """Starts a background installation job for a requirement or engine."""
    with _INSTALL_LOCK:
        if _INSTALL_STATE["running"]:
            return {
                "started": False,
                "message": "Instalasi lain sedang berjalan. Tunggu hingga selesai.",
                "state": _INSTALL_STATE,
            }
        _INSTALL_STATE["running"] = True
        _INSTALL_STATE["target"] = req.target
        _INSTALL_STATE["status"] = "running"
        _INSTALL_STATE["logs"] = [f"[INFO] Memulai instalasi: {req.target}..."]
        _INSTALL_STATE["started_at"] = time.time()
        _INSTALL_STATE["finished_at"] = None
        _INSTALL_STATE["error"] = None

    t = threading.Thread(target=_run_install_job, args=(req.target,), daemon=True)
    t.start()
    return {"started": True, "target": req.target}


@router.get("/api/setup/install-status")
def get_install_status():
    """Returns live background installer logs and state."""
    with _INSTALL_LOCK:
        return {
            "running": _INSTALL_STATE["running"],
            "target": _INSTALL_STATE["target"],
            "status": _INSTALL_STATE["status"],
            "logs": list(_INSTALL_STATE["logs"]),
            "error": _INSTALL_STATE["error"],
        }
