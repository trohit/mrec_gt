(function () {
  "use strict";
  var C = window.CONFIG;
  var $ = function (s) { return document.querySelector(s); };

  var BRANCHES = [
    ["CS", "Computer Science"],
    ["ECE", "Electronics & Communication"],
    ["Mechanical", "Mechanical"],
    ["Electrical", "Electrical"],
    ["Chemical", "Chemical"],
    ["Metallurgy", "Metallurgy"],
    ["Civil", "Civil"],
    ["Architecture", "Architecture"]
  ];

  // DEMO data. Fake names. Shown only when DATA_URL is empty.
  var DEMO = {
    updated: new Date().toISOString(), total: 12, heads: 19,
    branches: {
      ECE: { count: 5, heads: 8, names: ["Demo A.", "Demo B.", "Demo C."] },
      CS: { count: 3, heads: 5, names: ["Demo D.", "Demo E."] },
      Mechanical: { count: 2, heads: 3, names: ["Demo F."] },
      Civil: { count: 2, heads: 3, names: [] }
    }
  };

  // ---- wire static links
  $("#formBtn").href = C.FORM_URL;
  $("#formBtn2").href = C.FORM_URL;
  $("#waBtn").href = C.WHATSAPP_URL;
  var m = $("#mailBtn");
  if (C.EMAIL && m) {
    m.href = "mailto:" + C.EMAIL + "?subject=" + encodeURIComponent("Question: MNIT 2002 reunion");
    m.hidden = false;
  }

  // ---- days left
  function daysLeft() {
    var ms = new Date(C.DEADLINE).getTime() - Date.now();
    return Math.ceil(ms / 86400000);
  }
  var d = daysLeft();
  if (d > 0) { $("#days").textContent = d; }
  else { $("#days").textContent = "0"; $("#daysLbl").innerHTML = "deadline<br>passed"; }

  // ---- countdown to event
  function tick() {
    var ms = Math.max(0, new Date(C.EVENT_START).getTime() - Date.now());
    var t = Math.floor(ms / 1000);
    function p(n) { return n < 10 ? "0" + n : "" + n; }
    $("#cdD").textContent = Math.floor(t / 86400);
    $("#cdH").textContent = p(Math.floor(t % 86400 / 3600));
    $("#cdM").textContent = p(Math.floor(t % 3600 / 60));
    $("#cdS").textContent = p(t % 60);
  }
  tick(); setInterval(tick, 1000);

  // ---- render
  function render(data) {
    var br = data.branches || {};
    var total = Number(data.total) || 0;
    $("#total").textContent = total;
    $("#heads").textContent = Number(data.heads) || "–";
    if (data.rooms != null) { var a = document.createElement("a"); a.href = "faq.html#rooms"; a.textContent = "Rooms to book: " + data.rooms; $("#rooms").textContent = ""; $("#rooms").appendChild(a); $("#rooms").hidden = false; }
    var pct = C.GOAL > 0 ? Math.min(100, Math.round((total / C.GOAL) * 100)) : 0;
    $("#goalFill").style.width = pct + "%";
    $("#goalBar").setAttribute("aria-valuenow", pct);
    $("#goalPct").textContent = pct + "%";
    $("#goalN").textContent = C.GOAL;
    if (data.updated) {
      var t = new Date(data.updated);
      if (!isNaN(t)) $("#upd").textContent = "Last synced " + t.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" }) + " IST";
    }

    var rc = Array.isArray(data.recent) ? data.recent : [];
    if (rc.length) {
      $("#recent").textContent = "Recently joined: " + rc.map(function (x) { return x.name + " (" + x.branch + ")"; }).join(", ") + ". List updates hourly (IST).";
      $("#recent").hidden = false;
    }

    var list = BRANCHES.slice();
    Object.keys(br).forEach(function (k) {
      if (!list.some(function (b) { return b[0] === k; })) list.push([k, k]);
    });
    var maxCount = 1, present = 0;
    list.forEach(function (b) {
      var c = br[b[0]] ? Number(br[b[0]].count) || 0 : 0;
      if (c > maxCount) maxCount = c;
      if (c > 0) present++;
    });
    $("#branchN").textContent = present;

    var ul = $("#branches");
    ul.textContent = "";
    list.forEach(function (b, i) {
      var info = br[b[0]] || { count: 0, heads: 0, names: [] };
      var count = Number(info.count) || 0;
      var names = Array.isArray(info.names) ? info.names : [];

      var li = document.createElement("li");
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "brow";
      btn.setAttribute("aria-expanded", "false");
      btn.setAttribute("aria-controls", "names-" + i);

      var top = document.createElement("span"); top.className = "btop";
      var lbl = document.createElement("span"); lbl.className = "blbl"; lbl.textContent = b[1];
      var num = document.createElement("span"); num.className = "bnum"; num.textContent = count;
      var chev = document.createElement("span"); chev.className = "chev"; chev.setAttribute("aria-hidden", "true"); chev.textContent = "▾";
      top.appendChild(lbl); top.appendChild(num); top.appendChild(chev);

      var track = document.createElement("span"); track.className = "btrack";
      var fill = document.createElement("i");
      fill.style.width = (count / maxCount * 100) + "%";
      track.appendChild(fill);
      btn.appendChild(top); btn.appendChild(track);

      var panel = document.createElement("div");
      panel.className = "names"; panel.id = "names-" + i; panel.hidden = true;
      if (count === 0) {
        var p0 = document.createElement("p"); p0.textContent = "No one yet. Be the first."; panel.appendChild(p0);
      } else {
        var nl = document.createElement("ul");
        names.forEach(function (n) { var x = document.createElement("li"); x.textContent = n; nl.appendChild(x); });
        panel.appendChild(nl);
        var hidden = count - names.length;
        if (hidden > 0) {
          var p1 = document.createElement("p"); p1.className = "priv";
          p1.textContent = names.length ? "+ " + hidden + " prefer to stay private" : "Names hidden for privacy.";
          panel.appendChild(p1);
        }
      }
      btn.addEventListener("click", function () {
        var open = btn.getAttribute("aria-expanded") === "true";
        btn.setAttribute("aria-expanded", String(!open));
        panel.hidden = open;
      });
      li.appendChild(btn); li.appendChild(panel); ul.appendChild(li);
    });
    linkPhotos(ul);
  }

  // ---- link each name to the photo site. Names stay plain text if it is down.
  function linkPhotos(ul) {
    if (!C.PICS_URL) return;
    fetch(C.PICS_URL + "/api/people")
      .then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.json(); })
      .then(function (counts) {
        var byName = {};
        Object.keys(counts).forEach(function (k) { byName[k.toLowerCase()] = Number(counts[k]) || 0; });
        ul.querySelectorAll(".names li").forEach(function (li) {
          var name = li.textContent, n = byName[name.toLowerCase()];
          var a = document.createElement("a");
          a.href = C.PICS_URL + "/#who=" + encodeURIComponent(name);
          a.textContent = name + (n ? " 📷 " + n : " · Tag me");
          li.textContent = ""; li.appendChild(a);
        });
      })
      .catch(function () {});
  }

  // ---- load
  if (!C.DATA_URL) {
    $("#demoBanner").hidden = false;
    render(DEMO);
    return;
  }
  var ctl = new AbortController();
  var to = setTimeout(function () { ctl.abort(); }, 15000);
  fetch(C.DATA_URL + "?t=" + Math.floor(Date.now() / 60000), { cache: "no-store", signal: ctl.signal })
    .then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.json(); })
    .then(function (j) { clearTimeout(to); render(j); })
    .catch(function () {
      clearTimeout(to);
      $("#errBanner").hidden = false;
      render({ total: 0, heads: 0, branches: {} });
      $("#total").textContent = "–"; $("#heads").textContent = "–"; $("#branchN").textContent = "–";
    });
})();
