// Everything about you and your funnel. Prices and checkout links live in lib/config.js.
// After a change, run: scripts/build-sales.sh
export const SELLER = {
  name: '',          // your name or business name, shown in the footer
  address: '',       // business address, shown in the footer
  support: '',       // support email, shown in the guarantee, FAQ and footer
  privacyUrl: '', termsUrl: '',
  download: '',      // where buyers get launch-copilot-extension.zip (used on thank-you.html)
  photo: '',         // e.g. 'img/me.webp'
  story: [],         // 3 to 5 short paragraphs in your own words. The section stays hidden while empty.
};
export const REFUND_DAYS = 30;  // must match the refund period you set on WarriorPlus
export const DEMO_VIDEO = '';   // https:// embed link for the main page. Hidden while empty.
// Real buyers only, with permission: { quote: '', name: '', detail: '' }. Hidden while empty.
export const REVIEWS = [];
// If WarriorPlus gives you a "no thanks" link for a page, paste it here. Otherwise the page goes to the next one.
export const DECLINE = { vip: '', oto1: '', oto1_lite: '', oto2: '', oto2_lite: '', oto3: '', oto3_lite: '', oto4: '', oto4_lite: '', oto5: '', oto5_lite: '' };
