// -----------------------------
// Initialisation Firebase
// -----------------------------
import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAspNNzrX3_uTwmeAzqI4qIvoKyVnE0HaY",
  authDomain: "parfumerie-etoile.firebaseapp.com",
  projectId: "parfumerie-etoile",
  storageBucket: "parfumerie-etoile.firebasestorage.app",
  messagingSenderId: "330442795537",
  appId: "1:330442795537:web:b9aa3aae65ee67bed1fb0"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

let cart = [];

// -----------------------------
// Animations scroll
// -----------------------------
window.addEventListener("scroll", () => {
  const scrollY = window.scrollY;
  const maxScroll = document.body.scrollHeight - window.innerHeight;
  const intensity = scrollY / maxScroll;

  const startColor = [248, 187, 208]; 
  const endColor   = [216, 27, 96];   

  const r = Math.round(startColor[0] + (endColor[0] - startColor[0]) * intensity);
  const g = Math.round(startColor[1] + (endColor[1] - startColor[1]) * intensity);
  const b = Math.round(startColor[2] + (endColor[2] - startColor[2]) * intensity);

  document.body.style.background = `linear-gradient(to bottom, rgb(${r},${g},${b}), #f06292)`;
});

window.addEventListener('scroll', () => {
  const header = document.getElementById('mainHeader');
  if (window.scrollY > 50) {
    header.classList.add('scrolled');
  } else {
    header.classList.remove('scrolled');
  }
});

// -----------------------------
// Charger les produits depuis Firestore
// -----------------------------
async function chargerProduits() {
  try {
    const querySnapshot = await getDocs(collection(db, "produits"));

    // Vider les sections
    ["brumes-list","huiles-list","parfums-list","accessoires-list"].forEach(id => {
      document.getElementById(id).innerHTML = "";
    });

    querySnapshot.forEach((doc) => {
      const prod = doc.data();

      let optionsHTML = "";
      if (prod.options) {
        const opts = prod.options.split(",");
        optionsHTML = `<div class="options">` + 
          opts.map((o, i) => `<div class="option ${i===0?'selected':''}">${o.trim()}</div>`).join("") + 
          `</div>`;
      }

      const html = `
        <div class="product" data-categorie="${prod.categorie}">
          <div class="slider">
            <div class="slides">
              <img src="${prod.image1}" alt="${prod.nom}">
              <img src="${prod.image2 || prod.image1}" alt="${prod.nom}">
            </div>
            <div class="dots">
              <span class="dot active"></span>
              <span class="dot"></span>
            </div>
          </div>
          <h3>${prod.nom}</h3>
          ${optionsHTML}
          <div class="quantity">
            <button class="minus">-</button>
            <span class="qty">1</span>
            <button class="plus">+</button>
          </div>
          <p class="price">${prod.prix} FCFA</p>
          <button class="add-cart">Ajouter au panier</button>
        </div>`;

      // Répartition par catégorie
      const cat = prod.categorie.trim().toLowerCase();
      if (cat === "brumes") {
        document.getElementById("brumes-list").innerHTML += html;
      } else if (cat === "huiles") {
        document.getElementById("huiles-list").innerHTML += html;
      } else if (cat === "parfums") {
        document.getElementById("parfums-list").innerHTML += html;
      } else if (cat === "accessoires") {
        document.getElementById("accessoires-list").innerHTML += html;
      }
    });

    // Sections vides
    ["brumes-list","huiles-list","parfums-list","accessoires-list"].forEach(id => {
      const el = document.getElementById(id);
      if (el.innerHTML.trim() === "") {
        el.innerHTML = "<p>Aucun produit disponible pour le moment.</p>";
      }
    });

    activerInteractions();
  } catch (e) {
    console.error("Erreur lors du chargement des produits :", e);
    document.querySelectorAll(".products").forEach(sec => {
      sec.innerHTML = "<p>Impossible de charger les produits pour le moment.</p>";
    });
  }
}

// -----------------------------
// Interactions quantité et panier
// -----------------------------
function activerInteractions() {
  document.querySelectorAll('.plus').forEach(b => b.onclick = (e) => {
    e.target.previousElementSibling.innerText++;
  });
  document.querySelectorAll('.minus').forEach(b => b.onclick = (e) => {
    let q = e.target.nextElementSibling;
    if(parseInt(q.innerText) > 1) q.innerText--;
  });

  document.querySelectorAll(".option").forEach(o => o.onclick = () => {
    o.parentElement.querySelectorAll(".option").forEach(x => x.classList.remove("selected"));
    o.classList.add("selected");
  });

  document.querySelectorAll(".add-cart").forEach(btn => {
    btn.onclick = (e) => {
      const p = e.target.closest(".product");
      const item = {
        name: p.querySelector("h3").innerText,
        price: parseInt(p.querySelector(".price").innerText.replace(/\D/g, "")),
        qty: parseInt(p.querySelector(".qty")?.innerText || 1),
        variant: p.querySelector(".option.selected")?.innerText || "Standard"
      };
      
      const target = cart.find(i => i.name === item.name && i.variant === item.variant);
      if(target) target.qty += item.qty; else cart.push(item);
      updateCart();
    };
  });
}

function updateCart() {
  const itemsEl = document.getElementById("cartItems");
  const totalEl = document.getElementById("cartTotal");
  const counts = [document.getElementById("cart-count"), document.getElementById("cart-count-float")];

  itemsEl.innerHTML = "";
  let total = 0, count = 0;

  cart.forEach(i => {
    total += i.price * i.qty;
    count += i.qty;
    itemsEl.innerHTML += `<div style="display:flex; justify-content:space-between; margin-bottom:5px;">
      <span>${i.name} (${i.variant}) x${i.qty}</span>
      <span>${i.price * i.qty} FCFA</span>
    </div>`;
  });

  counts.forEach(c => c.innerText = count);
  totalEl.innerText = total + " FCFA";
}

// -----------------------------
// Commander via WhatsApp
// -----------------------------
document.querySelector(".checkout-btn").onclick = () => {
  if (cart.length === 0) return alert("Panier vide !");
  let msg = "Bonjour Parfumerie Étoile, je commande :\n" + 
            cart.map(i => `- ${i.name} (${i.variant}) x${i.qty}`).join("\n") +
            `\nTotal : ${document.getElementById("cartTotal").innerText}`;
  window.open(`https://wa.me/221771861785?text=${encodeURIComponent(msg)}`);
};

// -----------------------------
// Gestion du panier et menu
// -----------------------------
const toggleCart = () => {
  const d = document.getElementById("cartDropdown");
  d.style.display = d.style.display === "block" ? "none" : "block";
};
document.getElementById("cartBtn").onclick = toggleCart;
document.getElementById("floatingCart").onclick = toggleCart;
document.getElementById("menuBtn").onclick = () => document.getElementById("menu").classList.add("open");
document.getElementById("closeBtn").onclick = () => document.getElementById("menu").classList.remove("open");

// -----------------------------
// Loader
// -----------------------------
// Loader
/*window.addEventListener("load", () => {
  const loader = document.getElementById("loader");
  const content = document.getElementById("content");

  const MIN_TIME = 800; // ms
  const start = Date.now();

  const hideLoader = () => {
    const elapsed = Date.now() - start;
    const remaining = MIN_TIME - elapsed;

    setTimeout(() => {
      loader.style.opacity = "0"; // effet fondu
      setTimeout(() => {
        loader.style.display = "none";   // cacher complètement
        content.style.display = "block"; // afficher le contenu
      }, 500); // délai pour l’animation
    }, remaining > 0 ? remaining : 0);
  };

  // 👉 Appel correct de la fonction
  hideLoader();

  // Charger les produits après avoir caché le loader
  chargerProduits();
});
*/