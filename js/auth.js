import { auth } from "./firebase-config.js";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

import {
  doc,
  setDoc
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

import { db } from "./firebase-config.js";


// ================= LOADER =================

const loader = document.getElementById("loader");

function showLoader() {
  if (loader) loader.style.display = "flex";
}

function hideLoader() {
  if (loader) loader.style.display = "none";
}


// ================= FORMS =================

const registerForm = document.getElementById("registerForm");
const loginForm = document.getElementById("loginForm");


// ================= REGISTER =================

if (registerForm) {

  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    showLoader();

    const name = document.getElementById("name").value;
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    try {

      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      await setDoc(doc(db, "users", user.uid), {
        name: name,
        email: email,
        createdAt: new Date()
      });

      hideLoader();

      window.location.href = "login.html";

    } catch (error) {

      hideLoader();
      alert(error.message);

    }

  });

}


// ================= LOGIN =================

if (loginForm) {

  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    showLoader();

    const email = document.getElementById("loginEmail").value;
    const password = document.getElementById("loginPassword").value;

    try {

      await signInWithEmailAndPassword(auth, email, password);

      hideLoader();

      window.location.href = "dashboard.html";

    } catch (error) {

      hideLoader();
      alert(error.message);

    }

  });

}