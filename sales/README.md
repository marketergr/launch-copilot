# Sales funnel

Open `index.html` and click through. In preview, a button without a checkout link opens the next page.

| Order | Page | If they buy | If they decline |
|---|---|---|---|
| 1 | `index.html` (Core) | `vip.html` | |
| 2 | `vip.html` (bundle) | `thank-you.html` | `oto1.html` |
| 3 to 7 | `oto1.html` to `oto5.html` | next upgrade | its `-lite.html` page |
| after each | `oto1-lite.html` to `oto5-lite.html` | next upgrade | next upgrade |
| last | `thank-you.html` | | |

## Before you publish

1. `lib/config.js`: add the 12 checkout links. Prices come from here too.
2. `sales/src/settings.js`: add your name, address, support email, privacy and terms links, and the download link. Check the refund period.
3. Run `scripts/build-sales.sh`. It lists anything still missing. The yellow preview strip goes away when nothing is.
4. Upload the HTML files, `style.css`, `page.js` and the `img` folder together. Leave out `src` and this file.
5. In WarriorPlus, set each product's price, refund period and next page to match, then make a test purchase.

Optional in `settings.js`: your story, a demo video and real reviews. Each section stays hidden until you fill it in.
Upgrade page wording is in `sales/src/copy.js`. The main page wording is in `sales/src/build.mjs`.
