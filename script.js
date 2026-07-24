import { db, COL_PRODUITS_1, COL_PRODUITS_2, COL_COMMANDES } from "./firebase-config.js";
import { collection, onSnapshot, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-firestore.js";
// Dans la fonction chargerProduits() :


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
// Variable globale pour stocker tous les produits des deux collections
let tousLesProduits = {};

function chargerProduits() {
  console.log("Écoute de Firestore activée pour les deux collections...");
  
  return new Promise((resolve, reject) => {
    // Les deux collections que l'on veut lire
    const collections = [COL_PRODUITS_1, COL_PRODUITS_2];
    let collectionsChargees = 0;

    collections.forEach(colName => {
      const colRef = collection(db, colName);

      onSnapshot(colRef, (querySnapshot) => {
        console.log(`Mise à jour reçue pour ${colName} ! Docs:`, querySnapshot.size);

        // 1. Ajouter ou mettre à jour les produits dans notre liste globale
        querySnapshot.forEach((doc) => {
          tousLesProduits[doc.id] = doc.data();
        });

        // 2. Vider les sections HTML avant de tout redessiner
        ["brumes-list","huiles-list","parfums-list","accessoires-list","soins-list","beaute-list"].forEach(id => {
          const el = $(id);
          if (el) el.innerHTML = "";
        });

        // 3. Redessiner TOUS les produits fusionnés
        Object.values(tousLesProduits).forEach((prod) => {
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

          // Images : Récupération des images
          const img1 = prod.image1 || "assets/placeholder.jpg";
          const img2 = prod.image2 || img1;
          const img3 = prod.image3 || img1; 
          const img4 = prod.image4 || img1; 
          const img5 = prod.image5 || img1;
          const img6 = prod.image6 || img1;
          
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
      

        // 4. Messages si catégories vides
        ["brumes-list","huiles-list","parfums-list","accessoires-list","soins-list","beaute-list"].forEach(id => {
          const el = $(id);
          if (el && el.innerHTML.trim() === "") {
            el.innerHTML = "<p style='padding: 0 20px; color: #757575;'>Bientôt disponible.</p>";
          }
        });

        // 5. Réactiver les clics sur les boutons (+, -, panier)
        activerInteractions();

        // 6. Résoudre la promesse quand les deux collections ont répondu au moins une fois
        collectionsChargees++;
        if (collectionsChargees === collections.length) {
          resolve(); 
        }
        // Dans la fonction chargerProduits(), après la génération du HTML

// ... (à l'intérieur du onSnapshot, dans le rendu des produits)

// Calcul du stock restant
let stockRestant = 0;
let estEpuise = false;

if (prod.options && prod.options.length > 0) {
  // Calculer le stock total de toutes les options
  const stockTotal = prod.options.reduce((total, opt) => {
    const restant = (opt.stock || 0) - (opt.vendus || 0);
    return total + Math.max(0, restant);
  }, 0);
  stockRestant = stockTotal;
  estEpuise = stockTotal <= 0;
} else {
  // Produit simple
  stockRestant = (prod.stock || 0) - (prod.vendus || 0);
  estEpuise = stockRestant <= 0;
}

// Génération du HTML avec vérification du stock
const html = `
  <div class="product" 
       data-img1="${img1}" 
       data-img2="${img2}" 
       data-img3="${img3}" 
       data-img4="${img4}"
       data-img5="${img5}"
       data-img6="${img6}"
       data-stock="${stockRestant}">
    <div class="product-image-container">
      <img src="${img1}" class="img-display" alt="${nom}" loading="lazy">
      ${estEpuise ? '<div class="stock-badge">Épuisé</div>' : ''}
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
      <button class="add-cart" ${estEpuise ? 'disabled style="background:#ccc;cursor:not-allowed;"' : ''}>
        ${estEpuise ? 'Épuisé' : 'Ajouter au panier'}
      </button>
    </div>
  </div>`;

      }, (error) => {
        console.error(`Erreur Firestore pour ${colName} :`, error);
        reject(error);
      });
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

// Commande WhatsApp & Annulation (Modifiée pour la modale)
// -----------------------------
// Configuration du processus de commande
// -----------------------------
function setupCheckout() {
  const checkoutBtn = $("checkoutBtn");
  const clearBtn = $("clearCartBtn");
  
  // Éléments de la modale
  const modal = $("checkoutModal");
  const closeModalBtn = $("closeModalBtn");
  const confirmOrderBtn = $("confirmOrderBtn");
  const payLink = document.querySelector(".paylink"); // Le lien Wave
  const deliveryLocationSelect = $("deliveryLocation");
  
  const modalSubtotal = $("modal-subtotal");
  const modalDeliveryFee = $("modal-delivery-fee");
  const modalTotal = $("modal-total");

  // Fonction pour calculer le sous-total du panier
  const getSubtotal = () => cart.reduce((sum, item) => sum + (item.price * item.qty), 0);

  // Mettre à jour les montants dans la modale en direct
  const updateModalTotals = () => {
    const subtotal = getSubtotal();
    const deliveryFee = parseInt(deliveryLocationSelect.value) || 0;
    const total = subtotal + deliveryFee;

    modalSubtotal.innerText = subtotal.toLocaleString();
    modalDeliveryFee.innerText = deliveryFee.toLocaleString();
    modalTotal.innerText = total.toLocaleString();
    
    // Mettre à jour le lien Wave avec le montant total
    // (si votre lien Wave accepte des paramètres, sinon laissez tel quel)
    const waveUrl = "https://pay.wave.com/m/M_sn_rkpmVdAN4n4b/c/sn/";
    // Optionnel: si Wave permet de pré-remplir le montant, vous pouvez ajouter ?amount=xxx
    payLink.href = waveUrl;
  };

  // 1. Clic sur "Commander" dans le panier
  if (checkoutBtn) {
    checkoutBtn.onclick = () => {
      if (cart.length === 0) return alert("Votre panier est vide !");
      
      updateModalTotals();
      modal.classList.add("show");
      
      // Fermer le menu déroulant du panier
      const cartDropdown = $("cartDropdown");
      if (cartDropdown) cartDropdown.style.display = "none";
    };
  }

  // 2. Fermer la modale (Clic sur la croix)
  if (closeModalBtn) {
    closeModalBtn.onclick = () => {
      modal.classList.remove("show");
    };
  }

  // Fermer la modale si on clique en dehors
  window.onclick = (event) => {
    if (event.target === modal) {
      modal.classList.remove("show");
    }
  };

  // 3. Mettre à jour le total quand on change de lieu de livraison
  if (deliveryLocationSelect) {
    deliveryLocationSelect.onchange = updateModalTotals;
  }

  // 4. Le lien Wave s'ouvre dans un nouvel onglet
  if (payLink) {
    payLink.onclick = (e) => {
      // Ouvrir le lien dans un nouvel onglet
      window.open(payLink.href, '_blank');
      // Ne pas empêcher l'événement par défaut pour que le lien s'ouvre aussi normalement
    };
  }

  // 5. Confirmer la commande et envoyer sur WhatsApp + Firestore
  if (confirmOrderBtn) {
    confirmOrderBtn.onclick = async () => {
      const name = $("customerName").value.trim();
      const phone = $("customerPhone").value.trim();
      const deliveryFee = parseInt(deliveryLocationSelect.value) || 0;
      const paymentMethod = $("paymentMethod").value;
      
      const lieuLivraisonText = deliveryLocationSelect.options[deliveryLocationSelect.selectedIndex].text;

      if (!name || !phone) {
        return alert("Veuillez remplir votre nom et numéro de téléphone.");
      }

      const subtotal = getSubtotal();
      const finalTotal = subtotal + deliveryFee;

      // --- PRÉPARATION DES DONNÉES DE LA COMMANDE ---
      const orderData = {
        client: { nom: name, telephone: phone },
        livraison: { lieu: lieuLivraisonText },
       articles: cart.map(item => ({
    nom: item.name,
    variante: item.variant || "Standard",
    qty: item.qty,
    prixUnitaire: item.price,
    sousTotal: item.price * item.qty
  })),
        sousTotal: subtotal,
        fraisLivraison: deliveryFee,
        total: finalTotal,
        paiement: paymentMethod,
        statut: "nouvelle",
        createdAt: serverTimestamp()
      };

      // --- ENVOI DE LA COMMANDE DANS FIRESTORE ---
      confirmOrderBtn.innerText = "Enregistrement de la commande...";
      confirmOrderBtn.disabled = true;

      try {
        // Sauvegarde dans Firestore
        await addDoc(collection(db, COL_COMMANDES), orderData);
        
        // --- ENVOI DU MESSAGE WHATSAPP ---
        const message = `🛍️ *NOUVELLE COMMANDE - Parfumerie Étoile* 🛍️

👤 *Client* : ${name}
📞 *Téléphone* : ${phone}
📍 *Livraison* : ${lieuLivraisonText}
💳 *Paiement* : ${paymentMethod}

📦 *Articles commandés* :
${cart.map((item, i) => `${i+1}. ${item.name} - ${item.variant} x${item.qty} = ${(item.price * item.qty).toLocaleString()} FCFA`).join('\n')}

💰 *Sous-total* : ${subtotal.toLocaleString()} FCFA
🚚 *Frais de livraison* : ${deliveryFee.toLocaleString()} FCFA
💎 *TOTAL* : ${finalTotal.toLocaleString()} FCFA

✅ *Statut* : Nouvelle commande à traiter`;

        // Encoder le message pour WhatsApp
        const encodedMessage = encodeURIComponent(message);
        const whatsappNumber = "221771861785"; // Numéro du gérant
        const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodedMessage}`;

        // Ouvrir WhatsApp dans un nouvel onglet
        window.open(whatsappUrl, '_blank');

        // --- FINALISATION ---
        alert(`✅ Commande enregistrée avec succès !\n\nUn message a été envoyé au gérant via WhatsApp pour confirmation.`);
        
        // Réinitialiser l'interface
        cart = [];
        updateCart();
        modal.classList.remove("show");
        $("customerName").value = "";
        $("customerPhone").value = "";

      } catch(error) {
        console.error("Erreur lors de la sauvegarde de la commande :", error);
        alert("❌ Une erreur est survenue lors de l'enregistrement de la commande.");
      } finally {
        confirmOrderBtn.innerHTML = '<i class="fab fa-whatsapp"></i> Confirmer sur WhatsApp';
        confirmOrderBtn.disabled = false;
      }
    };
  }

  // 6. Bouton vider le panier
  if (clearBtn) {
    clearBtn.onclick = () => {
      if (cart.length === 0) return;
      if (confirm("Voulez-vous vraiment vider votre panier ?")) {
        cart = [];
        updateCart();
      }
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
// Fonction pour requérir l'envoi de l'e-mail au serveur
async function sendOrderConfirmationEmail(orderData, isWavePaid) {
    try {
        const response = await fetch('http://localhost:3000/api/send-order-email', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...orderData, isWavePaid })
        });
        
        const data = await response.json();
        if (data.success) {
            alert("Votre transaction est validée. Un récapitulatif a été transmis directement à la boutique !");
        }
    } catch (error) {
        console.error("Erreur de liaison backend pour le mail :", error);
        alert("Paiement reçu, mais une erreur technique a empêché l'envoi du mail automatique au gérant.");
    }
}

// ----------------------------------------------------
// TRAITEMENT DU RETOUR DEPUIS L'INTERFACES WAVE
// ----------------------------------------------------
window.addEventListener('DOMContentLoaded', () => {
    const urlParams = new URLSearchParams(window.location.search);
    
    if (urlParams.get('payment') === 'success') {
        const savedOrderStr = localStorage.getItem("pendingOrder");
        
        if (savedOrderStr) {
            const order = JSON.parse(savedOrderStr);
            
            // Déclenchement de la requête vers l'API d'envoi de mail
            sendOrderConfirmationEmail(order, true);

            // Restructuration et vidage du panier local
            cart = [];
            localStorage.removeItem("pendingOrder");
            if (typeof updateCart === "function") updateCart();
            
            // Nettoyage des paramètres de l'URL pour la stabilité de navigation
            window.history.replaceState({}, document.title, window.location.pathname);
        }
    } else if (urlParams.get('payment') === 'error') {
        alert("La procédure d'authentification ou le paiement Wave a échoué.");
        localStorage.removeItem("pendingOrder");
        window.history.replaceState({}, document.title, window.location.pathname);
    }
});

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