#!/usr/bin/env python3
"""Build data.json from Drive read_file_content JSON of the response sheet.
Usage: build_data.py <sheet.csv | saved_tool_result.json> [out=data.json]
Booking = attending answer starts with "Definitely In". Heads = self + spouse + kids.
Only branch, full name, counts leave the sheet. No phone/email/payment proof."""
import json, re, sys, datetime
src = sys.argv[1]; out = sys.argv[2] if len(sys.argv) > 2 else "data.json"
if src.lower().endswith(".csv"):
    import csv
    rows = [[c.strip() for c in r] for r in csv.reader(open(src, encoding="utf-8-sig"))]
else:
    t = json.load(open(src))["fileContent"]
    rows = [[c.strip() for c in l.strip().strip("|").split("|")] for l in t.splitlines()
            if l.startswith("|") and not re.match(r"^\|\s*:?-", l)]
rows = [r for r in rows if any(r)]
H = rows[0]; rows = rows[1:]
ix = lambda pat: next(i for i, h in enumerate(H) if re.search(pat, h, re.I))
iN, iB, iA = ix(r"^full name"), ix(r"^branch"), ix(r"attending the silver")
iS, iK1, iK2, iP = ix(r"spouse attending"), ix(r"kids under"), ix(r"kids 12"), 0
iO = ix(r"preferred stay")
fam = single = dbl = loc = 0  # rooms: family=1, solo single=1, solo double=2 share 1, local=0
def branch(s):
    s = s.lower()
    for k, n in (("comput", "CS"), ("electronic", "ECE"), ("mech", "Mechanical"), ("electrical", "Electrical"),
                 ("chem", "Chemical"), ("metal", "Metallurgy"), ("civil", "Civil"), ("arch", "Architecture")):
        if k in s: return n
    return "Other"
def num(s):
    m = re.search(r"\d+", s); return int(m.group()) if m else 0
def nice(s):
    return " ".join(w if w.lower().rstrip(".") in ("dr", "mr", "mrs") and False else w.capitalize() for w in s.split())
res = {"updated": datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=5, minutes=30))).isoformat(timespec="seconds"),
       "total": 0, "heads": 0, "branches": {}, "recent": []}
# One response per person (name + branch). Latest wins, also when it is "Can't Make It".
latest = {}
for r in rows:
    k = (" ".join(r[iN].lower().split()), branch(r[iB]))
    latest.pop(k, None); latest[k] = r
for r in latest.values():
    if not r[iA].lower().startswith("definitely in"): continue
    b = res["branches"].setdefault(branch(r[iB]), {"count": 0, "heads": 0, "names": []})
    h = 1 + (1 if r[iS].lower().startswith("yes") else 0) + num(r[iK1]) + num(r[iK2])
    b["count"] += 1; b["heads"] += h; b["names"].append(nice(r[iN]))
    res["total"] += 1; res["heads"] += h
    o = r[iO].lower()
    if "family" in o or "spouse" in o: fam += 1
    elif "single" in o: single += 1
    elif "double" in o: dbl += 1
    else: loc += 1
    res["recent"].append({"name": nice(r[iN]), "branch": branch(r[iB])})
res["rooms"] = fam + single + -(-dbl // 2)
res["roomSplit"] = {"family": fam, "single": single, "doublePeople": dbl, "doubleRooms": -(-dbl // 2), "noStay": loc}
res["recent"] = res["recent"][-2:][::-1]  # sheet rows are chronological; newest first
json.dump(res, open(out, "w"), indent=2, ensure_ascii=False)
print(res["total"], "bookings,", res["heads"], "people")
