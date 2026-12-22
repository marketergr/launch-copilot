#!/bin/bash
# Builds every page in sales/ from sales/src and the prices and links in lib/config.js.
set -e; cd "$(dirname "$0")/.."
if command -v node >/dev/null; then RUN=(node --import 'data:text/javascript,globalThis.print=console.log'); else RUN=(/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m); fi
"${RUN[@]}" sales/src/build.mjs | ruby -E UTF-8:UTF-8 -rcgi -e '
size = Hash.new { |h, f| o = `sips -g pixelWidth -g pixelHeight "sales/#{f}"`; h[f] = [o[/Width: (\d+)/, 1], o[/Height: (\d+)/, 1]] }
post = CGI.escapeHTML(File.read("sales/src/sample-post.txt").strip)
pages, missing = STDIN.read.split("@@MISSING\n")
pages.split(/^@@FILE /).drop(1).each { |x| name, html = x.split("\n", 2)
  html = html.sub("{{POST}}") { post }.gsub(/<img src="(img\/[^"]+)"/) { src = $1; w, h = size[src]; %(<img src="#{src}" width="#{w}" height="#{h}") }
  File.write("sales/#{name}", html) }
puts "Built #{Dir["sales/*.html"].size} pages in sales/"; puts "Still to add:", missing.lines.map { |l| "  - #{l}" } unless missing.to_s.strip.empty?'
