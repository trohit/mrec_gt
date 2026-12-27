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
iO = ix(r"preferred stay"); iC = ix(r"current city")
fam = single = dbl = loc = 0
cityN = {}; cityNames = {}; cityShort = {}
grp = {"family": [], "single": [], "double": [], "noStay": []}  # rooms: family=1, solo single=1, solo double=2 share 1, local=0
def branch(s):
    s = s.lower()
    for k, n in (("comput", "CS"), ("electronic", "ECE"), ("mech", "Mechanical"), ("electrical", "Electrical"),
                 ("chem", "Chemical"), ("metal", "Metallurgy"), ("civil", "Civil"), ("arch", "Architecture")):
        if k in s: return n
    return "Other"
_ALIAS = {"blr": "Bengaluru", "bangalore": "Bengaluru", "gurgaon": "Gurugram", "delhi": "Delhi", "new delhi": "Delhi",
          "navi mumbai": "Mumbai", "sonipat haryana": "Sonipat", "san francisco california": "San Francisco", "san jose ca": "San Jose",
          "lim": "Limassol", "buffalo grove chicago": "Chicago", "washington dc": "Washington DC", "kanyakumari": "Kanyakumari",
          "mountain house": "Mountain House", "fatehpur upe": "Fatehpur", "gurugram": "Gurugram", "mysore": "Mysuru", "bengaluru": "Bengaluru", "ghaziabad": "Ghaziabad", "atlanta": "Atlanta", "austin": "Austin"}
GEO = {"Jaipur":(26.91,75.79),"Bengaluru":(12.97,77.59),"Delhi":(28.61,77.21),"Mumbai":(19.08,72.88),"Hyderabad":(17.39,78.49),"Noida":(28.54,77.39),"Pune":(18.52,73.86),"Gurugram":(28.46,77.03),"Austin":(30.27,-97.74),"Kolkata":(22.57,88.36),"London":(51.51,-0.13),"Reading":(51.45,-0.97),"San Francisco":(37.77,-122.42),"Vadodara":(22.31,73.18),"Washington DC":(38.91,-77.04),"Ahmedabad":(23.02,72.57),"Ajmer":(26.45,74.64),"Albuquerque":(35.08,-106.65),"Atlanta":(33.75,-84.39),"Chandigarh":(30.73,76.78),"Chicago":(41.88,-87.63),"Dallas":(32.78,-96.80),"Dehradun":(30.32,78.03),"Doha":(25.29,51.53),"Dubai":(25.20,55.27),"Fatehpur":(25.93,80.81),"Fremont":(37.55,-121.99),"Ghaziabad":(28.67,77.45),"Gwalior":(26.22,78.18),"Houston":(29.76,-95.37),"Jodhpur":(26.24,73.02),"Kanyakumari":(8.09,77.54),"Kochi":(9.93,76.27),"Korba":(22.36,82.68),"Limassol":(34.68,33.04),"Los Angeles":(34.05,-118.24),"Melbourne":(-37.81,144.96),"Mountain House":(37.78,-121.54),"Mysuru":(12.30,76.64),"New York":(40.71,-74.01),"Orlando":(28.54,-81.38),"Raipur":(21.25,81.63),"Rawatbhata":(24.93,75.60),"Richmond":(37.54,-77.44),"San Jose":(37.34,-121.89),"Seattle":(47.61,-122.33),"Sonipat":(28.99,77.02),"Southampton":(50.90,-1.40),"Sunnyvale":(37.37,-122.04),"Sydney":(-33.87,151.21),"Udaipur":(24.59,73.71)}
def city(s):
    s = re.sub(r"\b(india|indian|usa|us|uk|united states|united kingdom|uae|cyp|australia|cyprus|qatar|tx|ga|tamilnadu|texas|california|virginia)\b", ",", s.lower())
    parts = [re.sub(r"[^a-z ]", " ", p).strip() for p in re.split(r"[,&.()]|\band\b", s)]
    parts = [" ".join(p.split()) for p in parts if p.strip()]
    if not parts: return "Not specified"
    c = parts[0]
    return _ALIAS.get(c, c.title())
def short(s):
    w = [x for x in s.split() if x.lower().rstrip(".") not in ("dr", "mr", "mrs", "ms", "prof")]
    w = w or s.split()
    return w[0] if len(w) < 2 else w[0] + " " + w[-1][0] + "."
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
    cc = city(r[iC]); cityN[cc] = cityN.get(cc, 0) + 1; cityNames.setdefault(cc, []).append(nice(r[iN]) + " (" + branch(r[iB]) + ")")
    cityShort.setdefault(cc, []).append(short(nice(r[iN])) + " (" + branch(r[iB]) + ")")
    nm = nice(r[iN]) + " (" + branch(r[iB]) + ")"
    if "family" in o or "spouse" in o: fam += 1; grp["family"].append(nm)
    elif "single" in o: single += 1; grp["single"].append(nm)
    elif "double" in o: dbl += 1; grp["double"].append(nm)
    else: loc += 1; grp["noStay"].append(nm)
    res["recent"].append({"name": nice(r[iN]), "branch": branch(r[iB])})
res["rooms"] = fam + single + -(-dbl // 2)
res["roomSplit"] = {"family": fam, "single": single, "doublePeople": dbl, "doubleRooms": -(-dbl // 2), "noStay": loc}
# Names per room type: AES-GCM encrypted, key from shared secret (PBKDF2). Page decrypts in browser.
import os, base64
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives import hashes
b64 = lambda b: base64.b64encode(b).decode()
def enc(obj):
    salt, iv = os.urandom(16), os.urandom(12)
    key = PBKDF2HMAC(hashes.SHA256(), 32, salt, 100000).derive(b"showme")
    ct = AESGCM(key).encrypt(iv, json.dumps(obj, ensure_ascii=False).encode(), None)
    return {"salt": b64(salt), "iv": b64(iv), "ct": b64(ct)}
res["roomEnc"] = enc(grp)
res["cities"] = dict(sorted(cityN.items(), key=lambda kv: (-kv[1], kv[0])))
res["cityEnc"] = enc(cityNames)
res["cityPublic"] = {k: sorted(v) for k, v in cityShort.items()}  # "First L. (Branch)", public by owner decision
res["cityGeo"] = {k: list(GEO[k]) for k in cityN if k in GEO}
res["recent"] = res["recent"][-2:][::-1]  # sheet rows are chronological; newest first
json.dump(res, open(out, "w"), indent=2, ensure_ascii=False)
print(res["total"], "bookings,", res["heads"], "people")
