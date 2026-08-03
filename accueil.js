import { db, COL_AVIS } from "./firebase-config.js";
import { collection, query, where, onSnapshot, limit, orderBy } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-firestore.js";

let tousLesAvis = [];
let afficherTous = false;

function chargerAvisPublic() {
  // Récupérer uniquement les avis validés
  const q = query(
    collection(db, COL_AVIS), 
    where("valide", "==", true),
    orderBy("date", "desc")
  );
  
  onSnapshot(q, (snap) => {
    tousLesAvis = [];
    snap.forEach(d => {
      tousLesAvis.push({ id: d.id, ...d.data() });
    });
    
    afficherAvis();
  });
}

function afficherAvis() {
  const grid = document.getElementById("avis-grid");
  const footer = document.getElementById("avis-footer");
  
  // Déterminer combien afficher
  const aAfficher = afficherTous ? tousLesAvis : tousLesAvis.slice(0, 3);
  
  if (aAfficher.length === 0) {
    grid.innerHTML = '<p style="color: #ffd1dc;">Aucun avis pour le moment. Soyez le premier à partager votre expérience !</p>';
    footer.style.display = "none";
    return;
  }
  
  // Générer les cartes
  grid.innerHTML = aAfficher.map(avis => {
    const note = avis.note || 0;
    const etoiles = "⭐".repeat(note) + "☆".repeat(5 - note);
    
    return `
      <div class="avis-card-public">
        <div class="avis-etoiles">${etoiles}</div>
        <div class="avis-produit">📦 ${avis.produit || "Produit testé"}</div>
        <div class="avis-commentaire">"${avis.commentaire || ""}"</div>
        <div class="avis-client">— ${avis.nomComplet || avis.prenom || "Client"}</div>
      </div>
    `;
  }).join("");
  
  // Gérer le bouton "Voir tous"
  if (tousLesAvis.length > 3) {
    footer.style.display = "block";
    document.getElementById("voirTousAvis").innerText = afficherTous ? "Voir moins" : "Voir tous les avis";
  } else {
    footer.style.display = "none";
  }
}

// Gestion du bouton "Voir tous"
document.addEventListener("DOMContentLoaded", () => {
  const voirTousBtn = document.getElementById("voirTousAvis");
  if (voirTousBtn) {
    voirTousBtn.addEventListener("click", () => {
      afficherTous = !afficherTous;
      afficherAvis();
    });
  }
  
  chargerAvisPublic();
});
document.addEventListener("DOMContentLoaded", () => {
    const heroImage = document.querySelector('.hero-image');
    const productCards = document.querySelectorAll('.product-card');

    // Observer pour l'image de présentation
    const imageObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                imageObserver.unobserve(entry.target); // On arrête d'observer une fois visible
            }
        });
    }, { threshold: 0.2 });

    if (heroImage) imageObserver.observe(heroImage);

    // Observer pour les cartes produits avec un effet de cascade
    const cardsObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry, index) => {
            if (entry.isIntersecting) {
                // Ajoute un léger délai basé sur l'index de la carte pour un effet en cascade
                setTimeout(() => {
                    entry.target.classList.add('visible');
                }, index * 150); 
                
                cardsObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1 });

    productCards.forEach((card) => cardsObserver.observe(card));
});
