(function () {
  var $ = function (s) { return document.getElementById(s); };
  fetch("data.json", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) {
    var c = j.cities; if (!c) return;
    var names = Object.keys(c);
    $("where").hidden = false;
    $("cityList").innerHTML = names.map(function (n) { var o = document.createElement("option"); o.value = n; o.label = c[n] + " booking" + (c[n] > 1 ? "s" : ""); return o.outerHTML; }).join("");
    $("cityTop").textContent = "Top: " + names.slice(0, 5).map(function (n) { return n + " " + c[n]; }).join(", ");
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
      var txt = hit.map(function (n) { return n + ": " + c[n]; }).join(" | ");
      out.textContent = txt;
      if (!pw) return;
      names_(pw).then(function (g) {
        out.textContent = txt + " — " + hit.map(function (n) { return n + ": " + g[n].join(", "); }).join(" | ");
      }).catch(function () { cache = {}; out.textContent = txt + " — wrong secret."; });
    }
    $("cityIn").addEventListener("input", show);
    $("cityPw").addEventListener("change", show);
  }).catch(function () {});
})();
