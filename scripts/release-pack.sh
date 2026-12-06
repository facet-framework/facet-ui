#!/bin/sh
# Build the token package at pack time and rewrite workspace dependency ranges.
set -eu

[ "$#" -eq 2 ] || { echo 'Usage: release-pack.sh VERSION DIRECTORY' >&2; exit 2; }
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
version=$1
. "$root/scripts/release-packages.sh"
sh "$root/scripts/release-version.sh" "$version"
mkdir -p -- "$2"
dist=$(CDPATH= cd -- "$2" && pwd)
cd "$root"
for package in $release_packages; do
  pnpm --filter "@facet-tools/$package" pack --pack-destination "$dist"
done
(
  cd "$dist"
  release_checksums > checksums.txt
)
sh "$root/scripts/release-assets-check.sh" "$version" "$dist"
