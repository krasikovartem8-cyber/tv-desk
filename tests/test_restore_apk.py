import hashlib
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "Laptop"))
import restore_apk


class ApkRestore(unittest.TestCase):
    def test_verified_parts_only(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            parts = []
            for payload in [b"base", b"split"]:
                name = hashlib.sha256(payload).hexdigest() + ".apk"
                (root / name).write_bytes(payload)
                parts.append(name)
            file = root / "original.json"
            file.write_text(json.dumps({"format": "tvdesk-backup-1", "brand": "android", "mode": "native",
                                        "apps": [{"id": "example", "apkFiles": parts}]}))
            with patch.object(sys, "argv", ["restore", str(file), "example", "--device", "test"]), patch.object(restore_apk.subprocess, "run") as adb:
                adb.return_value.returncode = 0
                self.assertEqual(restore_apk.main(), 0)
                adb.assert_called_once_with(["adb","-s","test","install-multiple","-r",*[str(root / n) for n in parts]])
                (root / parts[-1]).write_bytes(b"bad")
                with self.assertRaisesRegex(ValueError, "SHA-256"):
                    restore_apk.package_files(file, "example")
