// signIn.js (fixed)
//
// - imports missing Firestore helpers (getDoc, getDocs, collection, query, where, updateDoc)
// - on Google sign-in, tries to find an existing user doc by email and reuses it (to avoid overwriting or showing a new empty doc)
// - only creates a new user doc if none exists

// Import Firebase SDK
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.3.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/12.3.0/firebase-analytics.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup
} from "https://www.gstatic.com/firebasejs/12.3.0/firebase-auth.js";
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  collection,
  query,
  where,
  getDocs,
  updateDoc
} from "https://www.gstatic.com/firebasejs/12.3.0/firebase-firestore.js";

// Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyAdQIM_mmd2860_QxvO4_Nqfp9p1jDuFsA",
  authDomain: "optima-bank-login-9a2ab.firebaseapp.com",
  projectId: "optima-bank-login-9a2ab",
  storageBucket: "optima-bank-login-9a2ab.appspot.com",
  messagingSenderId: "114013201106",
  appId: "1:114013201106:web:75fdcd84a9861a6769c30b",
  measurementId: "G-P2P25G8F9W"
};

// Init Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const auth = getAuth(app);
const db = getFirestore(app);
auth.languageCode = 'en';

// Show message helper
function showMessage(message, divId) {
  const msgDiv = document.getElementById(divId);
  if (!msgDiv) return;
  msgDiv.innerHTML = message;
  msgDiv.style.display = "block";
  msgDiv.style.opacity = 1;
  setTimeout(() => {
    msgDiv.style.opacity = 0;
  }, 5000);
}

/* ===========================
   🔹 SIGN UP HANDLER
=========================== */
const signUpForm = document.getElementById("signUpForm");
if (signUpForm) {
  signUpForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const firstName = document.getElementById("firstName").value.trim();
    const lastName = document.getElementById("lastName").value.trim();
    const email = document.getElementById("email").value.trim();
    const phone = document.getElementById("phone").value.trim();
    const password = document.getElementById("password").value.trim();
    const confirmPassword = document.getElementById("confirmPassword").value.trim();

    if (password !== confirmPassword) {
      showMessage("Passwords do not match!", "SignUpMassege");
      return;
    }

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Save to Firestore (document id = uid)
      const userData = {
        firstName,
        lastName,
        email,
        phone,
        points: 0,
        createdAt: new Date().toISOString()
      };

      await setDoc(doc(db, "users", user.uid), userData);

      showMessage("Account created successfully!", "SignUpMassege");
      setTimeout(() => {
        window.location.href = "signIn.html";
      }, 2000);

    } catch (error) {
      if (error.code === "auth/email-already-in-use") {
        showMessage("Email already in use.", "SignUpMassege");
      } else {
        showMessage("Unable to create account: " + error.message, "SignUpMassege");
      }
    }
  });
}

/* ===========================
   🔹 SIGN IN HANDLER (email/password)
=========================== */
const signInForm = document.getElementById("signInForm");
if (signInForm) {
  signInForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value.trim();

    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      localStorage.setItem("loggedInUserId", user.uid);
      showMessage("Login successful!", "SignInMassege");

      setTimeout(() => {
        window.location.href = "landingpage.html";
      }, 1500);

    } catch (error) {
      if (error.code === "auth/invalid-credential" || error.code === "auth/wrong-password") {
        showMessage("Incorrect email or password", "SignInMassege");
      } else {
        showMessage("Account not found: " + error.message, "SignInMassege");
      }
    }
  });
}

/* ===========================
   🔹 GOOGLE SIGN-IN HANDLER
   - If a Firestore user doc with same email exists, reuse that doc id (prevents data loss)
   - Otherwise create new doc keyed by Google uid
=========================== */
const provider = new GoogleAuthProvider();

const googleLoginbtn = document.getElementById('googleLoginbtn');
if (googleLoginbtn) {
  googleLoginbtn.addEventListener("click", () => {
    signInWithPopup(auth, provider)
      .then(async (result) => {
        try {
          const user = result.user;
          console.log("✅ User signed in (Google):", user);

          const userEmail = user.email;
          const usersCol = collection(db, "users");
          const q = query(usersCol, where("email", "==", userEmail));
          const querySnap = await getDocs(q);

          if (!querySnap.empty) {
            // Found existing user doc by email — reuse it to preserve data
            const existingDoc = querySnap.docs[0];
            const existingId = existingDoc.id;
            console.log("Found existing user doc for email:", existingId);

            // Optionally add a reference to the google uid for bookkeeping (non-destructive)
            try {
              await updateDoc(doc(db, "users", existingId), {
                googleUid: user.uid,
                lastLoginWith: "google",
                lastLoginAt: new Date().toISOString()
              });
            } catch (e) {
              // updateDoc may fail if there are security rules; ignore non-fatally (we still continue)
              console.warn("Could not update existing user doc with googleUid:", e);
            }

            // Use the existing doc id for landing page fetch
            localStorage.setItem("loggedInUserId", existingId);

          } else {
            // No existing doc -> create a new one using the Google UID
            const newUserRef = doc(db, "users", user.uid);
            const newUserData = {
              name: user.displayName || null,
              email: user.email || null,
              photoURL: user.photoURL || null,
              points: 0,
              createdAt: new Date().toISOString(),
              provider: "google"
            };
            await setDoc(newUserRef, newUserData);
            localStorage.setItem("loggedInUserId", user.uid);
          }

          // Finally redirect to landing page
          window.location.href = "landingpage.html";

        } catch (innerErr) {
          console.error("Error during post-Google sign-in processing:", innerErr);
          alert("An error occurred while processing Google sign-in. See console for details.");
        }
      })
      .catch((error) => {
        console.error("❌ Google sign-in error:", error.code, error.message);
        alert("Google sign-in failed: " + error.message);
      });
  });
}

/* ===========================
   🔹 TOGGLE PASSWORD
=========================== */
document.addEventListener("click", (e) => {
  if (e.target && e.target.id === "togglePassword") {
    const pwdField = document.getElementById("password");
    if (!pwdField) return;
    if (pwdField.type === "password") {
      pwdField.type = "text";
      e.target.src = "icons8-hide-90.png";
    } else {
      pwdField.type = "password";
      e.target.src = "icons8-eye-90.png";
    }
  }
});
