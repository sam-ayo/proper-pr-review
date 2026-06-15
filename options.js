// Loads and persists options to chrome.storage.sync. Auto-saves on change.

const DEFAULTS = { target: "web", newTab: true };

const statusEl = document.getElementById("status");
const newTabEl = document.getElementById("newTab");

function showSaved() {
  statusEl.classList.add("show");
  clearTimeout(showSaved._t);
  showSaved._t = setTimeout(() => statusEl.classList.remove("show"), 1200);
}

async function load() {
  const opts = { ...DEFAULTS, ...(await chrome.storage.sync.get(DEFAULTS)) };
  const radio = document.querySelector(`input[name="target"][value="${opts.target}"]`);
  if (radio) radio.checked = true;
  newTabEl.checked = !!opts.newTab;
}

async function save() {
  const target = document.querySelector('input[name="target"]:checked')?.value || DEFAULTS.target;
  await chrome.storage.sync.set({ target, newTab: newTabEl.checked });
  showSaved();
}

document.querySelectorAll('input[name="target"]').forEach((el) => el.addEventListener("change", save));
newTabEl.addEventListener("change", save);

load();
