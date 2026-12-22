// Carries ad tags (utm_ and click IDs) through the funnel and on to checkout.
const from = new URLSearchParams(location.search), keep = [...from].filter(([k]) => /^utm_|^(fbclid|ttclid|gclid)$/.test(k));
if (keep.length) for (const a of document.querySelectorAll('[data-buy],[data-no]')) {
  const u = new URL(a.href); for (const [k, v] of keep) if (!u.searchParams.has(k)) u.searchParams.set(k, v); a.href = u;
}
