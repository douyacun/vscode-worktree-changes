#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
t=$(mktemp -d)
echo "$t"
root="$(cd "$t" && pwd -P)/work"
mkdir -p "$root/.vscode"
echo '{"git.detectWorktrees":true,"git.repositoryScanMaxDepth":1}' > "$root/.vscode/settings.json"
for repo in api web; do
  r="$root/$repo"
  git init -q "$r"
  mkdir -p "$r/src/shared/a"
  echo base > "$r/src/shared/a/sample.txt"
  git -C "$r" add .
  git -C "$r" -c user.name=test -c user.email=test@example.org commit -qm base
  git -C "$r" worktree add -q -b task "$root/feature/$repo"
  echo staged > "$root/feature/$repo/src/shared/a/sample.txt"
  git -C "$root/feature/$repo" add .
  echo edited > "$root/feature/$repo/src/shared/a/sample.txt"
  mkdir -p "$root/feature/$repo/src/shared/b"
  echo new > "$root/feature/$repo/src/shared/b/sample.txt"
  echo note > "$root/feature/$repo/note.txt"
done
git -C "$root/api" worktree add -q -b other "$root/other/api"
echo new > "$root/other/api/new.txt"
unset GIT_CONFIG_COUNT
export TEST_LOCALE="${TEST_LOCALE:-en}"
profile="${TEST_PROFILE:-$t}"
"/Applications/Visual Studio Code.app/Contents/MacOS/Code" --locale="$TEST_LOCALE" --user-data-dir="$profile/data" --extensions-dir="$profile/extensions" --disable-workspace-trust --skip-welcome --skip-release-notes --extensionDevelopmentPath="$PWD" --extensionTestsPath="$PWD/test/suite.js" "$root"
