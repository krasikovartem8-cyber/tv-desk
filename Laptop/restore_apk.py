"""Restore one user-selected Android app from a TV Desk USB snapshot."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys


def package_files(snapshot, package):
    data = json.loads(snapshot.read_text(encoding="utf-8"))
    if (data.get("format"), data.get("brand"), data.get("mode")) != ("tvdesk-backup-1", "android", "native"):
        raise ValueError("Выберите копию Android TV Desk")
    app = next((app for app in data["apps"] if app["id"] == package), None)
    if not app or not app.get("apkFiles"):
        raise ValueError("Для этого приложения в копии нет полного набора APK")
    files = []
    for name in app["apkFiles"]:
        match = re.fullmatch(r"([a-f0-9]{64})(?:-[a-f0-9-]{36})?\.apk", name)
        if not match:
            raise ValueError("Некорректное имя APK в копии")
        path = snapshot.parent / name
        digest = hashlib.sha256()
        with path.open("rb") as stream:
            for block in iter(lambda: stream.read(1024 * 1024), b""):
                digest.update(block)
        if digest.hexdigest() != match[1]:
            raise ValueError("Проверка SHA-256 не прошла: " + name)
        files.append(str(path.resolve()))
    return files


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("snapshot", type=Path, help="JSON на флешке")
    parser.add_argument("package", help="Идентификатор одного приложения из копии")
    parser.add_argument("--device", required=True, help="Идентификатор вашего ТВ из adb devices")
    args = parser.parse_args()
    try:
        files = package_files(args.snapshot, args.package)
        command = "install" if len(files) == 1 else "install-multiple"
        return subprocess.run(["adb", "-s", args.device, command, "-r", *files]).returncode
    except (OSError, ValueError, KeyError, TypeError) as error:
        print("Восстановление не выполнено:", error, file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
