#!/usr/bin/env python3
"""Rebuild the debug app and install it on a connected Android phone.

Usage (from the repo root):
    python scripts/install_phone.py
    python scripts/install_phone.py --device RF8X50C9JCA    # more than one phone connected

Needed after any native change: app icon, splash, AndroidManifest, Gradle files,
app.json or a new native package. JavaScript changes reach the phone through
Metro and need no rebuild.

The app is updated in place, so its data stays. If the phone holds a copy signed
with another key (a release build), Android refuses the update and the script
stops. It never uninstalls anything.
Needs only Python 3.9+, Node and the Android SDK. No pip packages.
"""

import argparse
import os
import re
import shutil
import subprocess
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import unquote

from play_release import WINDOWS, fail, find_app

API_PORT = 3010
PHONE_METRO_PORT = 8081  # the port a debug build always asks for
METRO_PORTS = range(8081, 8100)


def find_adb():
    default_sdk = Path.home() / ("AppData/Local/Android/Sdk" if WINDOWS else "Android/Sdk")
    sdk = Path(os.environ.get("ANDROID_HOME") or os.environ.get("ANDROID_SDK_ROOT") or default_sdk)
    adb = sdk / "platform-tools" / ("adb.exe" if WINDOWS else "adb")
    return str(adb) if adb.exists() else shutil.which("adb") or fail(f"adb not found in {sdk}.")


def pick_device(adb, wanted):
    lines = subprocess.run([adb, "devices"], capture_output=True, text=True).stdout.splitlines()[1:]
    states = dict(line.split("\t") for line in lines if "\t" in line)
    if "unauthorized" in states.values():
        print("Note: a phone is waiting for you to accept the USB debugging prompt.")
    ready = [serial for serial, state in states.items() if state == "device"]
    if wanted:
        return wanted if wanted in ready else fail(f"{wanted} is not connected. Ready: {ready or 'none'}.")
    if not ready:
        fail("no phone found. Connect it by USB and turn on USB debugging.")
    if len(ready) > 1:
        fail(f"more than one device is connected. Pass --device with one of: {', '.join(ready)}")
    return ready[0]


def serves_app(port, app):
    """True when a Metro server on this port serves this app, not another project."""
    try:
        with urllib.request.urlopen(f"http://localhost:{port}/status", timeout=2) as reply:
            root = reply.headers.get("X-React-Native-Project-Root")
    except (OSError, ValueError):
        return False
    return bool(root) and Path(unquote(root)).resolve() == app


def find_metro(phone, app):
    """Keep the Metro server the phone already uses, or find a running one."""
    links = phone("reverse", "--list").stdout
    current = re.search(rf"tcp:{PHONE_METRO_PORT} tcp:(\d+)", links)
    if current and serves_app(int(current[1]), app):
        return int(current[1])
    with ThreadPoolExecutor(len(METRO_PORTS)) as pool:
        found = pool.map(lambda port: serves_app(port, app), METRO_PORTS)
        return next((port for port, ok in zip(METRO_PORTS, found) if ok), None)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--device", help="serial number from 'adb devices'")
    args = parser.parse_args()

    app = find_app(Path(__file__).resolve().parent.parent)
    adb = find_adb()
    serial = pick_device(adb, args.device)

    def phone(*command):
        return subprocess.run([adb, "-s", serial, *command], capture_output=True, text=True)

    gradle = (app / "android/app/build.gradle").read_text(encoding="utf-8")
    package = re.search(r"\bapplicationId\s*=?\s*[\"']([^\"']+)", gradle)[1]
    abi = phone("shell", "getprop", "ro.product.cpu.abi").stdout.strip()
    if not abi:
        fail(f"{serial} did not answer. Reconnect the phone.")

    print(f"Building {package} for {serial} ({abi})", flush=True)
    gradlew = str(app / "android" / ("gradlew.bat" if WINDOWS else "gradlew"))
    build = [gradlew, "assembleDebug", f"-PreactNativeArchitectures={abi}", "--max-workers=2", "--console=plain"]
    if subprocess.run(build, cwd=app / "android").returncode != 0:
        fail("the build failed. The phone was not changed.")

    print("Installing", flush=True)
    apk = app / "android/app/build/outputs/apk/debug/app-debug.apk"
    result = phone("install", "-r", str(apk))
    output = result.stdout + result.stderr
    if "INSTALL_FAILED_UPDATE_INCOMPATIBLE" in output:
        fail("the phone has a copy signed with another key. Uninstall it yourself first; that deletes its data.")
    if result.returncode != 0 or "Success" not in output:
        fail(f"the install failed:\n{output}")

    phone("reverse", f"tcp:{API_PORT}", f"tcp:{API_PORT}")
    metro = find_metro(phone, app)
    if metro:
        phone("reverse", f"tcp:{PHONE_METRO_PORT}", f"tcp:{metro}")
        phone("shell", "monkey", "-p", package, "-c", "android.intent.category.LAUNCHER", "1")
        print(f"\nDONE. Installed and opened, using Metro on port {metro}.")
    else:
        print("\nDONE. Installed. Metro is not running: run 'npm start' in mobile/, then run this script "
              "again or 'adb reverse tcp:8081 tcp:8081', and open the app.")
    print("If the home screen still shows an old icon, restart the phone.")


if __name__ == "__main__":
    main()
