// Public Firebase web config. Not a secret: firestore.rules decide who can write.
// null = no sign-in on the map. map.html?preview=visitor|batchmate|admin shows a demo that saves nothing.
window.FIREBASE_CONFIG = {
  apiKey: 'AIzaSyABRGsNx8_2giHZGSM-IxphXzOL8Lq4Cdg',
  authDomain: 'mnit-2002-alumni-map.firebaseapp.com',
  projectId: 'mnit-2002-alumni-map',
  storageBucket: 'mnit-2002-alumni-map.firebasestorage.app',
  messagingSenderId: '280605578248',
  appId: '1:280605578248:web:4758fd265c575ec2046dbd'
};
// Address of worker/linkedin.js, for example 'https://mnit-linkedin.NAME.workers.dev'. null = no LinkedIn button.
window.LINKEDIN_AUTH = null;
if (/[?&]preview\b/.test(location.search)) { window.FIREBASE_CONFIG = { demo: true }; window.LINKEDIN_AUTH = 'demo'; }
