#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
out="${1:-build}"
mkdir -p "$out"
out="$(cd "$out" && pwd)"
app="$out/Love Snake.app"
library="$out/snake.dylib"
if [ "${SKIP_LOVE_BUILD:-0}" != 1 ]; then
    lovec build game --release --emit cdylib -o "$library"
fi
dir="$app/Contents"
mkdir -p "$dir/MacOS" "$dir/Frameworks" "$dir/Resources/game"
cp mac/Info.plist "$dir/"
cp mac/AppIcon.icns "$dir/Resources/"
cp docs/*.svg docs/*.js docs/*.png docs/*.css docs/*.html docs/*.webmanifest "$dir/Resources/game/"
cp -R docs/vendor "$dir/Resources/game/"
cp "$library" "$dir/Frameworks/snake.dylib"
swiftc -target arm64-apple-macos13 -O -import-objc-header mac/arena.h mac/App.swift "$library" -Xlinker -rpath -Xlinker '@executable_path/../Frameworks' -o "$dir/MacOS/LoveSnake"
codesign --force --sign - "$dir/Frameworks/snake.dylib"
codesign --force --sign - "$app"
codesign --verify --deep --strict "$app"
ditto -c -k --sequesterRsrc --keepParent "$app" "$out/Love-Snake-macOS-arm64.zip"
