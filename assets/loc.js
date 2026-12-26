(function () {
  var $ = function (s) { return document.getElementById(s); };
  fetch("data.json", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) {
    var c = j.cities; if (!c) return;
    var names = Object.keys(c);
    var g = j.cityGeo || {}, map, pins = {};
    function initMap() {
      if (map || !window.L) return;
      map = L.map("map", { worldCopyJump: true }).setView([24, 60], 2);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 12, attribution: "© OpenStreetMap" }).addTo(map);
      names.forEach(function (n) {
        if (!g[n]) return;
        var m = L.circleMarker(g[n], { radius: 5 + Math.min(14, c[n] * 1.5), color: "#b3261e", fillOpacity: .6 }).addTo(map);
        m.on("click", function () { $("cityIn").value = n; show(); });
        m.bindTooltip(n + ": " + c[n]);
        pins[n] = m;
      });
      setTimeout(function () { map.invalidateSize(); }, 50);
    }
    var det = $("where");
    det.addEventListener("toggle", function () { if (det.open) initMap(); });
    if (location.hash === "#where") { det.open = true; det.scrollIntoView(); initMap(); }
    $("cityList").innerHTML = names.map(function (n) { var o = document.createElement("option"); o.value = n; o.label = c[n] + " booking" + (c[n] > 1 ? "s" : ""); return o.outerHTML; }).join("");
    if ($("cityTop")) $("cityTop").textContent = "Top: " + names.slice(0, 5).map(function (n) { return n + " " + c[n]; }).join(", ");
    var b = function (x) { return Uint8Array.from(atob(x), function (ch) { return ch.charCodeAt(0); }); };
    var cache = {};
    function names_(pw) {
      if (cache[pw]) return cache[pw];
      var e = j.cityEnc;
      return cache[pw] = crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveKey"]).then(function (k) {
        return crypto.subtle.deriveKey({ name: "PBKDF2", salt: b(e.salt), iterations: 100000, hash: "SHA-256" }, k, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
      }).then(function (k) { return crypto.subtle.decrypt({ name: "AES-GCM", iv: b(e.iv) }, k, b(e.ct)); })
        .then(function (buf) { return JSON.parse(new TextDecoder().decode(buf)); });
    }
    function show() {
      var q = $("cityIn").value.trim().toLowerCase(), out = $("cityOut"), pw = $("cityPw").value;
      if (!q) { out.textContent = "Pick a city to see how many are coming."; return; }
      var hit = names.filter(function (n) { return n.toLowerCase().indexOf(q) > -1; });
      if (!hit.length) { out.textContent = "No bookings from there yet."; return; }
      if (map && hit.length) { var pts = hit.filter(function (n) { return g[n]; }).map(function (n) { return g[n]; }); if (pts.length) map.fitBounds(L.latLngBounds(pts), { maxZoom: 6, padding: [30, 30] }); }
      var txt = hit.map(function (n) { return n + ": " + c[n]; }).join(" | ");
      out.textContent = txt;
      if (!pw) return;
      names_(pw).then(function (g) {
        out.textContent = txt + " — " + hit.map(function (n) { return n + ": " + g[n].join(", "); }).join(" | ");
      }).catch(function () { cache = {}; out.textContent = txt + " — wrong secret."; });
    }
    $("cityIn").addEventListener("input", show);
    $("cityPw").addEventListener("change", show);
  }).catch(function (e) { console.error("loc", e); });
})();
