"""Recover the media omitted from the compact source package using only Python 3."""
import concurrent.futures
import hashlib
from pathlib import Path
import re
import time
import urllib.request

ROOT = Path(__file__).resolve().parent
HOST = "https://project-x-sadhana.officialgamingwithab.workers.dev/"

def digest(data):
    return hashlib.sha256(data).hexdigest()

def fetch(line):
    expected, name = line.split("  ", 1)
    if not re.fullmatch(r"audio/[0-9]+-[a-f0-9]{10}\.mp3|assets/still\.wav", name):
        raise ValueError(name)
    file = ROOT / name
    if file.exists() and digest(file.read_bytes()) == expected:
        return
    for attempt in range(4):
        try:
            request = urllib.request.Request(HOST + name, headers={"User-Agent": "ProjectX-SourceRestore/1.0"})
            with urllib.request.urlopen(request, timeout=60) as response:
                data = response.read(8_000_000)
            if digest(data) != expected:
                raise ValueError("Content mismatch for " + name)
            temp = file.with_suffix(".part")
            temp.write_bytes(data)
            temp.replace(file)
            return
        except (OSError, ValueError):
            if attempt == 3:
                raise
            time.sleep(2**attempt)

if __name__ == "__main__":
    (ROOT / "audio").mkdir(exist_ok=True)
    manifest = (ROOT / "media.sha256").read_text("utf8").splitlines()
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        for i, _ in enumerate(pool.map(fetch, manifest), 1):
            if i % 100 == 0 or i == len(manifest):
                print(i, "of", len(manifest), "verified")
