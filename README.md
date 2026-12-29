# MNIT 2002 Reunion page
Static site. Form and response Sheet are NOT touched.

## Update numbers
Run `python3 tools/build_data.py <sheet_export.json>` or edit `data.json` by hand.
Names: add "First L." only for people who agreed.
Commit to `main`. Site redeploys.

## Settings
`assets/config.js`: goal, deadline, links, email.

## Host (GitHub Pages)
Repo > Settings > Pages > Deploy from branch > main / (root).

## Alumni map (`map.html`, not linked from the main page)
- Names and cities: `data.json`. First introduction: `profiles.json`. Others: Firestore.
- `assets/firebase-config.js`: public web config. `null` = sign-in off.
- `firestore.rules`: paste in Firebase console > Firestore > Rules. A person edits only the profile linked to their Gmail. Admins edit all.
- `worker/linkedin.js`: LinkedIn sign-in, runs as its own Cloudflare Worker. Secrets LI_ID, LI_SECRET, SA_JSON live only in Cloudflare.
- Do not commit Gmail IDs or service account keys.
