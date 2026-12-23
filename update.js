// Offers the latest version when the site has been updated since this page was loaded.
// tools/build.mjs stamps each published page and writes version.json; a local copy says "dev" and never checks.
const mine = document.querySelector('meta[name="version"]').content;
const EVERY = 5 * 60 * 1000;
let offered = false;

async function check() {
  if (offered || document.hidden) return;
  try {
    const res = await fetch(`version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (res.ok && (await res.json()).version !== mine) offer();
  } catch { /* offline: try again later */ }
}

function offer() {
  if (offered) return;
  offered = true;
  const bar = document.createElement('div');
  bar.className = 'update';
  bar.setAttribute('role', 'status');
  bar.innerHTML = '<span>A new version of the game is ready.</span><button type="button">Update now</button>';
  bar.querySelector('button').addEventListener('click', async (e) => {
    e.target.disabled = true;
    e.target.textContent = 'Updating...';
    // Replace the browser's saved page first; it then asks for the newly stamped files.
    try { await fetch(location.href, { cache: 'reload' }); } catch { /* reload anyway */ }
    location.reload();
  });
  document.body.prepend(bar);
}

if (mine !== 'dev') {
  check();
  setInterval(check, EVERY);
  document.addEventListener('visibilitychange', check);
}
