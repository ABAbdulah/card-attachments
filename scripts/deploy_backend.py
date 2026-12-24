#!/usr/bin/env python3
"""Deploy the committed backend to Railway.

Usage (from the repo root):
    python scripts/deploy_backend.py

Uploads backend/ exactly as it is in the last commit. Uncommitted changes and
private files such as .env and bank statements are never sent. Needs git and the
Railway CLI, signed in to the account that owns the project ('railway login').
Python 3.12+, no pip packages.
"""

import io
import shutil
import subprocess
import sys
import tarfile
import tempfile
from pathlib import Path

PROJECT = "73cee055-3e19-4274-b0cd-b6bfef3d4390"  # cardsweep
SERVICE = "cardsweep-api"
ROOT = Path(__file__).resolve().parent.parent


def main():
    railway = shutil.which("railway") or sys.exit("Railway CLI not found: npm install -g @railway/cli")
    git = ["git", "-C", str(ROOT)]
    if subprocess.run([*git, "status", "--porcelain", "--", "backend"], capture_output=True, text=True, check=True).stdout:
        print("Note: backend/ has uncommitted changes. They are not deployed.")
    commit = subprocess.run([*git, "log", "-1", "--format=%h %s"], capture_output=True, text=True, encoding="utf-8", check=True).stdout.strip()
    archive = subprocess.run([*git, "archive", "HEAD:backend"], capture_output=True, check=True).stdout

    with tempfile.TemporaryDirectory() as folder:
        with tarfile.open(fileobj=io.BytesIO(archive)) as tar:
            tar.extractall(folder, filter="data")
        print(f"Deploying {commit}", flush=True)
        upload = [railway, "up", "--ci", "--project", PROJECT, "--environment", "production", "--service", SERVICE, "--message", commit]
        sys.exit(subprocess.run(upload, cwd=folder).returncode)


if __name__ == "__main__":
    main()
