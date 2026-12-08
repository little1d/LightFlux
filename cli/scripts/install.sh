#!/usr/bin/env bash
set -euo pipefail

REPOSITORY="little1d/LightFlux"

for command in node npm; do
  command -v "${command}" >/dev/null 2>&1 || {
    echo "LightFlux requires ${command}." >&2
    exit 1
  }
done

node_major="$(node -p 'Number(process.versions.node.split(".")[0])')"
if (( node_major < 22 )); then
  echo "LightFlux requires Node.js 22 or newer." >&2
  exit 1
fi

# The CLI comes from npm; the Skill comes from the repository that documents it.
echo "Installing the LightFlux CLI..."
npm install --global "lightflux@${LIGHTFLUX_CLI_VERSION:-latest}"

echo "Installing the LightFlux Agent Skill..."
npx --yes skills@latest add "${REPOSITORY}" \
  --skill lightflux \
  --global \
  --copy \
  --yes

echo "Installed $(lightflux --version)."
