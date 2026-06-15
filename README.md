# PR in vscode.dev

A tiny Chrome/Edge (Manifest V3) extension. Click the toolbar icon while
viewing a GitHub pull request and it opens that same PR in the
[vscode.dev](https://vscode.dev) PR review editor — powered by the built-in
**GitHub Pull Requests** extension.

There's no popup: the click *is* the whole interaction.

## What it does

On a page like `https://github.com/{owner}/{repo}/pull/{number}` (any sub-path
such as `/files` or `/commits` works too), clicking the icon opens:

```
https://vscode.dev/github/{owner}/{repo}/pull/{number}
```

The first time, vscode.dev will ask you to sign in to GitHub. If the active tab
isn't a GitHub PR, the icon briefly flashes a red `!` and does nothing.

## Install (load unpacked)

1. Open `chrome://extensions` (or `edge://extensions`).
2. Turn on **Developer mode**.
3. Click **Load unpacked** and select this folder (the one containing
   `manifest.json`).
4. Pin the extension so the icon is visible, open a GitHub PR, and click it.

## Options

Right-click the icon → **Options** (or use the extensions page):

- **Target** — `vscode.dev (web)` (default) or **Desktop VS Code**. The desktop
  option uses the `vscode://github.vscode-pull-request-github/checkout-pull-request?uri=…`
  handler, so VS Code with the GitHub Pull Requests extension must be installed.
- **Open in a new tab** — web target only; off navigates the current tab instead.

## Permissions

- `activeTab` — read the URL of the tab you're on, only when you click the icon.
  No broad "read your data on github.com" permission is requested.
- `storage` — remember your options.

## Limitations

- Handles `github.com` only — not GitHub Enterprise / self-hosted hosts (that
  would need an extra host and permission).
- The web route works best for repositories you can access once signed in.

## Files

| File | Purpose |
| --- | --- |
| `manifest.json` | MV3 manifest |
| `background.js` | Service worker: parses the PR URL and opens the target |
| `options.html` / `options.js` | Options UI |
| `icons/` | Toolbar icons (16/32/48/128) |
| `tools/make-icons.cjs` | Regenerates the icons (`node tools/make-icons.cjs`) |
