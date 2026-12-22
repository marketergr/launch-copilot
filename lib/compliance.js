// Red flags found on vendor pages, and the rules our own copy has to pass.
const INCOME = [
  /\$\s?\d[\d,.]*\s*k?\+?\s*(?:(?:per|a|an|every|each)\s+|\/\s*)(?:single\s+)?(?:day|week|month|hour|year|daily)\b/i,
  /\$\s?\d[\d,.]*\s*k?\+?\s*(?:daily|weekly|monthly)\b/i,
  /\b(?:earn(?:s|ed|ing)?|mak(?:e|es|ing)|made|bank(?:s|ed|ing)?|pocket(?:s|ed|ing)?|rak(?:e|ing) in|profit(?:s|ed)?)\s+(?:me\s+|you\s+|us\s+|over\s+|up to\s+|an extra\s+|at least\s+)*\$\s?\d/i,
  /\b(?:five|six|seven|eight|[5-8])[- ]figures?\b/i,
  /\b(?:quit your (?:day )?job|financial freedom|get rich)\b/i,
];
const GUARANTEE = [/\bguarante(?:e|ed|es)\s+(?:you\s+)?(?:\w+\s+)?(?:income|results?|sales|commissions?|profits?|traffic|rankings?|earnings|success)\b/i, /\b(?:income|results?|sales|commissions?|profits?|earnings|success)\s+(?:is|are)?\s*guaranteed\b/i, /\brisk[- ]free (?:income|profits?|money)\b/i, /\b(?:can'?t|cannot) (?:fail|lose)\b/i];
const TESTIMONIAL = [/\b(?:my|our) (?:students?|customers?|clients?|subscribers?) (?:are|is|have|has|made|earned|saw|report)/i, /\b\d[\d,]*\+? (?:happy|satisfied) (?:customers?|users?|students?)/i, /["“][^"”]{12,}["”]\s*[-–—]\s*[A-Z][a-z]+/];

export const FLAG_RULES = [
  { id: 'income', label: 'Income claim', severity: 'high', re: INCOME },
  { id: 'guarantee', label: 'Guaranteed results', severity: 'high', re: GUARANTEE },
  { id: 'effortless', label: '"No work" promise', severity: 'med', re: [/\b(?:push[- ]button|(?:on|full|complete|total) auto-?pilot|zero (?:work|effort)|no work|while (?:you|they) sleep|passive income|(?:sells?|publish(?:es)?|earns?|works?)(?: \w+){0,3} for you|automatically to (?:drive|generate|make)[^.]{0,30}sales|self[- ]running|hands[- ]free (?:income|profits?|commissions?))\b/i] },
  { id: 'loophole', label: 'Secret or loophole pitch', severity: 'med', re: [/\b(?:loophole|secret (?:method|system|hack|formula|traffic)|underground|exploit(?:s|ing)? (?:a|this|the))\b/i] },
  { id: 'novelty', label: '"World\'s first" claim', severity: 'low', re: [/\b(?:world'?s (?:first|only)|never[- ](?:before|ever)[- ]seen|never ever seen|first[- ]to[- ]market|revolutionary|game[- ]chang(?:er|ing)|\w+ killer)\b/i] },
  { id: 'scarcity', label: 'Pressure scarcity', severity: 'low', re: [/\bonly \d+ (?:copies|spots|licen[cs]es)\b/i, /\bprice (?:doubles|rises|goes up) (?:every|with|in|any)\b/i] },
  { id: 'nowork', label: '"No skills needed" pitch', severity: 'low', re: [/\bno (?:experience|skills?|tech(?:nical)? skills?)(?: (?:needed|required|or \w+))?\b/i] },
];
const firstMatch = (text, res) => { for (const re of res) { const m = text.match(re); if (m) { const i = Math.max(0, m.index - 30); return text.slice(i, m.index + m[0].length + 30).replace(/\s+/g, ' ').trim(); } } return ''; };

export function textFlags(text) {
  return FLAG_RULES.map(r => ({ id: r.id, label: r.label, severity: r.severity, evidence: firstMatch(text || '', r.re) })).filter(f => f.evidence);
}
export function lintCopy(text) {
  return [['income', 'Income claim', INCOME], ['guarantee', 'Guaranteed-results claim', GUARANTEE], ['testimonial', 'Looks like a testimonial or customer claim', TESTIMONIAL]]
    .map(([id, label, re]) => ({ id, label, evidence: firstMatch(text || '', re) })).filter(f => f.evidence);
}
// Drop any vendor sentence that trips a rule, so hype never reaches our copy.
export function cleanVendorText(text) {
  return String(text || '').replace(/\s+/g, ' ').split(/(?<=[.!?])\s+/).filter(s => s && !textFlags(s).length && !lintCopy(s).length).join(' ');
}
export const DEFAULT_DISCLOSURE = 'Affiliate disclosure: the links here are affiliate links. If you buy through them I may earn a commission, at no extra cost to you. Results vary and depend on your own work.';
export const hasDisclosure = t => /affiliate (?:link|disclosure|commission)|may earn a commission|commission if you buy/i.test(t || '');
export const withDisclosure = (t, d) => hasDisclosure(t) ? t : `${String(t).trim()}\n\n${hasDisclosure(d) ? d.trim() : DEFAULT_DISCLOSURE}`;
