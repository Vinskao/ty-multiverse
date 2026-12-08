"""Wait until GitHub Actions has built the image for this commit (used by the Jenkins deploy job)."""
import json
import os
import sys
import time
from urllib.request import Request, urlopen

API = "https://api.github.com/repos/Vinskao/ty-multiverse"
WORKFLOW = "image.yml"


def get_json(path):
    request = Request(API + path, headers={
        "Accept": "application/vnd.github+json",
        "Authorization": "Bearer " + os.environ["GITHUB_TOKEN"],
        "User-Agent": "frontend-jenkins-deploy",
    })
    with urlopen(request, timeout=30) as response:
        return json.load(response)


def main():
    commit = os.environ["GIT_COMMIT"]
    deadline = time.monotonic() + 2400
    while time.monotonic() < deadline:
        if get_json("/commits/dev")["sha"] != commit:
            print("A newer dev commit exists; skipping this deployment.")
            return 0
        runs = get_json(f"/actions/workflows/{WORKFLOW}/runs?event=push&branch=dev&per_page=30")["workflow_runs"]
        run = next((r for r in runs if r.get("head_sha") == commit), None)
        outcome = "waiting" if not run or run.get("status") != "completed" else run.get("conclusion")
        print("Image build:", outcome, flush=True)
        if outcome == "success":
            with open("deploy-commit", "w", encoding="utf-8") as marker:
                marker.write(commit)
            return 0
        if outcome != "waiting":
            raise RuntimeError("GitHub Actions did not build this commit")
        time.sleep(20)
    raise TimeoutError("GitHub Actions did not finish within 40 minutes")


if __name__ == "__main__":
    sys.exit(main())
