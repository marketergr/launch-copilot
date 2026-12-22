// Fictional offers for demo mode. Dates are relative to today.
import { addDays, isoDate } from './util.js';
import { findRedFlags, enrichOffer } from './parser.js';
const S = [
  { name: 'ListingLens', vendor: 'Dana Whitlock', in: 6, launchTime: '11:00', price: 27, commission: 50, niche: 'publishing', network: 'WarriorPlus', hasDemo: true, refundDays: 30, vendorLaunches: 7, featured: false,
    otos: [{ name: 'OTO 1: Unlimited Listings', price: 37 }, { name: 'OTO 2: Template Vault', price: 27 }, { name: 'OTO 3: Agency License', price: 67 }],
    description: 'ListingLens checks your Etsy and KDP listings against a 20-point list and shows you what to fix. It reviews titles, images and descriptions, then saves a report you can work through. Works with one store on the front end.' },
  { name: 'ClipRelay AI', vendor: 'Marcus Oyelaran', in: 9, launchTime: '10:00', price: 37, commission: 50, niche: 'ai', network: 'JVZoo', hasDemo: false, refundDays: 14, vendorLaunches: 1, featured: true,
    otos: [{ name: 'OTO 1: Pro', price: 67 }, { name: 'OTO 2: DFY Clips', price: 97 }, { name: 'OTO 3: Agency', price: 197 }, { name: 'OTO 4: Reseller', price: 297 }],
    description: 'ClipRelay AI turns one long video into short clips with captions. Upload a file, pick the moments you like and export for each platform. Get content on full autopilot with no skills needed. World\'s first clip relay engine.' },
  { name: 'ProfitStorm Vault', vendor: 'TK Launches', in: 3, launchTime: '09:00', price: 17, commission: 100, niche: 'mmo', network: 'WarriorPlus', hasDemo: false, refundDays: null, vendorLaunches: null, featured: false,
    otos: [{ name: 'OTO 1: Turbo', price: 97 }, { name: 'OTO 2: Limitless', price: 197 }, { name: 'OTO 3: Done For You', price: 497 }],
    description: 'Make $500 per day with our secret system while you sleep. Guaranteed results or we pay you. No experience needed. Only 50 copies left.' },
];
export function sampleOffers(today = isoDate(new Date())) {
  return S.map(({ in: d, ...s }) => { const o = { otos: [], jvUrl: '', salesUrl: '', affRequestUrl: '', sourceUrl: '', usedIt: false, affiliateLink: '', parsed: true, sample: true, ...s, id: 'sample-' + s.name, launchDate: addDays(today, d) }; return enrichOffer({ ...o, redFlags: findRedFlags(o) }); });
}
