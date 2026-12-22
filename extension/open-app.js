// Reuse the open workspace tab if there is one, so two copies never edit the same data.
export async function openApp() {
  const url = chrome.runtime.getURL('app/app.html'), [tab] = (await chrome.runtime.getContexts({ contextTypes: ['TAB'] })).filter(c => c.documentUrl?.startsWith(url));
  if (tab) { await chrome.tabs.update(tab.tabId, { active: true }); await chrome.windows.update(tab.windowId, { focused: true }); } else await chrome.tabs.create({ url });
}
export async function sendOffer(offer) { await chrome.storage.local.set({ pendingOffer: { ...offer, grabbed: Date.now() } }); await openApp(); }
