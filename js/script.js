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

    // --- Animated Number Counter ---
    function animateCount(el, target, duration = 1500) {
        const start = 0;
        const startTime = performance.now();

        function update(currentTime) {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const currentValue = Math.floor(progress * target);
            el.textContent = target === 3 ? `${currentValue}+` : currentValue;

            if (progress < 1) {
                requestAnimationFrame(update);
            }
        }

        requestAnimationFrame(update);
    }

    // Trigger animation once .hero-stats is visible
    const statsSection = document.querySelector(".hero-stats");
    let statsAnimated = false;

    if (statsSection) {
        const statsObserver = new IntersectionObserver((entries) => {
            if (entries[0].isIntersecting && !statsAnimated) {
                const stats = statsSection.querySelectorAll(".stat-item span");
                animateCount(stats[0], 3);   // Years of Experience
                animateCount(stats[1], 16);  // Projects Done
                animateCount(stats[2], 8);   // Clients
                statsAnimated = true;
            }
        }, {
            threshold: 0.4
        });

        statsObserver.observe(statsSection);
    }
});