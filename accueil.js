document.addEventListener("DOMContentLoaded", () => {
    const heroImage = document.querySelector('.hero-image');
    const products = document.querySelectorAll('.product');

    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            // Si un produit entre dans l'écran
            if (entry.isIntersecting) {
                // 1. On affiche le produit
                entry.target.classList.add('visible');
                
                // 2. On affiche l'image fixe en même temps !
                if (heroImage) {
                    heroImage.classList.add('visible');
                }
            }
        });
    }, {
        threshold: 0.1 // Se déclenche très vite, dès que 10% d'un produit est visible
    });

    // On observe uniquement les produits
    products.forEach((el) => observer.observe(el));
});