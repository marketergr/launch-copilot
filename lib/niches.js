export const NICHES = {
  mmo: { label: 'Affiliate & MMO', audience: 'affiliate marketers who want a repeatable way to promote', task: 'getting a promotion out the door', tags: ['affiliatemarketing', 'onlinebusiness', 'digitalmarketing'],
    yes: ['You already promote offers or have picked a niche', 'You will put in a few hours to set it up', 'You want a process, not a shortcut'], no: ['You expect sales without traffic', 'You already own a tool that does this', 'You need results by this weekend'] },
  ai: { label: 'AI Tools', audience: 'creators and small businesses who want help producing content', task: 'turning ideas into finished content', tags: ['aitools', 'contentcreation', 'productivity'],
    yes: ['You make content every week', 'You are happy to edit what AI drafts', 'You want one tool for one clear job'], no: ['You want to publish AI output unread', 'Your current AI plan already covers it', 'You will not use it after week one'] },
  publishing: { label: 'KDP & Etsy', audience: 'people building a small catalogue of books or printables', task: 'getting new listings finished and published', tags: ['kdp', 'etsyseller', 'printables'],
    yes: ['You plan to publish more than one product', 'You will check listings against store rules', 'You enjoy design or research'], no: ['You want one book to carry everything', 'You dislike detail work', 'You have no time to write listings'] },
  software: { label: 'Software', audience: 'online business owners who want to save time on routine work', task: 'keeping up with repetitive marketing jobs', tags: ['software', 'marketingtools', 'smallbusiness'],
    yes: ['The job it does is already on your weekly list', 'You will finish setup in the first week', 'A one-time price suits you'], no: ['You already pay for something similar', 'You need deep integrations', 'You buy tools and never log in'] },
  local: { label: 'Local & Agency', audience: 'freelancers and agencies who serve local businesses', task: 'finding something useful to offer local clients', tags: ['localbusiness', 'agencylife', 'smallbusinessmarketing'],
    yes: ['You are willing to talk to business owners', 'You want a clear service to offer', 'You can support a client after the sale'], no: ['You want to avoid client contact', 'You have no plan to find clients', 'You expect the tool to sell for you'] },
};
export function nicheFrom(text) {
  const t = String(text || '').toLowerCase();
  if (/\b(kdp|etsy|printables?|kindle|low[- ]content|coloring|puzzle)\b/.test(t)) return 'publishing';
  if (/\b(local|offline|agency|google reviews?|gmb|google business)\b/.test(t)) return 'local';
  if (/\bai\b|\bgpt|chatgpt|artificial intelligence|\bprompts?\b/.test(t)) return 'ai';
  if (/software|saas|plugin|\bapp\b|video|seo|social media|ecommerce/.test(t)) return 'software';
  return 'mmo';
}
