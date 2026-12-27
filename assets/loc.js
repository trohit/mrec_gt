(function () {
  var $ = function (s) { return document.getElementById(s); };
  fetch("data.json", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) {
    var c = j.cities; if (!c) return;
    var names = Object.keys(c);
    var g = j.cityGeo || {}, gl;
    function initMap() {
      if (gl || !window.FlatMap) return;
      var pts = names.filter(function (n) { return g[n]; }).map(function (n) { return { name: n, lat: g[n][0], lon: g[n][1], n: c[n] }; });
      gl = FlatMap($("map"), pts, function (n) { $("cityIn").value = n; show(); });
      gl.resize();
      $("zIndia").onclick = gl.india; $("zWorld").onclick = gl.world;
      $("zIn").onclick = function () { gl.zoom(1.6); }; $("zOut").onclick = function () { gl.zoom(1 / 1.6); };
    }
    var det = $("where");
    if (!det) initMap();
    else {
      det.addEventListener("toggle", function () { if (det.open) initMap(); });
      if (location.hash === "#where") { det.open = true; det.scrollIntoView(); initMap(); }
    }
    $("cityList").innerHTML = names.map(function (n) { var o = document.createElement("option"); o.value = n; o.label = c[n] + " booking" + (c[n] > 1 ? "s" : ""); return o.outerHTML; }).join("");
    if ($("cityTop")) $("cityTop").textContent = "Top: " + names.slice(0, 5).map(function (n) { return n + " " + c[n]; }).join(", ");
    var b = function (x) { return Uint8Array.from(atob(x), function (ch) { return ch.charCodeAt(0); }); };
    var cache = {}, tok = "";
    function names_(pw) {
      if (cache[pw]) return cache[pw];
      var e = j.cityEnc;
      return cache[pw] = crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveKey"]).then(function (k) {
        return crypto.subtle.deriveKey({ name: "PBKDF2", salt: b(e.salt), iterations: 100000, hash: "SHA-256" }, k, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
      }).then(function (k) { return crypto.subtle.decrypt({ name: "AES-GCM", iv: b(e.iv) }, k, b(e.ct)); })
        .then(function (buf) { return JSON.parse(new TextDecoder().decode(buf)); });
    }
    function show() {
      var q = $("cityIn").value.trim().toLowerCase(), out = $("cityOut"), pw = tok;
      if (!q) { if (gl) gl.clear(); out.textContent = "Pick a city to see how many are coming."; return; }
      var hit = names.filter(function (n) { return n.toLowerCase().indexOf(q) > -1; });
      if (!hit.length) { out.textContent = "No bookings from there yet."; return; }
      if (gl && hit.length && g[hit[0]]) { gl.focus(hit[0]); }
      var txt = hit.map(function (n) { return n + ": " + c[n]; }).join(" | ");
      var pub = j.cityPublic || {};
      out.textContent = txt + " — " + hit.map(function (n) { return n + ": " + (pub[n] || []).join(", "); }).join(" | ");
      if (!pw) return;
      names_(pw).then(function (g) {
        out.textContent = txt + " — " + hit.map(function (n) { return n + ": " + g[n].join(", "); }).join(" | ");
      }).catch(function () { cache = {}; out.textContent = txt + " — names unavailable."; });
    }
    $("cityIn").addEventListener("input", show);
    document.addEventListener("admin", function (e) { tok = e.detail; show(); });
  }).catch(function (e) { console.error("loc", e); });
})();
