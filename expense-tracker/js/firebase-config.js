// Firebase CDN Imports
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// Your Firebase Configuration
const firebaseConfig = {
  apiKey: "AIzaSyBPYThHXXytD-UTQl33goGbSmNv6PY4WLg",
  authDomain: "spendwise-65f8f.firebaseapp.com",
  projectId: "spendwise-65f8f",
  storageBucket: "spendwise-65f8f.firebasestorage.app",
  messagingSenderId: "970720272457",
  appId: "1:970720272457:web:aaed1fde3498a1c7fb9f98",
  measurementId: "G-YTD04VZCLD"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Export services
export const auth = getAuth(app);
export const db = getFirestore(app);