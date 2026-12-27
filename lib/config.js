// The one file to edit before you sell: prices, WarriorPlus IDs, checkout links, videos.

// Demo build: lets you switch tiers in Settings without a license.
// scripts/build.sh --release flips this to false in the packaged copy.
export const DEMO_BUILD = true;

export const APP_NAME = 'Launch Copilot';
export const VERSION = '1.0.0';

// Base URL of your deployed license server (see server/), e.g. 'https://license.example.com'
export const LICENSE_API = '';

// Query parameter used to pre-fill the buyer's email at checkout. Set to '' to switch off.
export const CHECKOUT_EMAIL_PARAM = 'email';

// wpItem = the WP_ITEM_NUMBER WarriorPlus sends in its IPN.
// regular = a genuine former/later price, shown struck through. Leave null if there isn't one.
export const PRODUCTS = [
  { id: 'fe', name: 'Launch Copilot Core', price: 17, regular: 27, wpItem: '', checkout: '',
    bullets: ['1-click page grabber', '5-point trust scorecard', '5 Launch Waves a month', '4-touch promo sequence', 'Cards, bonus page and ZIP export'] },
  { id: 'oto1', name: 'Unlimited + Pro Calendar', price: 37, regular: null, wpItem: '', checkout: '',
    tagline: 'Promote as many launches as you like, and see them all on one schedule.',
    bullets: ['Unlimited Launch Waves, no monthly cap', 'Unlimited Brand Profiles', 'Clone any wave in one click', '30-day drag-and-drop launch calendar', 'One-click archive of every finished kit'],
    lite: { id: 'oto1_lite', name: 'Unlimited Lite', price: 27, wpItem: '', checkout: '', note: '25 waves a month and 3 Brand Profiles' } },
  { id: 'oto2', name: 'DFY Templates & Branding Pro', price: 27, regular: null, wpItem: '', checkout: '',
    tagline: 'Your colors, logo and domain on every card and bonus page.',
    bullets: ['30 more card templates across 5 niches', '10 premium bonus page themes', 'Auto-branding: colors, logo and domain', 'Upload backgrounds and bonus mockups (500 MB)', 'Build your own Template Groups'],
    lite: { id: 'oto2_lite', name: 'Starter Pack', price: 19, wpItem: '', checkout: '', note: '15 extra card templates' } },
  { id: 'oto3', name: 'Launch Radar & Trend Spy', price: 37, regular: null, wpItem: '', checkout: '', badge: 'NEW',
    tagline: 'See what is launching next, already scored.',
    bullets: ['Upcoming launch feed from MunchEye', 'Filter by date, niche, price, commission and score', '7 launch stage badges', 'Auto-Launch: builds the kit straight from the radar', 'Weekly Top 3 digest to grow your own list'],
    lite: { id: 'oto3_lite', name: 'Weekly Radar', price: 27, wpItem: '', checkout: '', note: 'Feed and weekly digest, without Auto-Launch' } },
  { id: 'oto4', name: 'AI Generation Pro & Video Scripts', price: 37, regular: null, wpItem: '', checkout: '', badge: 'MOST POPULAR',
    tagline: 'Copy that sounds like you, plus scripts and follow-up emails.',
    bullets: ['AI rewrites with your own OpenAI, Claude or Gemini key', 'Voice DNA: rewrites follow your writing sample', '30–60 second video review scripts', '5-day email follow-up sequence', 'Hook Multiplier: 10 hooks per launch'],
    lite: { id: 'oto4_lite', name: 'BYOK Only', price: 27, wpItem: '', checkout: '', note: 'AI rewrites with your own key' } },
  { id: 'oto5', name: 'Agency & Commercial License', price: 67, regular: null, wpItem: '', checkout: '',
    tagline: 'Run launches for clients and charge for it.',
    bullets: ['Unlimited client workspaces', 'Separate brands, domains and exports per client', 'White-label bonus pages', 'Agency kit: service menu, proposal and onboarding', 'Commercial license for client work'],
    lite: { id: 'oto5_lite', name: '10-Client Pack', price: 47, wpItem: '', checkout: '', note: 'Everything above for up to 10 clients' } },
];

export const VIP = { id: 'vip', name: 'VIP Bundle', price: 97, regular: null, wpItem: '', checkout: '' };

// Paste an https:// video link per screen. While a link is empty, the help bar opens the written guide.
export const VIDEOS = {
  waves: '', create: '', wave: '', radar: '', templates: '', groups: '', brands: '', hooks: '',
  settings: '', upgrade: '', training: '', bonuses: '', backup: '', calendar: '', clients: '',
};
