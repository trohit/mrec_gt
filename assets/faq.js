(function () {
  var C = window.CONFIG;
  var $ = function (s) { return document.querySelector(s); };
  $("#formBtn").href = C.FORM_URL;
  $("#waLink").href = C.WHATSAPP_URL;
  if (C.EMAIL) {
    $("#mailLink").href = "mailto:" + C.EMAIL + "?subject=" + encodeURIComponent("Question: MNIT 2002 reunion");
    $("#mailWrap").hidden = false;
  }
  document.querySelectorAll(".upi-id").forEach(function (e) { e.textContent = C.UPI_ID; });
})();
