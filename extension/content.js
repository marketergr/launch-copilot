// Floating button on MunchEye, WarriorPlus and JVZoo. Reads the page only when clicked.
(() => {
  if (window.top !== window || document.getElementById('launch-copilot-grab')) return;
  const host = document.createElement('div'); host.id = 'launch-copilot-grab'; host.style.cssText = 'position:fixed;right:18px;bottom:18px;z-index:2147483646';
  const root = host.attachShadow({ mode: 'closed' }), style = document.createElement('style');
  style.textContent = 'div{display:flex;background:#1d4ed8;border-radius:10px;overflow:hidden;box-shadow:0 4px 16px rgba(15,23,42,.25)}button{all:unset;cursor:pointer;color:#fff;font:600 15px system-ui,sans-serif;padding:12px 16px}button:hover{background:#1e40af}button:focus-visible{outline:3px solid #fff;outline-offset:-5px}.x{padding:12px;border-left:1px solid rgba(255,255,255,.3)}';
  const box = document.createElement('div'), go = document.createElement('button'), x = document.createElement('button');
  go.textContent = 'Send to Launch Wave →'; x.textContent = '×'; x.className = 'x'; x.setAttribute('aria-label', 'Hide Launch Copilot button');
  go.onclick = async () => {
    go.textContent = 'Reading page…';
    try { const r = await chrome.runtime.sendMessage({ type: 'grab', html: document.documentElement.outerHTML, url: location.href }); go.textContent = r?.ok ? 'Sent ✓' : r?.error || 'Couldn’t read this page'; }
    catch { go.textContent = 'Reload the page and try again'; }
    setTimeout(() => { go.textContent = 'Send to Launch Wave →'; }, 3000);
  };
  x.onclick = () => host.remove(); box.append(go, x); root.append(style, box); document.documentElement.append(host);
})();
