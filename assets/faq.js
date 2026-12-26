(function () {
  var C = window.CONFIG;
  var $ = function (s) { return document.querySelector(s); };
  $("#formBtn").href = C.FORM_URL;
  $("#waLink").href = C.WHATSAPP_URL;
  if (C.EMAIL) {
    $("#mailLink").href = "mailto:" + C.EMAIL + "?subject=" + encodeURIComponent("Question: MNIT 2002 reunion");
    $("#mailWrap").hidden = false;
  }
})();
(function () {
  var d = document.getElementById("rooms");
  if (location.hash === "#rooms" && d) { d.open = true; d.scrollIntoView(); }
  fetch("data.json", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) {
    var s = j.roomSplit; if (!s) return;
    document.getElementById("roomList").innerHTML =
      "<li><b>Couple / family:</b> " + s.family + " bookings → " + s.family + " rooms</li>" +
      "<li><b>Solo, single room:</b> " + s.single + " → " + s.single + " rooms</li>" +
      "<li><b>Solo, double sharing:</b> " + s.doublePeople + " people → " + s.doubleRooms + " rooms</li>" +
      "<li><b>Jaipur local / no stay:</b> " + s.noStay + " → 0 rooms</li>" +
      "<li><b>Total:</b> " + j.rooms + " rooms</li>" +
      (s.doublePeople % 2 ? "<li class=\"small\">1 solo double-sharer is unpaired.</li>" : "");
    if (!j.roomEnc) return;
    var $ = function (i) { return document.getElementById(i); };
    $("admBtn").onclick = function () {
      var f = $("admForm"); f.hidden = !f.hidden;
      this.setAttribute("aria-expanded", String(!f.hidden)); if (!f.hidden) $("admTok").focus();
    };
    $("admForm").onsubmit = function (ev) {
      ev.preventDefault();
      var out = $("roomDetail"), pw = $("admTok").value;
      var b = function (x) { return Uint8Array.from(atob(x), function (c) { return c.charCodeAt(0); }); };
      var e = j.roomEnc, te = new TextEncoder();
      crypto.subtle.importKey("raw", te.encode(pw), "PBKDF2", false, ["deriveKey"]).then(function (k) {
        return crypto.subtle.deriveKey({ name: "PBKDF2", salt: b(e.salt), iterations: 100000, hash: "SHA-256" }, k, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
      }).then(function (k) {
        return crypto.subtle.decrypt({ name: "AES-GCM", iv: b(e.iv) }, k, b(e.ct));
      }).then(function (buf) {
        var g = JSON.parse(new TextDecoder().decode(buf)), L = { family: "Couple / family", single: "Solo, single room", double: "Solo, double sharing", noStay: "Jaipur local / no stay" }, h = "";
        Object.keys(L).forEach(function (key) {
          h += "<li><b>" + L[key] + " (" + g[key].length + "):</b> " + g[key].map(function (n) { var d = document.createElement("div"); d.textContent = n; return d.innerHTML; }).join(", ") + "</li>";
        });
        out.innerHTML = h; out.hidden = false;
        $("admMsg").textContent = "Names now show in the city and room sections.";
        document.dispatchEvent(new CustomEvent("admin", { detail: pw }));
      }).catch(function () {
        out.innerHTML = ""; out.hidden = true; $("admMsg").textContent = "Token not valid.";
        document.dispatchEvent(new CustomEvent("admin", { detail: "" }));
      });
    };
  }).catch(function () { document.getElementById("roomList").innerHTML = "<li>Unavailable now.</li>"; });
})();
