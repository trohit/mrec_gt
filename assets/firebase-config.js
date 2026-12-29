// Public Firebase web config. Not a secret: firestore.rules decide who can write.
// null = no sign-in on the map. map.html?preview=visitor|batchmate|admin shows a demo that saves nothing.
window.FIREBASE_CONFIG = null;
// Address of worker/linkedin.js, for example 'https://mnit-linkedin.NAME.workers.dev'. null = no LinkedIn button.
window.LINKEDIN_AUTH = null;
if (/[?&]preview\b/.test(location.search)) { window.FIREBASE_CONFIG = { demo: true }; window.LINKEDIN_AUTH = 'demo'; }
