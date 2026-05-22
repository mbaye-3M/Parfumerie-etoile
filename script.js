// -----------------------------
// Imports Firebase (CDN modules)
// -----------------------------
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-app.js";
import { getFirestore, collection, onSnapshot } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-firestore.js";

// -----------------------------
// Config Firebase
// -----------------------------
const firebaseConfig = {
  apiKey: "AIzaSyAspNNzrX3_uTwmeAzqI4qIvoKyVnE0HaY",
  authDomain: "parfumerie-etoile.firebaseapp.com",
  projectId: "parfumerie-etoile",
  storageBucket: "parfumerie-etoile.firebasestorage.app",
  messagingSenderId: "330442795537",
  appId: "1:330442795537:web:38b8093a8a58edc9ed1fb0",
  measurementId: "G-5D4F158V6F"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// -----------------------------
// État global et Helpers
// -----------------------------
let cart = [];;
const $ = id => document.getElementById(id);
const q = sel => document.querySelector(sel);
const qa = sel => Array.from(document.querySelectorAll(sel));

// -----------------------------
// Gestion du Header au Scroll
// -----------------------------
function setupScrollEffects() {
  window.addEventListener('scroll', () => {
    const header = $('mainHeader');
    if (!header) return;
    if (window.scrollY > 50) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  });
}

// -----------------------------
// Charger produits depuis Firestore (Temps réel)
// -----------------------------
function chargerProduits() {
  console.log("Écoute de Firestore activée...");
  
  return new Promise((resolve, reject) => {
    const colRef = collection(db, "produits_1"); 

    onSnapshot(colRef, (querySnapshot) => {
      console.log("Mise à jour reçue ! Docs:", querySnapshot.size);

      // Vider les sections avant de les remplir
      ["brumes-list","huiles-list","parfums-list","accessoires-list","soins-list","beaute-list"].forEach(id => {
        const el = $(id);
        if (el) el.innerHTML = "";
      });

      querySnapshot.forEach((doc) => {
        const prod = doc.data();
        const nom = prod.nom || "Produit";
        const prix = prod.prix || "0";
        const categorie = (prod.categorie || "").trim().toLowerCase();

        // Gestion des options (variants)
        let optionsHTML = "";
        if (prod.options) {
          const opts = String(prod.options).split(",");
          optionsHTML = `<div class="options">` +
            opts.map((o, i) => `<div class="option ${i===0?'selected':''}">${o.trim()}</div>`).join("") +
            `</div>`;
        }

        // Images : Récupération des 4 images
        const img1 = prod.image1 || "assets/placeholder.jpg";
        const img2 = prod.image2 || img1;
        const img3 = prod.image3 || img1; 
        const img4 = prod.image4 || img1; 
        const img5 = prod.image5 ||img1;
        const img6 = prod.image6 ||img1;
        

        // Structure HTML modifiée pour supporter le changement d'image sur clic
        const html = `
          <div class="product" 
               data-img1="${img1}" 
               data-img2="${img2}" 
               data-img3="${img3}" 
               data-img4="${img4}"
               data-img5="${img5}"
               data-img6="${img6}">
            <div class="product-image-container">
              <img src="${img1}" class="img-display" alt="${nom}" loading="lazy">
            </div>
            <div class="product-info">
              <h3>${nom}</h3>
              ${optionsHTML}
              <div class="quantity">
                <button class="minus">-</button>
                <span class="qty">1</span>
                <button class="plus">+</button>
              </div>
              <p class="price">${prix} FCFA</p>
              <button class="add-cart">Ajouter au panier</button>
            </div>
          </div>`;

        // Tri par catégorie
        const targetList = $(`${categorie}-list`);
        if (targetList) targetList.innerHTML += html;
      });

      // Messages si catégories vides
      ["brumes-list","huiles-list","parfums-list","accessoires-list","soins-list","beaute-list"].forEach(id => {
        const el = $(id);
        if (el && el.innerHTML.trim() === "") {
          el.innerHTML = "<p style='padding: 0 20px; color: #757575;'>Bientôt disponible.</p>";
        }
      });

      activerInteractions();
      resolve(); 

    }, (error) => {
      console.error("Erreur Firestore :", error);
      reject(error);
    });
  });
}
// Mise à jour visuelle du panier
function updateCart() {
  const itemsEl = $("cart-items");
  const totalEl = $("total-price");
  const counts = [$("cart-count"), $("cart-count-float")];

  if (!itemsEl || !totalEl) return;

  localStorage.setItem('parfumerie_cart', JSON.stringify(cart));

  itemsEl.innerHTML = "";
  let total = 0, count = 0;

  if (cart.length === 0) {
    itemsEl.innerHTML = '<p class="empty-msg">Votre panier est vide.</p>';
  } else {
      // Dans le JS, on injecte désormais les bonnes classes CSS !
    cart.forEach((i, index) => {
      total += i.price * i.qty;
      count += i.qty;
      itemsEl.innerHTML += `
        <div class="cart-item-row">
          <div class="cart-item-info">
            <span class="cart-item-name">${i.name}</span>
            <span class="cart-item-details">${i.variant} x${i.qty}</span>
          </div>
          <span class="cart-item-price">${(i.price * i.qty).toLocaleString()} F</span>
        </div>`;
    });
  }

  counts.forEach(c => { if (c) c.innerText = String(count); });
  totalEl.innerText = total.toLocaleString();
}

// Commande WhatsApp & Annulation
function setupCheckout() {
  const checkoutBtn = $("checkoutBtn");
  const clearBtn = $("clearCartBtn");

  if (checkoutBtn) {
    checkoutBtn.onclick = () => {
      if (cart.length === 0) return alert("Votre panier est vide !");
      
      let msg = " *Bonjour Parfumerie Étoile je souhaite commander* \n\n";
      cart.forEach(i => {
        msg += ` *${i.name}*\n ${i.variant} x${i.qty} = ${i.price * i.qty} FCFA\n\n`;
      });
      msg += ` *TOTAL : ${$("total-price").innerText} FCFA*`;
      
      window.open(`https://wa.me/221771861785?text=${encodeURIComponent(msg)}`);
    };
  }

  if (clearBtn) {
    clearBtn.onclick = () => {
        cart = [];
        updateCart();
    };
  }
}
// -----------------------------
// Interactions (Quantité, Options, Panier)
// -----------------------------
function activerInteractions() {
  // Gestion du +
  qa('.plus').forEach(b => {
    b.onclick = (e) => {
      const qtyEl = e.target.previousElementSibling;
      if (qtyEl) qtyEl.innerText = String(parseInt(qtyEl.innerText || "1") + 1);
    };
  });

  // Gestion du -
  qa('.minus').forEach(b => {
    b.onclick = (e) => {
      const qtyEl = e.target.nextElementSibling;
      if (!qtyEl) return;
      const val = parseInt(qtyEl.innerText || "1");
      if (val > 1) qtyEl.innerText = String(val - 1);
    };
  });

  // Sélection des options et changement d'image automatique
  qa(".option").forEach(o => {
    o.onclick = () => {
      const parent = o.parentElement;
      const productCard = o.closest('.product');
      if (!parent || !productCard) return;

      // 1. Gérer l'apparence visuelle de la sélection
      parent.querySelectorAll(".option").forEach(x => x.classList.remove("selected"));
      o.classList.add("selected");

      // 2. Changer l'image en fonction de l'index de l'option cliquée
      // On convertit la collection en Array pour trouver l'index
      const allOptions = Array.from(parent.querySelectorAll('.option'));
      const index = allOptions.indexOf(o) + 1; // Index 0 devient 1 (image1)
      
      // On récupère l'URL correspondante stockée dans le data-attribute de la carte
      const newImgSrc = productCard.dataset['img' + index];
      const mainImg = productCard.querySelector('.img-display');
      
      if (newImgSrc && mainImg) {
        mainImg.style.opacity = "0.5"; // Petit effet de fondu pour la transition
        setTimeout(() => {
          mainImg.src = newImgSrc;
          mainImg.style.opacity = "1";
        }, 150);
      }
    };
  });

  // Ajouter au panier
  qa(".add-cart").forEach(btn => {
    btn.onclick = (e) => {
      const p = e.target.closest(".product");
      if (!p) return;
      const name = p.querySelector("h3")?.innerText || "Produit";
      const priceText = p.querySelector(".price")?.innerText || "0";
      const price = parseInt(priceText.replace(/\D/g, "")) || 0;
      const qty = parseInt(p.querySelector(".qty")?.innerText || "1") || 1;
      const variant = p.querySelector(".option.selected")?.innerText || "Standard";

      const item = { name, price, qty, variant };
      const target = cart.find(i => i.name === item.name && i.variant === item.variant);
      
      if (target) {
        target.qty += item.qty;
      } else {
        cart.push(item);
      }
      
      updateCart();

      // Feedback visuel de succès
      btn.innerText = "Ajouté ✓";
      btn.style.background = "#4CAF50";
      setTimeout(() => {
        btn.innerText = "Ajouter au panier";
        btn.style.background = ""; 
      }, 900);
    };
  });
}


// -----------------------------
// UI Handlers (Menu & Panier)
// -----------------------------
function setupUIHandlers() {
  const cartBtn = $("cartBtn");
  const floating = $("floatingCart");
  const menuBtn = $("menuBtn");
  const closeBtn = $("closeBtn");

  const toggleCart = () => {
    const d = $("cartDropdown");
    if (!d) return;
    d.style.display = d.style.display === "block" ? "none" : "block";
  };

  if (cartBtn) cartBtn.onclick = toggleCart;
  if (floating) floating.onclick = toggleCart;
  
  if (menuBtn) menuBtn.onclick = () => $("menu").classList.add("open");
  if (closeBtn) closeBtn.onclick = () => $("menu").classList.remove("open");
  
  // Fermer le menu si on clique sur un lien
  qa(".menu-link").forEach(link => {
    link.onclick = () => $("menu").classList.remove("open");
  });
}

// -----------------------------
// Loader
// -----------------------------
function hideLoader() {
  const loader = $("loader");
  const content = $("content");
  if (loader) {
    loader.style.opacity = "0";
    setTimeout(() => { 
      loader.style.display = "none"; 
      if (content) content.style.display = "block"; 
    }, 400);
  }
}

// -----------------------------
// Initialisation après chargement du DOM
// -----------------------------
window.addEventListener("DOMContentLoaded", () => {
  setupScrollEffects();
  setupUIHandlers();
  setupCheckout();

  // Charger produits et cacher le loader ensuite
  chargerProduits().then(() => {
    hideLoader();
  }).catch((err) => {
    console.error("Erreur lors de l'initialisation :", err);
    hideLoader(); // On cache quand même le loader même en cas d'erreur
  });
});