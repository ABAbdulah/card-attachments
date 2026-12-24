#!/usr/bin/env python3
"""Build a React Native (no Expo) Android app with AdMob ads, ready for Google Play.

First time for an app (ids come from https://admob.google.com):
    python play_release.py --app "D:\\path\\to\\app" --admob-app-id ca-app-pub-123~456 --banner-id ca-app-pub-123/789

Every later release (the ids are remembered in the app's app.json):
    python play_release.py --app "D:\\path\\to\\app" --version-name 1.1

APK with Google's test ads, for your own phone (never upload this one):
    python play_release.py --app "D:\\path\\to\\app" --test

Store builds raise versionCode by one, and produce an .aab (upload this to Google
Play) and an .apk (install this to check the same build) in <app>/release/.

What the app itself needs, once:
  - android/app/build.gradle signs release builds from android/keystore.properties
  - its ad component reads the unit id from app.json > adUnits.androidBanner
Needs only Python 3.9+, Node and the Android SDK. No pip packages.
"""

import argparse
import json
import os
import re
import secrets
import shutil
import subprocess
import sys
from pathlib import Path

ADS_PACKAGE = "react-native-google-mobile-ads"
GOOGLE_TEST_PUBLISHER = "ca-app-pub-3940256099942544"
TEST_APP_ID = f"{GOOGLE_TEST_PUBLISHER}~3347511713"
# Ad unit name in app.json > adUnits, and Google's test ad for it.
TEST_UNITS = {
    "androidBanner": f"{GOOGLE_TEST_PUBLISHER}/9214589741",
    "androidInterstitial": f"{GOOGLE_TEST_PUBLISHER}/1033173712",
    "androidRewarded": f"{GOOGLE_TEST_PUBLISHER}/5224354917",
}
WINDOWS = os.name == "nt"

# Addresses that only work on the developer's own computer or network.
PRIVATE_URL = re.compile(
    r"https?://(?:localhost|127\.|10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|[\w.-]+\.invalid\b)[^'\"`\s]*"
)


def fail(message):
    sys.exit(f"\nSTOPPED: {message}")


def run(command, cwd):
    print(f"\n> {' '.join(map(str, command))}", flush=True)
    if subprocess.run(command, cwd=cwd).returncode != 0:
        fail("the command above failed. Nothing was released.")


def find_app(path):
    """Accept the React Native folder itself or a project folder with mobile/ inside."""
    for folder in (path, path / "mobile"):
        if (folder / "package.json").exists() and (folder / "android" / "app").is_dir():
            return folder.resolve()
    fail(f"no React Native Android app in {path} (needs package.json and android/app).")


def java_tool(name):
    exe = name + (".exe" if WINDOWS else "")
    home = os.environ.get("JAVA_HOME")
    if home and (Path(home) / "bin" / exe).exists():
        return str(Path(home) / "bin" / exe)
    return shutil.which(name) or fail(f"{name} not found. Set JAVA_HOME to a JDK.")


def apksigner_command():
    default_sdk = Path.home() / ("AppData/Local/Android/Sdk" if WINDOWS else "Android/Sdk")
    sdk = Path(os.environ.get("ANDROID_HOME") or os.environ.get("ANDROID_SDK_ROOT") or default_sdk)
    jars = list(sdk.glob("build-tools/*/lib/apksigner.jar"))
    if not jars:
        fail(f"apksigner not found in {sdk}. Install Android SDK Build-Tools.")
    newest = max(jars, key=lambda j: [int(n) for n in re.findall(r"\d+", j.parts[-3])])
    return [java_tool("java"), "-jar", str(newest)]


def read_app_json(app):
    return json.loads((app / "app.json").read_text(encoding="utf-8"))


def write_ids(app, app_id, units):
    data = read_app_json(app)
    data.setdefault(ADS_PACKAGE, {})["android_app_id"] = app_id
    data.setdefault("adUnits", {}).update(units)
    text = json.dumps(data, indent=2, ensure_ascii=False) + "\n"
    (app / "app.json").write_text(text, encoding="utf-8", newline="\n")


def check_ids(app_id, units):
    if not re.fullmatch(r"ca-app-pub-\d{16}~\d{10}", app_id):
        fail(f"'{app_id}' is not an AdMob app id. It looks like ca-app-pub-1234567890123456~1234567890 (with ~).")
    if not units["androidBanner"]:
        fail("no banner ad unit id. Pass --banner-id from admob.google.com.")
    for name, unit in units.items():
        if not unit:
            print(f"Note: {name} has no id, so that kind of ad is off.")
            continue
        if not re.fullmatch(r"ca-app-pub-\d{16}/\d{10}", unit):
            fail(f"{name} '{unit}' is not an ad unit id. It looks like ca-app-pub-1234567890123456/1234567890 (with /).")
        if app_id.split("~")[0] != unit.split("/")[0]:
            fail(f"the app id and {name} belong to different AdMob accounts.")
    if GOOGLE_TEST_PUBLISHER in app_id:
        fail("these are Google's test ids, which earn nothing. Pass your own ids from admob.google.com, "
             "or use --test for a build for your own phone.")


def check_source(app):
    """Refuse a store build that would call an address only this computer can reach."""
    problems = []
    for file in sorted((app / "src").rglob("*")):
        if file.suffix not in {".ts", ".tsx", ".js", ".jsx"}:
            continue
        for number, line in enumerate(file.read_text(encoding="utf-8").splitlines(), 1):
            if line.lstrip().startswith(("*", "//", "/*")):
                continue
            for url in PRIVATE_URL.findall(line):
                problems.append(f"  {file.relative_to(app)}:{number}  {url}")
    if problems:
        fail("the app still points at test or placeholder servers, so it would not work for "
             "Play users. Deploy the backend and fix these first:\n" + "\n".join(problems))


def ensure_keystore(app):
    """Create an upload key for a new app. An existing key is never touched."""
    gradle = (app / "android/app/build.gradle").read_text(encoding="utf-8")
    if "keystore.properties" not in gradle:
        fail("android/app/build.gradle does not read android/keystore.properties. Add release signing first.")
    props = app / "android/keystore.properties"
    if props.exists():
        return
    keystore = app / "android/app/upload.keystore"
    if keystore.exists():
        fail(f"{keystore} exists but {props} does not. Restore that file from your backup.")
    for path in (props, keystore):
        if subprocess.run(["git", "check-ignore", "-q", str(path)], cwd=app).returncode != 0:
            fail(f"add {path.relative_to(app).as_posix()} to .gitignore first, so the signing key is never committed.")
    password = secrets.token_urlsafe(24)
    # The password goes through the environment so it never shows in the process list.
    result = subprocess.run(
        [java_tool("keytool"), "-genkeypair", "-keystore", str(keystore), "-storetype", "PKCS12",
         "-alias", "upload", "-keyalg", "RSA", "-keysize", "2048", "-validity", "10000",
         "-dname", "CN=Upload", "-storepass:env", "UPLOAD_KEY_PASSWORD"],
        env={**os.environ, "UPLOAD_KEY_PASSWORD": password},
    )
    if result.returncode != 0:
        fail("could not create the signing key.")
    props.write_text(
        f"storeFile=upload.keystore\nstorePassword={password}\nkeyAlias=upload\nkeyPassword={password}\n",
        encoding="utf-8",
    )
    print(f"\nCreated a signing key. BACK UP both files now:\n  {keystore}\n  {props}")


def bump_version(gradle_file, version_name):
    text = gradle_file.read_bytes().decode("utf-8")
    code = re.search(r"\bversionCode\s*=?\s*(\d+)", text)
    name = re.search(r"\bversionName\s*=?\s*[\"']([^\"']+)[\"']", text)
    if not code or not name:
        fail(f"versionCode or versionName not found in {gradle_file}.")
    new_code, new_name = int(code[1]) + 1, version_name or name[1]
    for start, end, value in sorted([(*code.span(1), str(new_code)), (*name.span(1), new_name)], reverse=True):
        text = text[:start] + value + text[end:]
    gradle_file.write_bytes(text.encode("utf-8"))
    return f"{new_name}-{new_code}"


def check_signature(apk):
    result = subprocess.run(
        [*apksigner_command(), "verify", "--print-certs", str(apk)], capture_output=True, text=True
    )
    if result.returncode != 0:
        fail(f"the APK signature is not valid:\n{result.stdout}{result.stderr}")
    if "CN=Android Debug" in result.stdout:
        fail("the build is signed with the debug key. Google Play rejects it. Check android/keystore.properties.")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--app", type=Path, default=Path(__file__).resolve().parent.parent,
                        help="app folder (default: the project this script is in)")
    parser.add_argument("--admob-app-id", help="from AdMob, contains ~")
    parser.add_argument("--banner-id", help="banner ad unit id from AdMob, contains /")
    parser.add_argument("--interstitial-id", help="full-screen ad unit id (optional), contains /")
    parser.add_argument("--rewarded-id", help="reward video ad unit id (optional), contains /")
    parser.add_argument("--version-name", help="version users see, for example 1.1")
    parser.add_argument("--test", action="store_true", help="APK with Google's test ads, for your own phone")
    args = parser.parse_args()
    if args.version_name and not re.fullmatch(r"[\w.+-]+", args.version_name):
        parser.error("--version-name may only contain letters, digits and . + - _")
    given = {"androidBanner": args.banner_id, "androidInterstitial": args.interstitial_id, "androidRewarded": args.rewarded_id}
    if args.test and (args.admob_app_id or args.version_name or any(given.values())):
        parser.error("--test always uses Google's test ids and keeps the version; drop the other options.")

    app = find_app(args.app)
    gradle_file = app / "android/app/build.gradle"
    if not gradle_file.exists():
        fail(f"{gradle_file} not found (Kotlin build.gradle.kts is not supported).")
    package = json.loads((app / "package.json").read_text(encoding="utf-8"))
    if ADS_PACKAGE not in package.get("dependencies", {}):
        fail(f"{ADS_PACKAGE} is not installed. Run: npm install {ADS_PACKAGE}, then add a banner to the app.")
    sources = (f.read_text(encoding="utf-8") for f in (app / "src").rglob("*.ts*"))
    if not any("androidBanner" in text for text in sources):
        fail("no code in src/ reads adUnits.androidBanner from app.json, so no ads would show. "
             "Add a banner component first (see CardSweep's src/lib/ads.ts and src/components/AdBanner.tsx).")

    data = read_app_json(app)
    app_id = args.admob_app_id or data.get(ADS_PACKAGE, {}).get("android_app_id", "")
    units = {name: value or data.get("adUnits", {}).get(name, "") for name, value in given.items()}
    if not args.test:
        check_ids(app_id, units)
        write_ids(app, app_id, units)  # kept even if a later check stops the build
        check_source(app)
    ensure_keystore(app)
    if not (app / "node_modules").exists():
        run([shutil.which("npm") or fail("npm not found. Install Node."), "ci"], app)

    # Files this build changes. Put back if it fails, so versions are not skipped.
    app_json_before = (app / "app.json").read_bytes()
    gradle_before = gradle_file.read_bytes()
    outputs = app / "android/app/build/outputs"
    apk = outputs / "apk/release/app-release.apk"
    aab = outputs / "bundle/release/app-release.aab"
    gradlew = str(app / "android" / ("gradlew.bat" if WINDOWS else "gradlew"))
    done = False
    try:
        if args.test:
            write_ids(app, TEST_APP_ID, TEST_UNITS)
            version, tasks = "TEST-ADS", ["assembleRelease"]
            if b"lanTest" in gradle_before:
                tasks.append("-PlanTest=true")
        else:
            version = bump_version(gradle_file, args.version_name)
            tasks = ["bundleRelease", "assembleRelease"]
        run([gradlew, *tasks, "--max-workers=2"], app / "android")
        check_signature(apk)
        done = True
    finally:
        if args.test:
            (app / "app.json").write_bytes(app_json_before)
        elif not done:
            gradle_file.write_bytes(gradle_before)

    release = app / "release"
    release.mkdir(exist_ok=True)
    name = re.sub(r"\W+", "-", data.get("displayName") or data.get("name") or package["name"])
    built = [(apk, "install on your phone to check it")]
    if not args.test:
        built.insert(0, (aab, "UPLOAD THIS to Google Play"))
    print("\nDONE")
    for file, use in built:
        target = release / f"{name}-{version}{file.suffix}"
        shutil.copy2(file, target)
        print(f"  {target}  ({target.stat().st_size / 1e6:.0f} MB)  {use}")
    if args.test:
        print("  Test ads only. Never upload this file to Google Play.")
    else:
        print("  Do not tap your own real ads: AdMob suspends accounts for that. Use --test on your phone.")


if __name__ == "__main__":
    main()
