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
      "<li><b>Total:</b> " + j.rooms + " rooms</li>";
  }).catch(function () { document.getElementById("roomList").innerHTML = "<li>Unavailable now.</li>"; });
})();
