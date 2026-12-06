#!/bin/sh
# Stage the verified tarballs for npm approval through trusted publishing.
set -eu

fail() { printf 'release-npm-publish: %s\n' "$*" >&2; exit 2; }
[ "$#" -ge 2 ] && [ "$#" -le 3 ] || fail 'usage: release-npm-publish.sh VERSION DIST [SOURCE]'
here=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
version=$1
. "$here/release-packages.sh"
if [ "$#" -eq 3 ]; then release_packages_for_source "$3"; fi
sh "$here/release-assets-check.sh" "$version" "$2"
cd -- "$2"
scratch=$(mktemp -d)
trap 'rm -rf -- "$scratch"' EXIT
trap 'exit 2' HUP INT TERM
err="$scratch/npm-error"
registry=https://registry.npmjs.org
pending=""
# Check all registry versions before staging any package.
for name in $release_packages; do
  package="@facet-tools/$name@$version"
  tarball="./facet-tools-$name-$version.tgz"
  openssl dgst -sha512 -binary -out "$scratch/digest" "$tarball" ||
    fail "cannot compute integrity for $package"
  digest=$(openssl base64 -A -in "$scratch/digest") || fail "cannot encode integrity for $package"
  if found=$(npm view "$package" dist.integrity --registry "$registry" 2>"$err"); then
    [ "$found" = "sha512-$digest" ] || fail "$package is published with different or missing integrity"
    echo "release-npm-publish: $package is already published with this tarball; skipped"
  elif grep -Fxq 'npm error code E404' "$err"; then
    pending="$pending $name"
  else
    fail "cannot query $package: $(cat "$err")"
  fi
done

# Candidates through the first stable version use latest, as do stable releases.
case "$version" in
  0.0.*-*|0.1.0-*) tag=latest ;;
  *-*) tag=next ;;
  *) tag=latest ;;
esac
# Stage dependencies first so they can be approved before their consumers.
for name in $pending; do
  package="@facet-tools/$name@$version"
  tarball="./facet-tools-$name-$version.tgz"
  if npm stage publish "$tarball" --access public --provenance --tag "$tag" --registry "$registry" 2>"$err"; then
    cat "$err" >&2
    echo "release-npm-publish: $package staged with dist-tag $tag, awaiting approval on npmjs.com"
  elif grep -Fxq 'npm error code E409' "$err" && grep -Fq 'Cannot publish over previously staged version' "$err"; then
    echo "release-npm-publish: $package staged earlier, tag fixed at staging; awaiting approval on npmjs.com"
  else
    fail "cannot stage $package: $(cat "$err")"
  fi
done
