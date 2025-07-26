document.addEventListener("DOMContentLoaded", () => {
    // --- Navbar Logic ---
    const hamburger = document.querySelector(".hamburger");
    const navLinksContainer = document.querySelector(".nav-links-container");

    if (hamburger && navLinksContainer) {
        hamburger.addEventListener("click", () => {
            hamburger.classList.toggle("active");
            navLinksContainer.classList.toggle("active");
        });
    }

    // --- Scroll Animation Logic ---
    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("visible");
                    observer.unobserve(entry.target); // Optional: stop observing once visible
                }
            });
        }, {
        threshold: 0.1
    } // Trigger when 10% of the element is visible
    );

    document.querySelectorAll(".animate-on-scroll").forEach((el) => {
        observer.observe(el);
    });

    // --- Card Hover Glow Effect ---
    document.querySelectorAll('.card').forEach(card => {
        card.onmousemove = e => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            card.style.setProperty('--mouse-x', `${x}px`);
            card.style.setProperty('--mouse-y', `${y}px`);
        };
    });
});