import os
from pathlib import Path

from dotenv import load_dotenv

_backend_dir = Path(__file__).resolve().parent
_root_dir = _backend_dir.parent

# Load backend/.env first, then project root .env (either location works)
load_dotenv(_backend_dir / ".env")
load_dotenv(_root_dir / ".env")

MYSQL_HOST = os.environ.get("MYSQL_HOST", "localhost")
MYSQL_USER = os.environ.get("MYSQL_USER", "root")
MYSQL_PASSWORD = os.environ.get("MYSQL_PASSWORD", "root")
MYSQL_DB = os.environ.get("MYSQL_DB", "glucose_tracker")
MYSQL_PORT = int(os.environ.get("MYSQL_PORT", "3306"))

FLASK_PORT = int(os.environ.get("FLASK_PORT", "5000"))
FLASK_DEBUG = os.environ.get("FLASK_DEBUG", "1") == "1"

UPLOADS_DIR = Path(__file__).resolve().parent.parent / "data" / "uploads"
