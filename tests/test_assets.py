"""Verify that a client edit cannot silently reuse a stale cached import."""
import hashlib
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PIN = re.compile(r'"(?:\./)?([\w.-]+)\?v=([0-9a-f]{12})"')


class BrowserAssets(unittest.TestCase):
    def test_pinned_dependencies(self):
        graph = {
            "index.html": {"style.css", "app.js"},
            "app.js": {"siya-lines.js", "scene-cues.json", "talk.js", "bloom.js"},
            "talk.js": {"bloom.js"},
        }
        for entry, dependencies in graph.items():
            with self.subTest(entry=entry):
                pairs = PIN.findall((ROOT / entry).read_text("utf8"))
                self.assertCountEqual([name for name, _ in pairs], dependencies)
                for name, version in pairs:
                    digest = hashlib.sha256((ROOT / name).read_bytes()).hexdigest()
                    self.assertEqual(digest[:12], version, f"Update {name} in {entry}")
