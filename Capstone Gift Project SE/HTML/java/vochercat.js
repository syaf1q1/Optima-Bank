import { initializeApp } from "https://www.gstatic.com/firebasejs/12.3.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/12.3.0/firebase-auth.js";
import { getFirestore, doc, getDoc, updateDoc } from "https://www.gstatic.com/firebasejs/12.3.0/firebase-firestore.js";

/* ---------------- Firebase Init ---------------- */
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

/* ---------------- DOM Elements ---------------- */
const nameEl = document.getElementById("loggedInUserName");
const pointsEl = document.getElementById("loggedInUserPoints");

// Modals
const errorModal = document.getElementById("pointsModal");
const successModal = document.getElementById("successModal");
const modalBalance = document.getElementById("modalBalance");
const successBalance = document.getElementById("successBalance");

// Logout
const logoutBtn = document.getElementById("logoutBtn");
const logoutModal = document.getElementById("logoutModal");
const confirmLogout = document.getElementById("confirmLogout");
const cancelLogout = document.getElementById("cancelLogout");

// State
let balance = 0;
let currentUserId = null;

/* ---------------- Auth State ---------------- */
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
    nameEl.textContent = data.firstName || user.displayName || "User";
    balance = data.points || 0;
    updateBalanceUI();
  }
});

/* ---------------- Balance UI ---------------- */
function updateBalanceUI() {
  pointsEl.textContent = `Balance Points: ${balance}`;
}

/* ---------------- Card Actions ---------------- */
document.querySelectorAll(".deal-card").forEach((card) => {
  const img = card.querySelector("img");
  const redeemBtn = card.querySelector(".btn-redeem");
  const cartBtn = card.querySelector(".btn-cart");

  // 👉 Click image → go to voucher info page
  img.style.cursor = "pointer";
  img.addEventListener("click", () => {
    const voucherId = card.dataset.id;
    window.location.href = `vocherinfo.html?id=${voucherId}`;
  });

  // 👉 Redeem
  redeemBtn.addEventListener("click", async () => {
    const price = parseInt(card.dataset.price);

    if (price <= balance) {
      balance -= price;
      updateBalanceUI();
      successBalance.textContent = balance;
      successModal.style.display = "block";

      // update Firestore
      if (currentUserId) {
        await updateDoc(doc(db, "users", currentUserId), { points: balance });
      }

      // 🎉 Redeem Modal
      document.getElementById("redeemItemName").textContent = card.dataset.name + " Redeemed!";
      document.getElementById("redeemItemImg").src = card.dataset.img;
      document.getElementById("redeemItemPrice").textContent = price;
      document.getElementById("updatedBalance").textContent = balance;
      document.getElementById("redeemModal").style.display = "flex";

    } else {
      modalBalance.textContent = balance;
      errorModal.style.display = "block";
    }
  });

  // 👉 Add to Cart
  cartBtn.addEventListener("click", () => {
    const product = {
      id: card.dataset.id,
      name: card.dataset.name,
      price: parseInt(card.dataset.price),
      img: card.dataset.img,
      qty: 1
    };

    let cart = JSON.parse(localStorage.getItem("cart")) || [];
    const existing = cart.find(item => item.id === product.id);
    if (existing) {
      existing.qty += 1;
    } else {
      cart.push(product);
    }
    localStorage.setItem("cart", JSON.stringify(cart));

    // 🛒 Show cart modal
    document.getElementById("cartItemName").textContent = product.name;
    document.getElementById("cartItemImg").src = product.img;
    document.getElementById("cartItemPrice").textContent = product.price;
    document.getElementById("cartItemQty").textContent = existing ? existing.qty : 1;

    document.getElementById("cartModal").style.display = "flex";
  });
});

/* ---------------- Profile Dropdown ---------------- */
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

/* ---------------- Logout ---------------- */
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
    signOut(auth).then(() => {
      window.location.href = "signIn.html";
    });
  });
}
if (cancelLogout) {
  cancelLogout.addEventListener("click", () => {
    logoutModal.style.display = "none";
  });
}

/* ---------------- Close Modals ---------------- */
document.querySelectorAll(".modal .close").forEach(closeBtn => {
  closeBtn.addEventListener("click", () => {
    closeBtn.closest(".modal").style.display = "none";
  });
});
window.addEventListener("click", (e) => {
  document.querySelectorAll(".modal").forEach(modal => {
    if (e.target === modal) modal.style.display = "none";
  });
});

// Redeem modal buttons
document.getElementById("continueRedeemBtn").onclick = () => {
  document.getElementById("redeemModal").style.display = "none";
};
document.getElementById("viewVouchersBtn").onclick = () => {
  window.location.href = "redeemed.html";
};

// Cart modal buttons
document.getElementById("continueBtn").onclick = () => {
  document.getElementById("cartModal").style.display = "none";
};
document.getElementById("goToCartBtn").onclick = () => {
  window.location.href = "cart.html";
};
