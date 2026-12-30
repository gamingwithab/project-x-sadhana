"""Run the same offline checks as the hosted release job."""
from pathlib import Path
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parent


def main():
    node = shutil.which("node")
    if not node:
        raise SystemExit("Install Node 22 or later to check the web client.")
    subprocess.run([sys.executable, "-m", "unittest", "discover", "-s", "tests", "-v"],
                   cwd=ROOT, check=True)
    tests = sorted((ROOT / "tests").glob("*.test.js"))
    if not tests:
        raise SystemExit("Missing browser module tests")
    subprocess.run([node, "--test", *tests], cwd=ROOT, check=True)
    for module in sorted(ROOT.glob("*.js")):
        subprocess.run([node, "--check", module], cwd=ROOT, check=True)
        print(f"Syntax OK    {module.name}")


if __name__ == "__main__":
    main()
