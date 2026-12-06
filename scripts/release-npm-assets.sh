#!/bin/sh
# Download the published packages and verify its source and contents.
set -eu

fail() { printf 'release-npm-assets: %s\n' "$*" >&2; exit 2; }
[ "$#" -eq 4 ] || fail 'usage: release-npm-assets.sh TAG REPOSITORY SOURCE DIST'
here=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
tag=$1 repo=$2 source=$3 dist=$4
case "$tag" in v*) ;; *) fail 'expected a v-prefixed release tag' ;; esac
version=${tag#v}
sh "$here/release-version.sh" "$version"
. "$here/release-packages.sh"
release_packages_for_source "$source"
commit=$(git -C "$source" rev-parse HEAD)
for package in $release_packages; do
  if [ "$package" = ui ]; then manifest=package.json
  else manifest="packages/$package/package.json"; fi
  jq -e --arg name "@facet-tools/$package" --arg version "$version" \
    '.name == $name and .version == $version' "$source/$manifest" >/dev/null ||
    fail "source $package package does not match $tag"
done

release=$(gh release view "$tag" --repo "$repo" --json isDraft,isImmutable,tagName) ||
  fail "cannot read release $tag"
printf '%s\n' "$release" | jq -e --arg tag "$tag" '
  .isDraft == false and .isImmutable == true and .tagName == $tag' >/dev/null ||
  fail "expected a published immutable release for $tag"
release_download "$dist"
sh "$here/release-assets-check.sh" "$version" "$dist"
for package in $release_packages; do
  tarball="facet-tools-$package-$version.tgz"
  gh attestation verify "$dist/$tarball" --repo "$repo" \
    --signer-workflow "$repo/.github/workflows/release.yml" \
    --source-digest "$commit" --source-ref refs/heads/main
done
