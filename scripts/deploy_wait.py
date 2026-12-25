"""Wait until GitHub Actions has built the image for this commit (used by the Jenkins deploy job)."""
import json
import os
import sys
import time
from http.client import HTTPException
from urllib.error import HTTPError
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


def ask(read):
    """GitHub's answer, or None when the connection failed this time. A refusal (wrong token or address) stops the deploy."""
    try:
        return read()
    except (OSError, HTTPException, ValueError) as error:
        if isinstance(error, HTTPError) and error.code < 500 and error.code != 429:
            raise
        print("GitHub did not answer, asking again:", type(error).__name__, flush=True)
        return None


def newest_and_runs():
    return (get_json("/commits/dev")["sha"],
            get_json(f"/actions/workflows/{WORKFLOW}/runs?event=push&branch=dev&per_page=30")["workflow_runs"])


def main(read=newest_and_runs, sleep=time.sleep, now=time.monotonic):
    commit = os.environ["GIT_COMMIT"]
    deadline = now() + 2400
    while now() < deadline:
        newest, runs = ask(read) or (commit, [])
        if newest != commit:
            print("A newer dev commit exists; skipping this deployment.")
            return 0
        run = next((r for r in runs if r.get("head_sha") == commit), None)
        outcome = "waiting" if not run or run.get("status") != "completed" else run.get("conclusion")
        print("Image build:", outcome, flush=True)
        if outcome == "success":
            with open("deploy-commit", "w", encoding="utf-8") as marker:
                marker.write(commit)
            return 0
        if outcome != "waiting":
            raise RuntimeError("GitHub Actions did not build this commit")
        sleep(20)
    raise TimeoutError("GitHub Actions did not finish within 40 minutes")


if __name__ == "__main__":
    sys.exit(main())
