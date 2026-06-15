// PR in vscode.dev — clicking the toolbar icon opens the active GitHub PR
// in the vscode.dev PR review editor (or desktop VS Code, per options).

const DEFAULTS = { target: "web", newTab: true };

// Parse a GitHub pull-request URL into { owner, repo, number }, or null.
// Tolerates trailing paths/hashes like /files, /commits, #discussion_r123.
function parsePr(rawUrl) {
  let u;
  try {
    u = new URL(rawUrl);
  } catch {
    return null;
  }
  if (u.hostname !== "github.com") return null;
  const m = u.pathname.match(/^\/([^/]+)\/([^/]+)\/pull\/(\d+)(?:\/|$)/);
  if (!m) return null;
  return { owner: m[1], repo: m[2], number: m[3] };
}

function webUrl({ owner, repo, number }) {
  return `https://vscode.dev/github/${owner}/${repo}/pull/${number}`;
}

function desktopUrl({ owner, repo, number }) {
  const gh = `https://github.com/${owner}/${repo}/pull/${number}`;
  // URI handler registered by the built-in GitHub Pull Requests extension.
  return `vscode://github.vscode-pull-request-github/checkout-pull-request?uri=${encodeURIComponent(gh)}`;
}

// Briefly show a red "!" on the icon when the current tab isn't a PR.
async function flashError(tabId) {
  try {
    await chrome.action.setBadgeBackgroundColor({ color: "#D13438" });
    await chrome.action.setBadgeText({ tabId, text: "!" });
    setTimeout(() => chrome.action.setBadgeText({ tabId, text: "" }).catch(() => {}), 1500);
  } catch {
    /* badge is best-effort */
  }
}

chrome.action.onClicked.addListener(async (tab) => {
  const pr = parsePr(tab && tab.url ? tab.url : "");
  if (!pr) {
    if (tab && tab.id != null) flashError(tab.id);
    return;
  }

  const opts = { ...DEFAULTS, ...(await chrome.storage.sync.get(DEFAULTS)) };

  if (opts.target === "desktop") {
    // Hand off to the OS protocol handler; the browser shows the
    // "Open Visual Studio Code?" prompt and the helper tab closes itself.
    chrome.tabs.create({ url: desktopUrl(pr) });
    return;
  }

  const url = webUrl(pr);
  if (opts.newTab) {
    chrome.tabs.create({ url, index: tab.index + 1 });
  } else {
    chrome.tabs.update(tab.id, { url });
  }
});
