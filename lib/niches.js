// `audience` is only set where the wording that triggers the niche also says who it's for. Blank means the app asks.
export const NICHES = {
  general: { label: 'Other / not sure', audience: '', task: '', tags: ['newlaunch', 'productreview', 'onlinebusiness'],
    yes: ['The job it does is already on your list', 'You will start using it in the first week', 'The main product is useful to you without upgrades'], no: ['You already own something that does this', 'You tend to buy things and never open them', 'You are counting on quick results'] },
  mmo: { label: 'Affiliate & MMO', audience: 'affiliate marketers who want a repeatable way to promote', task: 'getting a promotion out the door', tags: ['affiliatemarketing', 'onlinebusiness', 'digitalmarketing'],
    yes: ['You already promote offers or have picked a niche', 'You will put in a few hours to set it up', 'You want a process, not a shortcut'], no: ['You expect sales without traffic', 'You already own a tool that does this', 'You need results by this weekend'] },
  ai: { label: 'AI Tools', audience: 'creators and small businesses who want help producing content', task: 'turning ideas into finished content', tags: ['aitools', 'contentcreation', 'productivity'],
    yes: ['You make content every week', 'You are happy to edit what AI drafts', 'You want one tool for one clear job'], no: ['You want to publish AI output unread', 'Your current AI plan already covers it', 'You will not use it after week one'] },
  publishing: { label: 'KDP & Etsy', audience: 'people building a small catalogue of books or printables', task: 'getting new listings finished and published', tags: ['kdp', 'etsyseller', 'printables'],
    yes: ['You plan to publish more than one product', 'You will check listings against store rules', 'You enjoy design or research'], no: ['You want one book to carry everything', 'You dislike detail work', 'You have no time to write listings'] },
  software: { label: 'Software', audience: '', task: '', tags: ['software', 'marketingtools', 'smallbusiness'],
    yes: ['The job it does is already on your weekly list', 'You will finish setup in the first week', 'You will use it more than once'], no: ['You already pay for something similar', 'You need deep integrations', 'You buy tools and never log in'] },
  local: { label: 'Local & Agency', audience: '', task: 'finding something useful to offer local clients', tags: ['localbusiness', 'agencylife', 'smallbusinessmarketing'],
    yes: ['You are willing to talk to business owners', 'You want a clear service to offer', 'You can support a client after the sale'], no: ['You want to avoid client contact', 'You have no plan to find clients', 'You expect the tool to sell for you'] },
};
export function nicheFrom(text) {
  const t = String(text || '').toLowerCase();
  if (/\b(kdp|etsy|printables?|kindle|low[- ]content|coloring|puzzle)\b/.test(t)) return 'publishing';
  if (/\b(local (?:business(?:es)?|clients?|companies|seo|marketing|stores?|shops?)|agencies|agency owners?|google reviews?|gmb|google business)\b/.test(t)) return 'local';
  const makes = /\b(content|videos?|images?|articles?|blogs?|ebooks?|captions?|thumbnails?|reels?|voice-?overs?|podcasts?|clips?|social posts?)\b/.test(t);
  if (makes && /\bai\b|\bgpt|chatgpt|artificial intelligence/.test(t)) return 'ai';
  if (/\baffiliate market(?:ing|ers?)\b|\bemail list\b|\blist building\b/.test(t)) return 'mmo';
  if (/\b(software|saas|plugin|app|apps)\b/.test(t)) return 'software';
  return 'general'; // a neutral kit beats a confident wrong guess
}
