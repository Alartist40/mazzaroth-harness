#!/usr/bin/env bash
# Syncs each of the 6 unified Mazzaroth pillar modules into its dedicated GitHub repo.
# Usage: ./tools/sync-app-repos.sh [--push] [module_id]
set -euo pipefail

PUSH=false
ONLY=""
for arg in "$@"; do
  [ "$arg" = "--push" ] && PUSH=true || ONLY="$arg"
done

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
STAGE="/tmp/mazzaroth-repos"
mkdir -p "$STAGE"

# id|EntryWorkspace|IncludedFiles (space-separated relative to ui/src)
MODULES=(
  "nebula|workspaces/NebulaWorkspace.tsx|workspaces/DatabaseWorkspace.tsx workspaces/LibrarianWorkspace.tsx workspaces/ResearchWorkspace.tsx workers/galaxyLayout.worker.ts"
  "astrolabe|workspaces/AstrolabeWorkspace.tsx|workspaces/MapsWorkspace.tsx workspaces/ConstellationsWorkspace.tsx data/worldPlaces.ts"
  "vesper|workspaces/VesperWorkspace.tsx|workspaces/BibleWorkspace.tsx workspaces/EgwWorkspace.tsx workspaces/JymWorkspace.tsx data/bibleLocale.ts"
  "spectra|workspaces/DatascienceWorkspace.tsx|data/bibleDataScience.ts"
  "solstice|workspaces/SolsticeWorkspace.tsx|workspaces/AcademyWorkspace.tsx workspaces/HabitsWorkspace.tsx utils/habitsReward.ts"
  "nova|workspaces/NovaWorkspace.tsx|"
)

for entry in "${MODULES[@]}"; do
  IFS='|' read -r id ws extras <<< "$entry"
  [ -n "$ONLY" ] && [ "$ONLY" != "$id" ] && continue

  REPO_DIR="$STAGE/$id"
  URL="https://github.com/Alartist40/${id}.git"
  rm -rf "$REPO_DIR"
  git clone --depth 1 "$URL" "$REPO_DIR" 2>/dev/null || { mkdir -p "$REPO_DIR" && git -C "$REPO_DIR" init -b main && git -C "$REPO_DIR" remote add origin "$URL"; }

  rm -rf "$REPO_DIR/src" && mkdir -p "$REPO_DIR/src"
  cp "$ROOT/ui/src/$ws" "$REPO_DIR/src/"
  for ex in $extras; do
    [ -f "$ROOT/ui/src/$ex" ] && cp "$ROOT/ui/src/$ex" "$REPO_DIR/src/"
  done

  cat > "$REPO_DIR/module.json" <<EOF
{
  "id": "$id",
  "version": "1.0.0",
  "harness": "https://github.com/Alartist40/mazzaroth-harness",
  "entry": "src/$(basename "$ws")",
  "updated": "$(date -u +%Y-%m-%d)"
}
EOF

  cat > "$REPO_DIR/README.md" <<EOF
# Mazzaroth Pillar: \`$id\`

Official standalone module repository for the [Mazzaroth Offline Harness Suite](https://github.com/Alartist40/mazzaroth-harness).

- Entry: \`src/$(basename "$ws")\`
- Installable & SHA-256 updatable via Mazzaroth Launcher \`manifest.json\`.
EOF

  git -C "$REPO_DIR" add -A
  if ! git -C "$REPO_DIR" diff --cached --quiet; then
    git -C "$REPO_DIR" commit -m "sync($id): publish consolidated v1.0.0 pillar module from mazzaroth-harness"
    if [ "$PUSH" = true ]; then
      git -C "$REPO_DIR" push -u origin HEAD
      echo "✓ Pushed $id -> $URL"
    else
      echo "✓ Staged $id at $REPO_DIR"
    fi
  else
    echo "• $id already up to date"
  fi
done
