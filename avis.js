// avis.js
import { db, COL_AVIS } from "./firebase-config.js";
import { collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-firestore.js";

const $ = id => document.getElementById(id);
const form = $("avisForm");
const noteInput = $("note");
const messageBox = $("messageBox");
const submitBtn = $("submitBtn");

// --- Gestion des étoiles (Note) ---
const etoiles = document.querySelectorAll(".note-etoiles i");

etoiles.forEach(etoile => {
  etoile.addEventListener("click", () => {
    const valeur = parseInt(etoile.dataset.valeur);
    noteInput.value = valeur;
    
    // Mettre à jour l'affichage des étoiles
    etoiles.forEach((e, index) => {
      if (index < valeur) {
        e.className = "fa-solid fa-star active";
      } else {
        e.className = "fa-regular fa-star";
      }
    });
  });
  
  // Effet au survol
  etoile.addEventListener("mouseover", () => {
    const valeur = parseInt(etoile.dataset.valeur);
    etoiles.forEach((e, index) => {
      if (index < valeur) {
        e.className = "fa-solid fa-star active";
      } else {
        e.className = "fa-regular fa-star";
      }
    });
  });
  
  etoile.addEventListener("mouseout", () => {
    const valeur = parseInt(noteInput.value);
    etoiles.forEach((e, index) => {
      if (index < valeur) {
        e.className = "fa-solid fa-star active";
      } else {
        e.className = "fa-regular fa-star";
      }
    });
  });
});

// --- Envoi du formulaire ---
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  
  const prenom = $("prenom").value.trim();
  const nom = $("nom").value.trim();
  const produit = $("produit").value.trim();
  const note = parseInt(noteInput.value);
  const commentaire = $("commentaire").value.trim();
  
  // Vérifications
  if (!prenom || !nom || !produit || note === 0 || !commentaire) {
    showMessage("Veuillez remplir tous les champs et donner une note.", "error");
    return;
  }
  
  // Désactiver le bouton
  submitBtn.disabled = true;
  submitBtn.innerText = "Envoi en cours...";
  
  try {
    // Envoyer vers Firestore (collection "avis")
    await addDoc(collection(db, COL_AVIS), {
      prenom: prenom,
      nom: nom,
      nomComplet: prenom + " " + nom,
      produit: produit,
      note: note,
      commentaire: commentaire,
      date: serverTimestamp(),
      valide: false // Par défaut, en attente de validation
    });
    
    showMessage("✅ Merci pour votre avis ! Il sera publié après validation par notre équipe.", "success");
    form.reset();
    noteInput.value = 0;
    etoiles.forEach(e => e.className = "fa-regular fa-star");
    
  } catch (error) {
    console.error("Erreur:", error);
    showMessage("❌ Une erreur est survenue. Veuillez réessayer.", "error");
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerText = "Envoyer mon avis";
  }
});

function showMessage(text, type) {
  messageBox.className = "message-box " + type;
  messageBox.textContent = text;
  messageBox.style.display = "block";
  setTimeout(() => {
    messageBox.style.display = "none";
  }, 8000);
}