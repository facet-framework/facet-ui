#!/bin/sh
# Use a draft so an interrupted upload can be retried before publication.
set -eu

fail() { printf 'release-publish: %s\n' "$*" >&2; exit 2; }
[ "$#" -eq 3 ] || fail 'usage: release-publish.sh VERSION REPOSITORY DIST'
[ -n "${GH_TOKEN:-}" ] || fail 'a workflow token is required'
here=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
version=$1 repo=$2 dist=$3
sh "$here/release-assets-check.sh" "$version" "$dist"
tag="v$version"
. "$here/release-packages.sh"
assets="checksums.txt"
for package in $release_packages; do
  assets="$assets facet-tools-$package-$version.tgz"
done
title="FACET UI $version"
prerelease=false
case "$version" in *-rc.*) prerelease=true ;; esac

if result=$(gh release view "$tag" --repo "$repo" --json isDraft,isImmutable,tagName 2>&1); then
  state=$(printf '%s' "$result" | jq -er --arg tag "$tag" '
    select(.tagName == $tag and (.isDraft | type) == "boolean")
    | if .isDraft then "draft" elif .isImmutable == true then "immutable" else "published" end') ||
    fail "cannot verify release $tag"
  case "$state" in
    draft) ;;
    immutable)
      scratch=$(mktemp -d)
      trap 'rm -rf -- "$scratch"' EXIT
      trap 'exit 2' HUP INT TERM
      release_download "$scratch"
      for asset in $assets; do
        cmp -s "$dist/$asset" "$scratch/$asset" || fail "$tag has different published assets"
      done
      echo "release-publish: $tag already has these published assets"
      exit 0
      ;;
    *) fail "$tag has a mutable published release" ;;
  esac
else
  case "$result" in
    'release not found') gh release create "$tag" --repo "$repo" --verify-tag --draft \
      --prerelease="$prerelease" --title "$title" --notes-file CHANGELOG.md ;;
    *) fail "cannot read release $tag: $result" ;;
  esac
fi

set --
for asset in $assets; do
  set -- "$@" "$dist/$asset"
done
gh release upload "$tag" "$@" --repo "$repo" --clobber
result=$(gh release view "$tag" --repo "$repo" --json isDraft,tagName,assets) ||
  fail "cannot verify uploaded assets for $tag"
printf '%s\n' "$result" | jq -e --arg tag "$tag" --arg assets "$assets" '
  .isDraft == true and .tagName == $tag
  and ([.assets[].name] | sort) == ($assets | split(" ") | sort)
' >/dev/null || fail "$tag does not contain exactly the expected assets"
gh release edit "$tag" --repo "$repo" --prerelease="$prerelease" --title "$title" \
  --notes-file CHANGELOG.md --draft=false
