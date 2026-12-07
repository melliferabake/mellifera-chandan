/* ═══════════════════════════════════════════════════════════════════════
   ARCTIC BOOKS — CONFIGURATION  (the ONLY file you need to edit per customer)
   ═══════════════════════════════════════════════════════════════════════
   How to set up a new customer:
     1. console.firebase.google.com → open (or create) the customer's project
     2. Build → Authentication → enable "Email/Password"
     3. Build → Realtime Database → create database; paste the rules from README
     4. Project settings (⚙) → "Your apps" → Web app → copy the firebaseConfig values
     5. Paste them below, list the super-admin e-mails, save this file, refresh.
   Nothing else in the software needs to change.
   ═══════════════════════════════════════════════════════════════════════ */
window.ARCTIC_CONFIG = {

  /* 1 ── Firebase web-app config (from Project settings → Your apps) */
  firebase: {
    apiKey:            "AIzaSyD_squJTNoqanKLxiFfIW-0l3O0moV8gn4",
    authDomain:        "melifera-chandan.firebaseapp.com",
    databaseURL:       "https://melifera-chandan-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId:         "melifera-chandan",
    storageBucket:     "melifera-chandan.firebasestorage.app",
    messagingSenderId: "19174520535",
    appId:             "1:19174520535:web:6f7c080ee8f614a178a292"
  },

  /* 2 ── Super-admin e-mails (full access on first sign-in) */
  superAdmins: ["adithya@business.com", "invoice@business.com"],

  /* 3 ── Branding used on the sidebar, login screen, PDF / Excel exports.
          Change per customer or white-label it. */
  brand: {
    name:    "Arctic Books",
    tagline: "Complete Accounting Software",
    website: "arcticbooks-in.web.app"
  },

  /* 4 ── Firebase JS SDK version loaded from Google's CDN (change only if told to) */
  sdkVersion: "10.12.2"
};
