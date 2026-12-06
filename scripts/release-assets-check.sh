#!/bin/sh
# Validate the exact set of checksums and the installable release manifests.
set -eu

fail() { printf 'release-assets-check: %s\n' "$*" >&2; exit 2; }
[ "$#" -eq 2 ] || fail 'usage: release-assets-check.sh VERSION DIRECTORY'
here=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
version=$1
sh "$here/release-version.sh" "$version"
. "$here/release-packages.sh"
cd -- "$2"
for package in $release_packages; do
  tarball="facet-tools-$package-$version.tgz"
  [ -f "$tarball" ] || fail "expected $tarball"
done
[ -f checksums.txt ] || fail "expected checksums.txt"
checksums=$(release_checksums)
printf '%s\n' "$checksums" | cmp -s checksums.txt - ||
  fail "checksum does not match the expected release tarballs"

for package in $release_packages; do
  tarball="facet-tools-$package-$version.tgz"
  manifest=$(tar -xOzf "$tarball" package/package.json) ||
    fail "cannot read the package manifest in $tarball"
  printf '%s\n' "$manifest" | jq -e --arg name "@facet-tools/$package" --arg version "$version" '
    .name == $name and .version == $version' >/dev/null ||
    fail "tarball manifest does not describe @facet-tools/$package@$version"
  printf '%s\n' "$manifest" | jq -e 'all(.. | strings; contains("workspace:") | not)' >/dev/null ||
    fail "workspace: protocol in packed manifest for @facet-tools/$package"
  if [ "$package" = ui ] || [ "$package" = stylelint-config ]; then
    printf '%s\n' "$manifest" | jq -e --arg version "$version" '
      .dependencies["@facet-tools/design-tokens"] == $version' >/dev/null ||
      fail "@facet-tools/$package must depend on @facet-tools/design-tokens@$version"
  fi
done
