import { db, COL_PRODUITS_1, COL_PRODUITS_2, COL_COMMANDES, COL_AVIS } from "./firebase-config.js";
import { 
  collection, 
  onSnapshot, 
  doc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  serverTimestamp, 
  query, 
  orderBy 
} from "https://www.gstatic.com/firebasejs/9.22.2/firebase-firestore.js";

const $ = id => document.getElementById(id);
const qa = sel => Array.from(document.querySelectorAll(sel));

let produitsCache = {};   // id -> data
let commandesCache = {};  // id -> data
let optionRowCount = 0;

// ==========================================================
// Onglets
// ==========================================================
function setupTabs() {
  qa(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      qa(".tab-btn").forEach(b => b.classList.remove("active"));
      qa(".tab-panel").forEach(p => p.classList.remove("active"));
      btn.classList.add("active");
      $(`tab-${btn.dataset.tab}`).classList.add("active");
    });
  });
}

// ==========================================================
// Formulaire produit : options dynamiques
// ==========================================================
function addOptionRow(nom = "", stock = "") {
  optionRowCount++;
  const rowId = `opt-${optionRowCount}`;
  const wrapper = document.createElement("div");
  wrapper.className = "option-row";
  wrapper.id = rowId;
  wrapper.innerHTML = `
    <input type="text" class="opt-nom" placeholder="Nom (ex: Pack 1)" value="${nom}">
    <input type="number" class="opt-stock" placeholder="Stock" min="0" value="${stock}">
    <button type="button" class="remove-option-btn" title="Supprimer"><i class="fa-solid fa-trash"></i></button>
  `;
  wrapper.querySelector(".remove-option-btn").addEventListener("click", () => wrapper.remove());
  $("options-list").appendChild(wrapper);
}

function setupOptionsToggle() {
  const toggle = $("p-has-options");
  const stockSimpleGroup = $("stock-simple-group");
  const optionsGroup = $("options-group");

  toggle.addEventListener("change", () => {
    if (toggle.checked) {
      stockSimpleGroup.style.display = "none";
      optionsGroup.style.display = "block";
      if ($("options-list").children.length === 0) addOptionRow();
    } else {
      stockSimpleGroup.style.display = "block";
      optionsGroup.style.display = "none";
    }
  });

  $("add-option-btn").addEventListener("click", () => addOptionRow());
}

function resetForm() {
  $("product-form").reset();
  $("product-id").value = "";
  $("options-list").innerHTML = "";
  $("stock-simple-group").style.display = "block";
  $("options-group").style.display = "none";
  $("form-title").innerHTML = '<i class="fa-solid fa-circle-plus"></i> Ajouter un produit';
  $("submit-btn").innerText = "Enregistrer le produit";
  $("cancel-edit-btn").style.display = "none";
}

function fillFormForEdit(id) {
  const prod = produitsCache[id];
  if (!prod) return;

  $("product-id").value = id;
  $("p-nom").value = prod.nom || "";
  $("p-prix").value = prod.prix || 0;
  $("p-categorie").value = prod.categorie || "brumes";
  $("p-image").value = prod.image || "";

  const hasOptions = Array.isArray(prod.options) && prod.options.length > 0;
  $("p-has-options").checked = hasOptions;
  $("options-list").innerHTML = "";

  if (hasOptions) {
    $("stock-simple-group").style.display = "none";
    $("options-group").style.display = "block";
    prod.options.forEach(o => addOptionRow(o.nom, o.stock));
    $("p-stock").value = "";
  } else {
    $("stock-simple-group").style.display = "block";
    $("options-group").style.display = "none";
    $("p-stock").value = prod.stock || 0;
  }

  $("form-title").innerHTML = '<i class="fa-solid fa-pen"></i> Modifier le produit';
  $("submit-btn").innerText = "Mettre à jour le produit";
  $("cancel-edit-btn").style.display = "inline-block";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// ==========================================================
// Soumission du formulaire (ajout / mise à jour)
// ==========================================================
function setupProductForm() {
  $("product-form").addEventListener("submit", async (e) => {
    e.preventDefault();

    const id = $("product-id").value;
    const nom = $("p-nom").value.trim();
    const prix = parseInt($("p-prix").value) || 0;
    const categorie = $("p-categorie").value;
    const image = $("p-image").value.trim();
    const hasOptions = $("p-has-options").checked;

    if (!nom || prix <= 0) {
      alert("Merci de renseigner un nom et un prix valides.");
      return;
    }

    let payload = { nom, prix, categorie, image, updatedAt: serverTimestamp() };

    if (hasOptions) {
      const rows = qa("#options-list .option-row");
      const options = [];
      for (const row of rows) {
        const optNom = row.querySelector(".opt-nom").value.trim();
        const optStock = parseInt(row.querySelector(".opt-stock").value) || 0;
        if (!optNom) continue;

        // Si on modifie un produit existant, on conserve le compteur "vendus" déjà présent pour cette variante
        let vendus = 0;
        if (id && produitsCache[id] && Array.isArray(produitsCache[id].options)) {
          const existing = produitsCache[id].options.find(o => o.nom === optNom);
          if (existing) vendus = existing.vendus || 0;
        }
        options.push({ nom: optNom, stock: optStock, vendus });
      }

      if (options.length === 0) {
        alert("Ajoutez au moins une variante ou décochez « plusieurs variantes ».");
        return;
      }

      payload.options = options;
      payload.stock = null;
    } else {
      const stock = parseInt($("p-stock").value) || 0;
      let vendus = 0;
      if (id && produitsCache[id]) vendus = produitsCache[id].vendus || 0;
      payload.stock = stock;
      payload.options = [];
      // "vendus" et "revenu" sont conservés tels quels (mis à jour uniquement par les commandes)
    }

 try {
      if (id) {
        // MODIFICATION : on retrouve la collection d'origine du produit
        const collectionDuProduit = produitsCache[id].collectionOrigine;
        await updateDoc(doc(db, collectionDuProduit, id), payload);
      } else {
        // AJOUT : on force l'ajout dans la nouvelle collection
        payload.vendus = 0;
        payload.revenu = 0;
        payload.createdAt = serverTimestamp();
        await addDoc(collection(db, COL_PRODUITS_2), payload);
      }
      resetForm();
    } catch (err) {
      console.error(err);
      alert("Erreur lors de l'enregistrement du produit : " + err.message);
    }
  });

  $("cancel-edit-btn").addEventListener("click", resetForm);
}

// ==========================================================
// Liste des produits (temps réel) + suppression
// ==========================================================
function renderProductsList() {
  const container = $("products-list");
  const ids = Object.keys(produitsCache);

  if (ids.length === 0) {
    container.innerHTML = '<p class="empty-msg">Aucun produit enregistré pour le moment.</p>';
    return;
  }

  container.innerHTML = ids.map(id => {
    const p = produitsCache[id];
    const hasOptions = Array.isArray(p.options) && p.options.length > 0;

    let tagsHTML = "";
    if (hasOptions) {
      tagsHTML = p.options.map(o => {
        const restant = (o.stock || 0) - (o.vendus || 0);
        const epuise = restant <= 0;
        return `<span class="stock-tag ${epuise ? "epuise" : ""}">${o.nom}: ${epuise ? "épuisé" : restant + " restant(s)"}</span>`;
      }).join("");
    } else {
      const restant = (p.stock || 0) - (p.vendus || 0);
      const epuise = restant <= 0;
      tagsHTML = `<span class="stock-tag ${epuise ? "epuise" : ""}">${epuise ? "épuisé" : restant + " restant(s)"}</span>`;
    }

    return `
      <div class="product-admin-row">
        <div class="product-admin-thumb" style="${p.image ? `background-image:url('images/${p.image}')` : ""}">
          ${p.image ? "" : '<i class="fa-solid fa-image"></i>'}
        </div>
        <div class="product-admin-info">
          <h4>${p.nom}</h4>
          <div class="meta">${p.prix ? p.prix.toLocaleString() : 0} FCFA · ${p.categorie || "—"}</div>
          <div class="stock-tags">${tagsHTML}</div>
        </div>
        <div class="product-admin-actions">
          <button class="icon-btn edit" data-id="${id}" title="Modifier"><i class="fa-solid fa-pen"></i></button>
          <button class="icon-btn delete" data-id="${id}" title="Supprimer"><i class="fa-solid fa-trash"></i></button>
        </div>
      </div>`;
  }).join("");

  qa(".icon-btn.edit").forEach(btn => {
    btn.addEventListener("click", () => fillFormForEdit(btn.dataset.id));
  });
qa(".icon-btn.delete").forEach(btn => {
    btn.addEventListener("click", async () => {
      const p = produitsCache[btn.dataset.id];
      if (!confirm(`Supprimer définitivement "${p?.nom || "ce produit"}" ? Cette action est irréversible.`)) return;
      try {
        // On supprime le produit de sa collection spécifique
        await deleteDoc(doc(db, p.collectionOrigine, btn.dataset.id));
        // On l'enlève visuellement du cache
        delete produitsCache[btn.dataset.id];
        renderProductsList();
        renderStats();
      } catch (err) {
        alert("Erreur lors de la suppression : " + err.message);
      }
    });
  });
}

function renderStats() {
  console.log("=== RAFRAÎCHISSEMENT DES STATISTIQUES ===");
  
  // Récupérer les clés des produits
  const ids = Object.keys(produitsCache);
  let totalRevenu = 0;
  let totalUnites = 0;

  // 1. Calcul des totaux
  ids.forEach(id => {
    const p = produitsCache[id];
    totalRevenu += p.revenu || 0;
    totalUnites += p.vendus || 0;
  });

  // 2. Mise à jour des cartes du haut (Revenu, Unités, Commandes)
  const revenuEl = document.getElementById("stat-total-revenu");
  const unitesEl = document.getElementById("stat-total-unites");
  const commandesEl = document.getElementById("stat-total-commandes");

  if (revenuEl) revenuEl.innerText = totalRevenu.toLocaleString() + " FCFA";
  if (unitesEl) unitesEl.innerText = totalUnites.toLocaleString();
  if (commandesEl) commandesEl.innerText = Object.keys(commandesCache).length;

  // 3. Mise à jour du tableau "Ventes par produit"
  const tbody = document.getElementById("stats-table-body");
  if (!tbody) return;

  // Vider complètement le tableau avant de le remplir
  tbody.innerHTML = "";

  if (ids.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" class="empty-msg">Aucun produit enregistré.</td></tr>';
    return;
  }

  // 4. Créer les lignes du tableau
  ids.forEach(id => {
    const p = produitsCache[id];
    const vendus = p.vendus || 0;
    const revenu = p.revenu || 0;

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><strong>${p.nom}</strong></td>
      <td>${p.categorie || "—"}</td>
      <td>${vendus}</td>
      <td>${revenu.toLocaleString()} FCFA</td>
    `;
    tbody.appendChild(tr);
  });

  console.log(`✅ Mise à jour visuelle terminée : ${totalRevenu.toLocaleString()} FCFA`);
}
function ecouterProduits() {
  const collections = [COL_PRODUITS_1, COL_PRODUITS_2];
  produitsCache = {}; // On vide le cache avant de le remplir

  collections.forEach(colName => {
    onSnapshot(collection(db, colName), (snap) => {
      snap.forEach(d => { 
        // On stocke les données ET le nom de la collection d'origine
        produitsCache[d.id] = { ...d.data(), collectionOrigine: colName }; 
      });
      renderProductsList();
      renderStats();
    }, (err) => {
      console.error(`Erreur lecture produits (${colName}) :`, err);
      $("products-list").innerHTML = `<p class="empty-msg">Erreur de chargement : ${err.message}</p>`;
    });
  });
}

// ==========================================================
// Commandes (temps réel)
// ==========================================================
let filtreCommandeActuel = "toutes";

function formatDate(ts) {
  if (!ts || !ts.toDate) return "à l'instant";
  const d = ts.toDate();
  return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" }) +
    " à " + d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}
function nettoyerChaine(str) {
  if (!str) return "";
  return str.toLowerCase().trim().replace(/\s+/g, ' ');
}

// ==========================================================
// MISE À JOUR DES STATISTIQUES ET REVENUS (Version Robuste)
// ==========================================================
async function mettreAJourVentesEtRevenus(idCommande, nouveauStatut) {
  const commande = commandesCache[idCommande];
  if (!commande) return;

  console.log(`Mise à jour des ventes pour la commande ${idCommande} -> ${nouveauStatut}`);
  console.log('Articles:', commande.articles);

  // Si la commande passe de "nouvelle" à "traitee" -> on ajoute les ventes
  if (nouveauStatut === "traitee" && commande.statut !== "traitee") {
    const articles = commande.articles || [];
    
    for (const article of articles) {
      // 1. Normaliser le nom de l'article pour la recherche
      const nomProduitRecherche = nettoyerChaine(article.nom);
      
      // 2. Chercher le produit dans le cache en utilisant la normalisation
      let productId = null;
      for (const id in produitsCache) {
        const nomCache = nettoyerChaine(produitsCache[id].nom);
        if (nomCache === nomProduitRecherche) {
          productId = id;
          break;
        }
      }
      
      if (productId) {
        const produit = produitsCache[productId];
        
        // On récupère le prix depuis le produit enregistré
        const prixUnitaire = produit.prix || 0; 
        const qty = article.qty || 1;
        const sousTotal = prixUnitaire * qty;
        
        console.log(`✅ Produit trouvé : "${produit.nom}" -> +${qty} unités (${sousTotal} FCFA)`);

        // Mise à jour du produit
        const miseAJour = {};
        
        // CORRECTION : On vérifie formellement que produit.options est un tableau
        if (Array.isArray(produit.options) && produit.options.length > 0) {
          // Produit avec variantes
          const options = produit.options.map(opt => {
            const optNom = nettoyerChaine(opt.nom);
            const articleVariant = nettoyerChaine(article.variante || "Standard");
            
            if (optNom === articleVariant) {
              return {
                ...opt,
                vendus: (opt.vendus || 0) + qty
              };
            }
            return opt;
          });
          miseAJour.options = options;
        } else {
          // Produit simple (ou format non reconnu)
          miseAJour.vendus = (produit.vendus || 0) + qty;
        }
        
        // Mise à jour du revenu total
        miseAJour.revenu = (produit.revenu || 0) + sousTotal;
        
        // Appliquer la mise à jour dans Firestore
        try {
          await updateDoc(doc(db, produit.collectionOrigine, productId), miseAJour);
          // Mettre à jour le cache local immédiatement
          produitsCache[productId] = {
            ...produitsCache[productId],
            ...miseAJour
          };
        } catch (err) {
          console.error("Erreur mise à jour ventes:", err);
        }
      } else {
        console.warn(`❌ Produit NON TROUVÉ dans le cache: "${article.nom}"`);
      }
    }
  }
  
  // Si la commande passe de "traitee" à "nouvelle" -> on retire les ventes
  if (nouveauStatut === "nouvelle" && commande.statut === "traitee") {
    const articles = commande.articles || [];
    
    for (const article of articles) {
      const nomProduitRecherche = nettoyerChaine(article.nom);
      
      let productId = null;
      for (const id in produitsCache) {
        const nomCache = nettoyerChaine(produitsCache[id].nom);
        if (nomCache === nomProduitRecherche) {
          productId = id;
          break;
        }
      }
      
      if (productId) {
        const produit = produitsCache[productId];
        const prixUnitaire = produit.prix || 0;
        const qty = article.qty || 1;
        const sousTotal = prixUnitaire * qty;
        
        const miseAJour = {};
        
        // CORRECTION : On vérifie formellement que produit.options est un tableau
        if (Array.isArray(produit.options) && produit.options.length > 0) {
          const options = produit.options.map(opt => {
            const optNom = nettoyerChaine(opt.nom);
            const articleVariant = nettoyerChaine(article.variante || "Standard");
            
            if (optNom === articleVariant) {
              return {
                ...opt,
                vendus: Math.max(0, (opt.vendus || 0) - qty)
              };
            }
            return opt;
          });
          miseAJour.options = options;
        } else {
          miseAJour.vendus = Math.max(0, (produit.vendus || 0) - qty);
        }
        
        miseAJour.revenu = Math.max(0, (produit.revenu || 0) - sousTotal);
        
        try {
          await updateDoc(doc(db, produit.collectionOrigine, productId), miseAJour);
          produitsCache[productId] = {
            ...produitsCache[productId],
            ...miseAJour
          };
        } catch (err) {
          console.error("Erreur mise à jour ventes:", err);
        }
      }
    }
  }
}
// Modifier le gestionnaire d'événements des boutons de statut
function renderOrders() {
  const container = $("orders-list");
  let ids = Object.keys(commandesCache);

  if (filtreCommandeActuel !== "toutes") {
    ids = ids.filter(id => (commandesCache[id].statut || "nouvelle") === filtreCommandeActuel);
  }

  if (ids.length === 0) {
    container.innerHTML = '<p class="empty-msg">Aucune commande pour le moment.</p>';
    return;
  }

  container.innerHTML = ids.map(id => {
    const o = commandesCache[id];
    const statut = o.statut || "nouvelle";
    const client = o.client || {};
    const livraison = o.livraison || {};
    const articles = o.articles || [];

    const itemsHTML = articles.map(a => `
      <div class="order-item-row">
        <span class="name">${a.nom} <span class="variant">${a.variante && a.variante !== "Standard" ? "(" + a.variante + ")" : ""} x${a.qty}</span></span>
        <span>${(a.sousTotal || a.prixUnitaire * a.qty).toLocaleString()} F</span>
      </div>`).join("");

    return `
      <div class="order-card ${statut}">
        <div class="order-card-header">
          <div>
            <div class="order-client">${client.nom || "Client"}</div>
            <div class="order-phone"><i class="fa-solid fa-phone"></i> ${client.telephone || "—"}</div>
          </div>
          <div style="text-align:right;">
            <span class="order-payment-tag ${o.paiement}">${o.paiement || "—"}</span>
            <div class="order-date">${formatDate(o.createdAt)}</div>
          </div>
        </div>

        <div class="order-items">${itemsHTML}</div>

        <div class="order-totals"><span>Sous-total</span><span>${(o.sousTotal || 0).toLocaleString()} FCFA</span></div>
        <div class="order-totals"><span>Livraison</span><span>${(o.fraisLivraison || 0).toLocaleString()} FCFA</span></div>
        <div class="order-totals final"><span>Total</span><span>${(o.total || 0).toLocaleString()} FCFA</span></div>

        <div class="order-footer">
          <span class="order-location"><i class="fa-solid fa-location-dot"></i> ${livraison.lieu || "—"}</span>
            <div style="display: flex; gap: 8px; flex-wrap: wrap;">
    
    <button class="review-request-btn" 
            data-phone="${client.telephone || ''}" 
            data-prenom="${client.nom ? client.nom.split(' ')[0] : 'Client'}"
            title="Envoyer un WhatsApp pour demander un avis">
      <i class="fab fa-whatsapp" style="color: #25D366; font-size: 1.2rem;"></i> Avis
    </button>
          <button class="status-btn ${statut}" data-id="${id}" data-statut="${statut}">
            ${statut === "nouvelle" ? "Marquer comme traitée" : "Traitée ✓"}
          </button>
        </div>
      </div>`;
  }).join("");

  qa(".status-btn").forEach(btn => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.id;
      const ancienStatut = btn.dataset.statut;
      const nouveauStatut = ancienStatut === "nouvelle" ? "traitee" : "nouvelle";
      
      try {
        btn.disabled = true;
        btn.innerText = "Traitement...";
        
        // 1. CALCULER LES REVENUS EN PREMIER
        // Cela garantit que la fonction a accès à l'ancien statut avant modification
        await mettreAJourVentesEtRevenus(id, nouveauStatut);
        
        // 2. METTRE À JOUR FIRESTORE ENSUITE
        await updateDoc(doc(db, COL_COMMANDES, id), { statut: nouveauStatut });
        
        // Les écouteurs onSnapshot (ecouterCommandes et ecouterProduits) 
        // se chargeront de mettre à jour l'interface automatiquement !
        
      } catch (err) {
        console.error("Erreur:", err);
        alert("Erreur : " + err.message);
      } finally {
        btn.disabled = false;
      }
    });
  });
  // À ajouter dans la fonction renderOrders(), après qa(".status-btn")
qa(".review-request-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    const phone = btn.dataset.phone;
    const prenom = btn.dataset.prenom;
    
    // Vérifier si le numéro est valide
    if (!phone || phone === "—") {
      alert("Numéro de téléphone non disponible pour ce client.");
      return;
    }
    
    // Nettoyer le numéro (enlever les espaces, +, etc.)
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    const lienAvis = "http://127.0.0.1/parfum/admin.html"; // À remplacer par votre URL réelle
    
    const message = encodeURIComponent(
      `Bonjour ${prenom} ! 🌸\n\nMerci pour votre achat chez Parfumerie Étoile. Nous serions ravis de connaître votre avis sur le(s) produit(s) que vous avez testés.\n\nVotre retour est très important pour nous aider à nous améliorer.\n\n👉 Cliquez sur ce lien pour laisser votre avis : ${lienAvis}\n\nMerci d'avance pour votre précieux retour ! 🙏`
    );
    
    // Ouvrir WhatsApp
    window.open(`https://wa.me/${cleanPhone}?text=${message}`, '_blank');
  });
});
}
function updateBadge() {
  const nouvelles = Object.values(commandesCache).filter(o => (o.statut || "nouvelle") === "nouvelle").length;
  const badge = $("badge-commandes");
  if (nouvelles > 0) {
    badge.style.display = "inline-block";
    badge.innerText = String(nouvelles);
  } else {
    badge.style.display = "none";
  }
  $("stat-total-commandes").innerText = String(Object.keys(commandesCache).length);
}

function ecouterCommandes() {
  const commandesQuery = query(collection(db, COL_COMMANDES), orderBy("createdAt", "desc"));
  onSnapshot(commandesQuery, (snap) => {
    commandesCache = {};
    snap.forEach(d => { commandesCache[d.id] = d.data(); });
    renderOrders();
    updateBadge();
  }, (err) => {
    console.error("Erreur lecture commandes :", err);
    $("orders-list").innerHTML = `<p class="empty-msg">Erreur de chargement : ${err.message}</p>`;
  });
}

function setupOrderFilters() {
  qa(".filter-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      qa(".filter-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      filtreCommandeActuel = btn.dataset.filter;
      renderOrders();
    });
  });
}

// ==========================================================
// Initialisation
// ==========================================================
window.addEventListener("DOMContentLoaded", () => {
  setupTabs();
  setupOptionsToggle();
  setupProductForm();
  setupOrderFilters();
  setupAvisFilters();
  ecouterProduits();
  ecouterCommandes();
  ecouterAvis();
});
// ==========================================================
// GESTION DES AVIS (Admin)
// ==========================================================
let avisCache = {};
let filtreAvisActuel = "tous";

function ecouterAvis() {
  onSnapshot(collection(db, COL_AVIS), (snap) => {
    avisCache = {};
    let enAttenteCount = 0;
    
    snap.forEach(d => {
      const data = d.data();
      avisCache[d.id] = { ...data, id: d.id };
      if (!data.valide) enAttenteCount++;
    });
    
    // Mettre à jour le badge
    const badge = $("badge-avis");
    if (enAttenteCount > 0) {
      badge.style.display = "inline-block";
      badge.innerText = String(enAttenteCount);
    } else {
      badge.style.display = "none";
    }
    
    // Mettre à jour le compteur du filtre
    const countEl = document.getElementById("count-en-attente");
    if (countEl) countEl.innerText = enAttenteCount;
    
    renderAvis();
  });
}

function renderAvis() {
  const container = $("avis-list");
  let ids = Object.keys(avisCache);
  
  // Filtrer
  if (filtreAvisActuel === "en_attente") {
    ids = ids.filter(id => !avisCache[id].valide);
  } else if (filtreAvisActuel === "publies") {
    ids = ids.filter(id => avisCache[id].valide);
  }
  
  // Trier par date (plus récent d'abord)
  ids.sort((a, b) => {
    const dateA = avisCache[a].date ? avisCache[a].date.toDate() : new Date(0);
    const dateB = avisCache[b].date ? avisCache[b].date.toDate() : new Date(0);
    return dateB - dateA;
  });
  
  if (ids.length === 0) {
    container.innerHTML = '<p class="empty-msg">Aucun avis à afficher.</p>';
    return;
  }
  
  container.innerHTML = ids.map(id => {
    const a = avisCache[id];
    const statut = a.valide ? "publie" : "en_attente";
    const dateStr = a.date ? formatDate(a.date) : "Date inconnue";
    
    return `
      <div class="avis-card-admin ${statut}">
        <div class="avis-header">
          <div class="avis-note">${"⭐".repeat(a.note || 0)}</div>
          <div class="avis-auteur">${a.nomComplet || a.prenom + " " + a.nom}</div>
        </div>
        <div class="avis-produit">📦 Produit : ${a.produit || "Non spécifié"}</div>
        <div class="avis-commentaire">"${a.commentaire || "Aucun commentaire"}"</div>
        <div class="avis-date">${dateStr}</div>
        <div class="avis-actions">
          ${!a.valide ? `
            <button class="btn-publier" data-id="${id}">✅ Publier</button>
            <button class="btn-refuser" data-id="${id}">❌ Refuser</button>
          ` : `
            <button class="btn-cacher" data-id="${id}">⬅️ Cacher</button>
          `}
        </div>
      </div>
    `;
  }).join("");
  
  // Gestion des actions
  document.querySelectorAll(".btn-publier").forEach(btn => {
    btn.addEventListener("click", async () => {
      await updateDoc(doc(db, COL_AVIS, btn.dataset.id), { valide: true });
    });
  });
  
  document.querySelectorAll(".btn-refuser").forEach(btn => {
    btn.addEventListener("click", async () => {
      if (confirm("Voulez-vous vraiment refuser cet avis ? Il sera supprimé.")) {
        await deleteDoc(doc(db, COL_AVIS, btn.dataset.id));
      }
    });
  });
  
  document.querySelectorAll(".btn-cacher").forEach(btn => {
    btn.addEventListener("click", async () => {
      if (confirm("Voulez-vous vraiment cacher cet avis de la page publique ?")) {
        await updateDoc(doc(db, COL_AVIS, btn.dataset.id), { valide: false });
      }
    });
  });
}

function setupAvisFilters() {
  document.querySelectorAll("[data-filter-avis]").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-filter-avis]").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      filtreAvisActuel = btn.dataset.filterAvis;
      renderAvis();
    });
  });
}

// Appeler dans l'initialisation
// ecouterAvis();
// setupAvisFilters();