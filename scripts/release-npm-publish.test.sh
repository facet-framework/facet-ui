#!/bin/sh
# Simulate npm responses without registry credentials or network writes.
set -eu
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
trap 'exit 1' HUP INT TERM
export TMPDIR="$work" FIXTURE="$work" PATH="$work/bin:$PATH"
mkdir "$work/bin" "$work/package" "$work/dist"
cd "$work"

cat > "$work/bin/npm" <<'MOCK'
#!/bin/sh
set -eu
case "$1 $2" in
  "view @facet-tools/design-tokens@$VERSION"|"view @facet-tools/ui@$VERSION"|"view @facet-tools/stylelint-config@$VERSION"|"view @facet-tools/eslint-plugin@$VERSION")
    [ "$# $3 $4 $5" = "5 dist.integrity --registry https://registry.npmjs.org" ]
    name=${2#@facet-tools/}
    name=${name%@*}
    case "$STATE" in
      published) cat "$FIXTURE/integrity-$name" ;;
      dependency-published)
        if [ "$name" = design-tokens ]; then
          cat "$FIXTURE/integrity-$name"
        else
          echo 'npm error code E404' >&2
          exit 1
        fi
        ;;
      ui-different)
        if [ "$name" = ui ]; then
          echo 'sha512-different'
        else
          echo 'npm error code E404' >&2
          exit 1
        fi
        ;;
      different) echo 'sha512-different' ;;
      empty) exit 0 ;;
      offline) echo 'npm error code E503' >&2; exit 1 ;;
      *) echo 'npm error code E404' >&2; exit 1 ;;
    esac
    ;;
  'stage publish')
    case "$3" in
      "./facet-tools-design-tokens-$VERSION.tgz") name=design-tokens ;;
      "./facet-tools-ui-$VERSION.tgz") name=ui ;;
      "./facet-tools-stylelint-config-$VERSION.tgz") name=stylelint-config ;;
      "./facet-tools-eslint-plugin-$VERSION.tgz") name=eslint-plugin ;;
      *) exit 70 ;;
    esac
    [ "$# $4 $5 $6 $7 $8 $9 ${10}" = "10 --access public --provenance --tag $DIST_TAG --registry https://registry.npmjs.org" ]
    printf '%s %s\n' "$name" "$DIST_TAG" >> "$FIXTURE/stages"
    case "$STATE" in
      missing|dependency-published) ;;
      pending) printf 'npm error code E409\nnpm error Cannot publish over previously staged version\n' >&2; exit 1 ;;
      conflict) printf 'npm error code E409\nnpm error Other conflict\n' >&2; exit 1 ;;
      *) exit 70 ;;
    esac
    ;;
  *) exit 70 ;;
esac
MOCK
chmod +x "$work/bin/npm"

fixture() {
  export VERSION=$1 DIST_TAG=$2
  rm -f -- stages
  dependency=${3:-$VERSION}
  tokens_version=${4:-$VERSION}
  tokens="facet-tools-design-tokens-$VERSION.tgz"
  ui="facet-tools-ui-$VERSION.tgz"
  printf '{"name":"@facet-tools/design-tokens","version":"%s"}\n' "$tokens_version" > package/package.json
  tar -czf "dist/$tokens" package/package.json
  printf '{"name":"@facet-tools/ui","version":"%s","dependencies":{"@facet-tools/design-tokens":"%s"}}\n' "$VERSION" "$dependency" > package/package.json
  tar -czf "dist/$ui" package/package.json
  for name in stylelint-config eslint-plugin; do
    jq -n --arg name "@facet-tools/$name" --arg version "$VERSION" '
      {name:$name, version:$version}
      + if $name == "@facet-tools/stylelint-config" then
        {dependencies:{"@facet-tools/design-tokens":$version}}
      else {} end' > package/package.json
    tar -czf "dist/facet-tools-$name-$VERSION.tgz" package/package.json
  done
  (cd dist && sha256sum -- "$tokens" "$ui" "facet-tools-stylelint-config-$VERSION.tgz" "facet-tools-eslint-plugin-$VERSION.tgz" > checksums.txt)
  for name in design-tokens ui stylelint-config eslint-plugin; do
    hash=$(openssl dgst -sha512 -binary "dist/facet-tools-$name-$VERSION.tgz" | openssl base64 -A)
    printf 'sha512-%s\n' "$hash" > "integrity-$name"
  done
}

expect() {
  export STATE=$1
  code=$2 message=$3
  result=0
  sh "$root/scripts/release-npm-publish.sh" "$VERSION" dist > outcome 2>&1 || result=$?
  if [ "$result" -ne "$code" ] || ! grep -Fq "$message" outcome; then
    cat outcome >&2
    printf 'Expected exit %s and message: %s\n' "$code" "$message" >&2
    exit 1
  fi
}

fixture 0.1.0-rc.3 latest
expect published 0 'already published with this tarball; skipped'
expect different 2 'different or missing integrity'
expect ui-different 2 'different or missing integrity'
expect empty 2 'different or missing integrity'
expect offline 2 'cannot query'
[ ! -e stages ]
expect missing 0 'staged with dist-tag latest'
[ "$(cat stages)" = "$(printf 'design-tokens latest\nui latest\nstylelint-config latest\neslint-plugin latest')" ]
rm stages
expect dependency-published 0 'already published with this tarball; skipped'
[ "$(cat stages)" = "$(printf 'ui latest\nstylelint-config latest\neslint-plugin latest')" ]
expect pending 0 'awaiting approval on npmjs.com'
expect conflict 2 'cannot stage'
fixture 0.0.9-rc.1 latest
expect missing 0 'staged with dist-tag latest'
fixture 0.1.0 latest
expect missing 0 'staged with dist-tag latest'
fixture 0.1.1-rc.1 next
expect missing 0 'staged with dist-tag next'
fixture 1.0.0 latest
expect missing 0 'staged with dist-tag latest'
fixture 1.0.0 latest 'workspace:*'
expect missing 2 'workspace: protocol in packed manifest'
fixture 1.0.0 latest 0.1.0
expect missing 2 '@facet-tools/ui must depend on @facet-tools/design-tokens@1.0.0'
fixture 1.0.0 latest 1.0.0 0.1.0
expect missing 2 'tarball manifest does not describe @facet-tools/design-tokens@1.0.0'
fixture 1.0.0 latest
printf 'tampered\n' >> "dist/$tokens"
expect missing 2 'checksum does not match'
[ ! -e stages ]
echo 'OK: npm dist-tags, dependency order, integrity, conflicts and approval status'
