#!/usr/bin/env bash
# Syncs each Mazzaroth module's standalone code into its dedicated GitHub repo.
# Usage: ./tools/sync-app-repos.sh [--push] [module_id]
# Without --push, stages repos locally under /tmp/mazzaroth-repos/<id> for review.
set -euo pipefail

PUSH=false
ONLY=""
for arg in "$@"; do
  [ "$arg" = "--push" ] && PUSH=true || ONLY="$arg"
done

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
STAGE="/tmp/mazzaroth-repos"
mkdir -p "$STAGE"

# id|WorkspaceFile|ExtraFiles (space-separated relative to ui/src)
MODULES=(
  "database|workspaces/DatabaseWorkspace.tsx|workers/galaxyLayout.worker.ts"
  "constellations|workspaces/ConstellationsWorkspace.tsx|"
  "librarian|workspaces/LibrarianWorkspace.tsx|"
  "maps|workspaces/MapsWorkspace.tsx|data/worldPlaces.ts"
  "datascience|workspaces/DatascienceWorkspace.tsx|data/bibleDataScience.ts"
  "academy|workspaces/AcademyWorkspace.tsx|"
  "bible|workspaces/BibleWorkspace.tsx|data/bibleLocale.ts"
  "research|workspaces/ResearchWorkspace.tsx|"
  "habits|workspaces/HabitsWorkspace.tsx|utils/habitsReward.ts"
  "egw|workspaces/EgwWorkspace.tsx|"
)

for entry in "${MODULES[@]}"; do
  IFS='|' read -r id ws extras <<< "$entry"
  [ -n "$ONLY" ] && [ "$ONLY" != "$id" ] && continue

  REPO_DIR="$STAGE/$id"
  URL="https://github.com/Alartist40/${id}.git"
  rm -rf "$REPO_DIR"
  git clone --depth 1 "$URL" "$REPO_DIR" 2>/dev/null || { mkdir -p "$REPO_DIR" && git -C "$REPO_DIR" init -b main && git -C "$REPO_DIR" remote add origin "$URL"; }

  mkdir -p "$REPO_DIR/src"
  cp "$ROOT/ui/src/$ws" "$REPO_DIR/src/"
  for ex in $extras; do
    [ -f "$ROOT/ui/src/$ex" ] && cp "$ROOT/ui/src/$ex" "$REPO_DIR/src/"
  done

  cat > "$REPO_DIR/module.json" <<EOF
{
  "id": "$id",
  "harness": "https://github.com/Alartist40/mazzaroth-harness",
  "entry": "src/$(basename "$ws")",
  "updated": "$(date -u +%Y-%m-%d)"
}
EOF

  cat > "$REPO_DIR/README.md" <<EOF
# Mazzaroth Module: \`$id\`

Standalone module repository for the [Mazzaroth Offline Harness Suite](https://github.com/Alartist40/mazzaroth-harness).

- Entry: \`src/$(basename "$ws")\`
- Installable via Mazzaroth Launcher \`manifest.json\` updater.
EOF

  git -C "$REPO_DIR" add -A
  if ! git -C "$REPO_DIR" diff --cached --quiet; then
    git -C "$REPO_DIR" commit -m "sync($id): update module source from mazzaroth-harness"
    if [ "$PUSH" = true ]; then
      git -C "$REPO_DIR" push -u origin HEAD
      echo "✓ Pushed $id -> $URL"
    else
      echo "✓ Staged $id at $REPO_DIR (run with --push to push)"
    fi
  else
    echo "• $id already up to date"
  fi
done
