#!/bin/sh
# Order dependencies before their consumers.
current_release_packages='design-tokens ui stylelint-config eslint-plugin'
legacy_release_packages='design-tokens ui'
case ${FACET_RELEASE_PACKAGE_SET:-current} in
  current) release_packages=$current_release_packages ;;
  legacy) release_packages=$legacy_release_packages ;;
  *) echo 'Invalid FACET release package set.' >&2; exit 2 ;;
esac

release_packages_for_source() {
  if [ ! -e "$1/packages/stylelint-config/package.json" ] &&
    [ ! -e "$1/packages/eslint-plugin/package.json" ]; then
    FACET_RELEASE_PACKAGE_SET=legacy
    release_packages=$legacy_release_packages
  else
    FACET_RELEASE_PACKAGE_SET=current
    release_packages=$current_release_packages
  fi
  export FACET_RELEASE_PACKAGE_SET
}

release_checksums() {
  set --
  for package_name in $release_packages; do
    set -- "$@" "facet-tools-$package_name-$version.tgz"
  done
  sha256sum -- "$@"
}

release_download() {
  download_dir=$1
  shift
  for package_name in $release_packages; do
    set -- "$@" --pattern "facet-tools-$package_name-$version.tgz"
  done
  gh release download "$tag" --repo "$repo" --dir "$download_dir" "$@" --pattern checksums.txt
}
