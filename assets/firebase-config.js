// Public Firebase web config. Not a secret: firestore.rules decide who can write.
// null = no sign-in on the map. map.html?preview=visitor|batchmate|admin shows a demo that saves nothing.
window.FIREBASE_CONFIG = null;
if (/[?&]preview\b/.test(location.search)) window.FIREBASE_CONFIG = { demo: true };
