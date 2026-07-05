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