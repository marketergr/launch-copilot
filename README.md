# Launch Copilot

A Chrome extension and full-tab workspace that turn a MunchEye, WarriorPlus or JVZoo launch into an affiliate kit: approval note, posts, cards, bonus page and email. It has no dependencies and no build tools.

## Try it

**In a browser:** serve this folder and open `/app/app.html`. On a Mac:

```bash
ruby -run -e httpd . -p 8765 -b 127.0.0.1
```

**As an extension:** run `scripts/build.sh`, open `chrome://extensions`, turn on Developer mode, choose **Load unpacked** and pick `dist/extension`.

Switch tiers under **Settings > Demo: switch tiers**.

## Before you sell it

1. `lib/config.js`: add WarriorPlus item numbers, checkout links, video links and your license server URL. Set `regular` prices only if they're real.
2. Deploy the license server (below) and set your WarriorPlus IPN URL to `https://your-server/api/wplus-ipn`.
3. Build with `scripts/build.sh --release`. This removes the tier switcher. Upload `dist/launch-copilot-extension.zip` to the Chrome Web Store.

## License server

```bash
WP_SECURITY_KEY=your-key DATA_FILE=./licenses.json PORT=8080 node server/node.mjs
```

Needs Node 18 or later, behind HTTPS. `server/license-core.js` has no runtime dependencies, so it can be reused on Supabase or Workers with a different store. Buyers activate with their checkout email and the sale ID on their receipt. Refunds and disputes remove access at the app's next weekly check.

Entitlements are checked in the browser, so a determined person can bypass them, as with any extension.

## Test

```bash
scripts/test.sh
```

Uses Node if it's installed, otherwise the JavaScript engine built into macOS.

## Layout

- `lib/`: parser, scorer, copy engine, cards, bonus page, entitlements, ZIP. No DOM or Chrome APIs.
- `app/`: the workspace.
- `extension/`: manifest, popup, page button, service worker.
- `server/`: WarriorPlus IPN and license checks.
- `tests/`: smoke test and fixtures.
