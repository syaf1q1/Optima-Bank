// Import Firebase SDK
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.3.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/12.3.0/firebase-auth.js";
import { getFirestore, doc, getDoc, updateDoc } from "https://www.gstatic.com/firebasejs/12.3.0/firebase-firestore.js";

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

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

/* ---------------- DOM Elements ---------------- */
const nameEl = document.getElementById("loggedInUserName");
const pointsEl = document.getElementById("loggedInUserPoints");
const voucherDetails = document.getElementById("voucherDetails");
const voucherImg = document.getElementById("voucherImg");

// Modals
const errorModal = document.getElementById("pointsModal");
const successModal = document.getElementById("successModal");
const cartModal = document.getElementById("cartModal");
const modalBalance = document.getElementById("modalBalance");
const successBalance = document.getElementById("successBalance");
const closeBtns = document.querySelectorAll(".close");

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

  loadVoucher(); // load voucher after user authenticated
});

/* ---------------- Balance UI ---------------- */
function updateBalanceUI() {
  pointsEl.textContent = `Balance Points: ${balance}`;
}

/* ---------------- Load Voucher ---------------- */
const urlParams = new URLSearchParams(window.location.search);
const voucherId = urlParams.get("id");

async function loadVoucher() {
  if (!voucherId) {
    voucherDetails.innerHTML = "<p>No voucher ID provided.</p>";
    return;
  }

  try {
    const docRef = doc(db, "vouchers", voucherId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      const voucher = docSnap.data();
      voucher.id = docSnap.id; // keep Firestore ID

      voucherDetails.innerHTML = `
        <h2>${voucher.name}</h2>
        <p>${voucher.description}</p>
        <ul>${voucher.features.map(f => `<li>${f}</li>`).join("")}</ul>
        <div class="points-text"><span id="price">${voucher.points}</span> Points</div>
        <div class="terms">
          <input type="checkbox" id="agree">
          <label for="agree">I agree to the terms and conditions</label>
        </div>
        <div class="buttons">
          <button class="btn btn-redeem" id="redeemBtn">REDEEM</button>
          <button class="btn btn-cart" id="cartBtn">ADD TO CART</button>
        </div>
      `;

      voucherImg.src = voucher.imageURL;

      setupRedeem(voucher.points);
      setupCart(voucher); // ✅ Add-to-cart setup
    } else {
      voucherDetails.innerHTML = "<p>Voucher not found.</p>";
    }
  } catch (err) {
    console.error("Error loading voucher:", err);
    voucherDetails.innerHTML = "<p>Error loading voucher details.</p>";
  }
}

/* ---------------- Redeem Logic ---------------- */
function setupRedeem(basePrice) {
  const redeemBtn = document.getElementById("redeemBtn");
  const agree = document.getElementById("agree");

  redeemBtn.addEventListener("click", async () => {
    if (!agree.checked) {
      alert("Please agree to the terms and conditions.");
      return;
    }

    if (basePrice <= balance) {
      balance -= basePrice;
      updateBalanceUI();
      successBalance.textContent = balance;
      successModal.style.display = "block";

      // update Firestore
      if (currentUserId) {
        await updateDoc(doc(db, "users", currentUserId), { points: balance });
      }
    } else {
      modalBalance.textContent = balance;
      errorModal.style.display = "block";
    }
  });

  // Close modals
  closeBtns.forEach((btn) =>
    btn.addEventListener("click", () => {
      errorModal.style.display = "none";
      successModal.style.display = "none";
      cartModal.style.display = "none";
    })
  );

  window.addEventListener("click", (e) => {
    if (e.target === errorModal) errorModal.style.display = "none";
    if (e.target === successModal) successModal.style.display = "none";
    if (e.target === cartModal) cartModal.style.display = "none";
  });
}

/* ---------------- Add-to-Cart Logic ---------------- */
function setupCart(voucher) {
  const cartBtn = document.getElementById("cartBtn");
  if (!cartBtn) return;

  cartBtn.addEventListener("click", () => {
    const product = {
      id: voucher.id,
      name: voucher.name,
      price: voucher.points,
      img: voucher.imageURL,
      qty: 1,
    };

    let cart = JSON.parse(localStorage.getItem("cart")) || [];
    const existing = cart.find(item => item.id === product.id);
    if (existing) {
      existing.qty += 1;
    } else {
      cart.push(product);
    }
    localStorage.setItem("cart", JSON.stringify(cart));

    // ✅ Show cart popup
    document.getElementById("cartItemName").textContent = product.name;
    document.getElementById("cartItemImg").src = product.img;
    document.getElementById("cartItemPrice").textContent = product.price;
    document.getElementById("cartItemQty").textContent = existing ? existing.qty : 1;

    cartModal.style.display = "block";

    document.getElementById("continueBtn").onclick = () => cartModal.style.display = "none";
    document.getElementById("goToCartBtn").onclick = () => window.location.href = "cart.html";
  });
}

/* ---------------- Profile Dropdown ---------------- */
const profileToggle = document.querySelector(".profile-toggle");
const profileEl = document.querySelector(".profile");

if (profileToggle) {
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
    logoutModal.style.display = "block";
  });
}

if (confirmLogout) {
  confirmLogout.addEventListener("click", () => {
    signOut(auth).then(() => {
      localStorage.removeItem("loggedInUserId");
      window.location.href = "signIn.html";
    });
  });
}

if (cancelLogout) {
  cancelLogout.addEventListener("click", () => {
    logoutModal.style.display = "none";
  });
}
