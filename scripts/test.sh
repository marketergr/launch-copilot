#!/bin/bash
# Runs the smoke test and package policy checks with Node, or macOS's built-in JavaScript engine if Node isn't installed.
set -euo pipefail
cd "$(dirname "$0")/.."
JSC=/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc
if command -v node >/dev/null; then node tests/smoke_test.mjs; elif [ -x "$JSC" ]; then out=$("$JSC" -m tests/smoke_test.mjs 2>&1) || true; echo "$out"; echo "$out" | grep -q ', 0 failed'; else echo "Install Node 18 or later to run the tests."; exit 1; fi
bad() { echo "FAIL  policy: $1"; exit 1; }
grep -q '<all_urls>' extension/manifest.json && bad '<all_urls> in manifest'
grep -REn '\beval\(|new Function\(' app lib extension --include='*.js' && bad 'dynamic code'
grep -REn '<script[^>]+src="https?:|import\(.https?:|from .https?:' app lib extension && bad 'remote code'
grep -En '<script>|\son[a-z]+="' app/app.html extension/popup.html && bad 'inline script in an extension page'
echo "ok    policy: no <all_urls>, dynamic code, remote code or inline scripts"
