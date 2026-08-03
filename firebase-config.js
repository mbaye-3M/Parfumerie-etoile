// firebase-config.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-firestore.js";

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
export const db = getFirestore(app);

// Définition des collections
export const COL_PRODUITS_1 = "produits_1";
export const COL_PRODUITS_2 = "produits_2"; 
export const COL_COMMANDES = "commandes";
export const COL_AVIS = "avis";