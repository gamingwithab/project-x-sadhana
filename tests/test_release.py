import json
import unittest
from pathlib import Path
from unittest.mock import patch

import restore_media

ROOT = Path(__file__).resolve().parents[1]


def read(name):
    return json.loads((ROOT / name).read_bytes())


class ReaderTests(unittest.TestCase):
    def test_complete_playlist(self):
        index = read("data.json")
        chapters = [c for k in index["kandas"] for c in k["chapters"]]
        self.assertEqual([c["track"] for c in chapters], list(range(1, 177)))
        files = ["assets/still.wav"]
        for chapter in chapters:
            record = read(f"catalog/{chapter['track']}.json")
            self.assertEqual(record["id"], chapter["id"])
            self.assertEqual(len(record["scenes"]), chapter["sceneCount"])
            for scene in record["scenes"]:
                self.assertTrue(scene["hindi"].strip())
                self.assertGreater(scene["duration"], 0)
                files.append("audio/" + scene["file"])
        self.assertEqual(len(files) - 1, index["sceneCount"])
        manifest = (ROOT / "media.sha256").read_text("ascii").splitlines()
        for line in manifest:
            self.assertRegex(line, r"^[a-f0-9]{64}  (audio/[0-9]+-[a-f0-9]{10}\.mp3|assets/still\.wav)$")
        self.assertCountEqual(files, [line.split("  ")[1] for line in manifest])

    def test_parallel_text(self):
        rows = read("gita.json")
        self.assertEqual(len({v["id"] for v in rows}), 701)
        self.assertEqual({int(v["id"].split(".")[0]) for v in rows}, set(range(1, 19)))
        for v in rows:
            for field in ("sa", "roman", "en"):
                self.assertTrue(v[field].strip(), v["id"])

    def test_reject_external_path_before_fetch(self):
        with patch("urllib.request.urlopen") as network:
            with self.assertRaises(ValueError):
                restore_media.fetch("0" * 64 + "  ../outside.mp3")
            network.assert_not_called()
