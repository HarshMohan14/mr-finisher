#!/usr/bin/env bash
# Auto-sync with GitHub. "pull" runs at session start, "push" when Claude finishes.
# Never force-pushes, merges or discards anything; problems are shown to the user.
say(){ printf '{"systemMessage":"Auto-sync: %s"}\n' "$1"; exit 0; }
cd "${CLAUDE_PROJECT_DIR:-.}" || say "project folder not found."
export GIT_TERMINAL_PROMPT=0 GCM_INTERACTIVE=never
[ "$(git symbolic-ref --short -q HEAD)" = main ] || say "skipped, not on the main branch."
g=$(git rev-parse --git-dir)
for f in MERGE_HEAD CHERRY_PICK_HEAD REVERT_HEAD rebase-merge rebase-apply; do
  [ -e "$g/$f" ] && say "skipped, a merge or rebase is in progress."
done

if [ "$1" = pull ]; then
  git pull -q --ff-only origin main >/dev/null 2>&1 || say "could not pull from GitHub (offline, or local and GitHub changes differ)."
  exit 0
fi

git add -A 2>/dev/null || say "could not stage changes, nothing was committed."
if ! git diff --cached --quiet; then
  if git diff --cached -U0 --no-color | grep -qE '^\+.*(gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|sk-[A-Za-z0-9_-]{30,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{35}|BEGIN [A-Z ]*PRIVATE KEY)'; then
    git reset -q; say "stopped, a change looks like it contains a password or API key. Nothing was committed."
  fi
  while IFS= read -r -d '' f; do
    s=$(git cat-file -s ":$f" 2>/dev/null || echo 0)
    [ "$s" -gt 99000000 ] && { git reset -q; say "stopped, a file is over the GitHub 100 MB limit. Nothing was committed."; }
  done < <(git diff --cached --name-only -z --diff-filter=d)
  git commit -q -m "Auto-sync $(date '+%Y-%m-%d %H:%M')" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>" >/dev/null 2>&1 || say "commit failed."
fi
[ "$(git rev-parse HEAD)" = "$(git rev-parse -q --verify origin/main)" ] && exit 0
git push -q origin main >/dev/null 2>&1 || say "saved locally, but the push failed (offline, or GitHub has newer changes)."
exit 0
