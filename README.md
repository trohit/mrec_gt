# MNIT 2002 Reunion page

Static site. No build. Host: Cloudflare Pages (pages.dev).

## 1. Form: add opt-in
Form > add checkbox question: "Show my first name + last initial on the public page". One option: "Yes, show me".
No tick = counted in totals, name hidden.

## 2. Live data (Apps Script)
1. Form > Responses > Link to Sheets.
2. In the Sheet: Extensions > Apps Script. Paste `apps-script/Code.gs`.
3. Deploy > New deployment > Web app. Execute as: Me. Access: Anyone.
4. Copy the web app URL (ends `/exec`).
5. Open `/exec` in browser. Check JSON. If a column is wrong, set exact header text in `COL` in Code.gs, redeploy.
6. Paste URL in `assets/config.js` > `DATA_URL`.

Public JSON has only: totals, branch counts, "First L." of opted-in people.

## 3. Deploy
GitHub: new repo, push this folder to root.
Cloudflare > Workers & Pages > Create > Pages > Connect to Git > pick repo.
Build command: none. Output directory: `/` (root).
Every push auto-deploys. URL: `<project>.pages.dev`.

## 4. Edit
All settings in `assets/config.js`: goal, deadline, UPI, links, email.
Remove demo banner: set `DATA_URL`.
