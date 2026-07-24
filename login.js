// login.js
const $ = id => document.getElementById(id);

// Charger les identifiants depuis le localStorage
// Si c'est la première fois, on utilise les identifiants par défaut
function getAdminCredentials() {
  const username = localStorage.getItem("admin_username");
  const password = localStorage.getItem("admin_password");
  
  // Si l'admin n'a jamais changé les identifiants, on utilise les valeurs par défaut
  return {
    username: username || "admin",
    password: password || "etoile2026"
  };
}

$("loginForm").addEventListener("submit", (e) => {
  e.preventDefault();

  const inputUsername = $("username").value.trim();
  const inputPassword = $("password").value.trim();
  
  // Récupérer les identifiants actuels
  const creds = getAdminCredentials();

  // Vérification
  if (inputUsername === creds.username && inputPassword === creds.password) {
    // On stocke le jeton de connexion
    localStorage.setItem("admin_logged_in", "true");
    // Redirection
    window.location.href = "admin.html";
  } else {
    // Erreur
    $("errorMsg").style.display = "block";
    $("loginForm").style.animation = "shake 0.4s";
    setTimeout(() => {
      $("loginForm").style.animation = "";
    }, 500);
  }
});

// Animation de secousse (identique à avant)
const style = document.createElement('style');
style.textContent = `
  @keyframes shake {
    0%, 100% { transform: translateX(0); }
    20%, 60% { transform: translateX(-10px); }
    40%, 80% { transform: translateX(10px); }
  }
`;
document.head.appendChild(style);