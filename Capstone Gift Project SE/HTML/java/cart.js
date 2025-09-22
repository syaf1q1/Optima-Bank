// ---------------- Firebase Init ----------------
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.3.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/12.3.0/firebase-auth.js";
import { getFirestore, doc, getDoc, updateDoc } from "https://www.gstatic.com/firebasejs/12.3.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAdQIM_mmd2860_QxvO4_Nqfp9p1jDuFsA",
  authDomain: "optima-bank-login-9a2ab.firebaseapp.com",
  projectId: "optima-bank-login-9a2ab",
  storageBucket: "optima-bank-login-9a2ab.appspot.com",
  messagingSenderId: "114013201106",
  appId: "1:114013201106:web:75fdcd84a9861a6769c30b",
  measurementId: "G-P2P25G8F9W"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// ---------------- State ----------------
let currentUserId = null;
let balance = 0;

// ---------------- DOM Elements ----------------
const balanceEl = document.getElementById("loggedInUserPoints"); // ✅ FIXED
const nameEl = document.getElementById("loggedInUserName");
const cartContainer = document.getElementById("cart-items");

// ---------------- Auth ----------------
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "signIn.html";
    return;
  }

  currentUserId = user.uid;
  const docRef = doc(db, "users", currentUserId);
  const docSnap = await getDoc(docRef);

  if (docSnap.exists()) {
    const data = docSnap.data();
    balance = data.points || 0;

    if (nameEl) {
      nameEl.innerText = data.firstName || data.name || user.displayName || "User";
    }

    updateBalanceUI();
  }

  loadCart();
});

// ---------------- Update Balance ----------------
function updateBalanceUI() {
  if (balanceEl) {
    balanceEl.innerText = `Balance Points: ${balance}`;
  }
}

// ---------------- Cart Logic ----------------
function loadCart() {
  const cart = JSON.parse(localStorage.getItem("cart")) || [];
  cartContainer.innerHTML = "";

  if (cart.length === 0) {
    cartContainer.innerHTML = "<p style='text-align:center;'>🛒 Your cart is empty.</p>";
    return;
  }

  cart.forEach((item, index) => {
    const card = document.createElement("div");
    card.classList.add("voucher-card");
    card.innerHTML = `
      <div class="voucher-info">
        <h2>${item.name}</h2>
        <button class="redeem-btn" onclick="redeemItem(${index}, ${item.price})">Redeem</button>
        <p class="points">-${item.price} Points</p>
        <p>Qty: ${item.qty}</p>
      </div>
      <img src="${item.img}" alt="${item.name}" class="voucher-img">
    `;
    cartContainer.appendChild(card);
  });
}

// ---------------- Redeem Item ----------------
window.redeemItem = async function (index, price) {
  const cart = JSON.parse(localStorage.getItem("cart")) || [];

  if (price > balance) {
    alert("❌ Not enough points to redeem this item.");
    return;
  }

  // Deduct points
  balance -= price;
  updateBalanceUI();

  // Update Firestore
  if (currentUserId) {
    try {
      await updateDoc(doc(db, "users", currentUserId), { points: balance });
      console.log("Balance updated in Firestore.");
    } catch (error) {
      console.error("Error updating balance:", error);
    }
  }

  // Remove from cart
  cart.splice(index, 1);
  localStorage.setItem("cart", JSON.stringify(cart));

  loadCart();
  alert("✅ Item redeemed successfully!");
};

// ---------------- Dropdown Toggle ----------------
const profileToggle = document.querySelector(".profile-toggle");
const profileEl = document.querySelector(".profile");

if (profileToggle && profileEl) {
  profileToggle.addEventListener("click", (e) => {
    e.stopPropagation();
    profileEl.classList.toggle("active");
  });
}

window.addEventListener("click", (e) => {
  if (profileEl && !profileEl.contains(e.target)) {
    profileEl.classList.remove("active");
  }
});

// ---------------- Logout Modal ----------------
const logoutBtn = document.getElementById("logoutBtn");
const logoutModal = document.getElementById("logoutModal");
const confirmLogout = document.getElementById("confirmLogout");
const cancelLogout = document.getElementById("cancelLogout");

if (logoutBtn) {
  logoutBtn.addEventListener("click", (e) => {
    e.preventDefault();
    logoutModal.style.display = "flex";
  });
}

if (confirmLogout) {
  confirmLogout.addEventListener("click", () => {
    logoutModal.style.display = "none";
    localStorage.removeItem("loggedInUserId");
    signOut(auth)
      .then(() => {
        window.location.href = "signIn.html";
      })
      .catch((error) => {
        console.error("Error signing out:", error);
      });
  });
}

if (cancelLogout) {
  cancelLogout.addEventListener("click", () => {
    logoutModal.style.display = "none";
  });
}

window.addEventListener("click", (e) => {
  if (e.target === logoutModal) {
    logoutModal.style.display = "none";
  }
});
