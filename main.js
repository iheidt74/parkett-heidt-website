import './style.css';

document.addEventListener('DOMContentLoaded', () => {
  const toggleBtn = document.querySelector('.mobile-nav-toggle');
  const navLinks = document.querySelector('.nav-links');
  const dropdown = document.querySelector('.dropdown');
  const dropbtn = document.querySelector('.dropbtn');

  // --- Inject mobile-only elements ---
  if (window.innerWidth <= 768 || true) { // Always inject, CSS hides on desktop
    // 1. Close button (X) for Level 1
    const closeBtn = document.createElement('button');
    closeBtn.className = 'mobile-close-btn';
    closeBtn.innerHTML = '<i class="fas fa-times"></i>';
    closeBtn.setAttribute('aria-label', 'Menü schließen');
    document.body.appendChild(closeBtn);

    // 2. Kontakt CTA button at bottom
    const kontaktCta = document.createElement('div');
    kontaktCta.className = 'mobile-kontakt-cta';
    kontaktCta.innerHTML = '<a href="/kontakt.html">Kontakt</a>';
    document.body.appendChild(kontaktCta);

    // 3. Back button for Level 2 (submenu)
    const backBtn = document.createElement('button');
    backBtn.className = 'mobile-back-btn';
    backBtn.innerHTML = '<i class="fas fa-chevron-left"></i> zurück';
    document.body.appendChild(backBtn);

    // 4. Close button (X) for Level 2
    const backCloseBtn = document.createElement('button');
    backCloseBtn.className = 'mobile-back-btn-close';
    backCloseBtn.innerHTML = '<i class="fas fa-times"></i>';
    backCloseBtn.setAttribute('aria-label', 'Menü schließen');
    document.body.appendChild(backCloseBtn);

    // --- Functions ---
    function openNav() {
      navLinks.classList.add('active');
      toggleBtn.querySelector('i').className = 'fas fa-times';
      closeBtn.style.display = 'flex';
      kontaktCta.style.display = 'block';
      document.body.style.overflow = 'hidden';
      // Hide back button elements (Level 2 not open yet)
      backBtn.style.display = 'none';
      backCloseBtn.style.display = 'none';
    }

    function closeNav() {
      navLinks.classList.remove('active');
      if (dropdown) dropdown.classList.remove('active');
      toggleBtn.querySelector('i').className = 'fas fa-bars';
      closeBtn.style.display = 'none';
      kontaktCta.style.display = 'none';
      backBtn.style.display = 'none';
      backCloseBtn.style.display = 'none';
      document.body.style.overflow = '';
    }

    function openSubmenu() {
      if (dropdown) {
        dropdown.classList.add('active');
        // Switch to Level 2 UI
        closeBtn.style.display = 'none';
        backBtn.style.display = 'flex';
        backCloseBtn.style.display = 'flex';
      }
    }

    function closeSubmenu() {
      if (dropdown) {
        dropdown.classList.remove('active');
        // Switch back to Level 1 UI
        closeBtn.style.display = 'flex';
        backBtn.style.display = 'none';
        backCloseBtn.style.display = 'none';
      }
    }

    // --- Event Listeners ---
    
    // Hamburger toggle
    if (toggleBtn && navLinks) {
      toggleBtn.addEventListener('click', () => {
        if (navLinks.classList.contains('active')) {
          closeNav();
        } else {
          openNav();
        }
      });
    }

    // Close button (X) on Level 1
    closeBtn.addEventListener('click', closeNav);

    // Kontakt CTA closes nav
    kontaktCta.querySelector('a').addEventListener('click', () => {
      closeNav();
    });

    // Dropdown button opens Level 2
    if (dropbtn) {
      dropbtn.addEventListener('click', (e) => {
        if (window.innerWidth <= 768) {
          e.preventDefault();
          openSubmenu();
        }
      });
    }

    // Back button returns to Level 1
    backBtn.addEventListener('click', closeSubmenu);

    // Close button (X) on Level 2 closes everything
    backCloseBtn.addEventListener('click', closeNav);

    // Close nav when clicking a regular (non-dropdown) link
    navLinks.querySelectorAll('a:not(.dropbtn)').forEach(link => {
      link.addEventListener('click', () => {
        if (window.innerWidth <= 768) {
          closeNav();
        }
      });
    });

    // Close on resize to desktop
    window.addEventListener('resize', () => {
      if (window.innerWidth > 768) {
        closeNav();
      }
    });

    // Initially hide mobile elements
    closeBtn.style.display = 'none';
    kontaktCta.style.display = 'none';
    backBtn.style.display = 'none';
    backCloseBtn.style.display = 'none';
  }

  // Cookie Banner Logic
  const cookieBanner = document.getElementById('cookie-banner');
  const acceptBtn = document.getElementById('accept-cookies');

  if (cookieBanner && acceptBtn) {
    if (!localStorage.getItem('cookiesAccepted')) {
      cookieBanner.style.display = 'block';
    }

    acceptBtn.addEventListener('click', () => {
      localStorage.setItem('cookiesAccepted', 'true');
      cookieBanner.style.display = 'none';
    });
  }
});

// --- Sitewide quote actions on subpages (home has its own, the configurator needs none) ---
document.addEventListener('DOMContentLoaded', () => {
  const body = document.body;
  if (body.classList.contains('home-v2') || document.querySelector('.konfig-wrapper')) return;
  const phoneSvg = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg>';

  const headerRow = document.querySelector('.site-header .nav-container');
  if (headerRow && !headerRow.querySelector('.header-quote')) {
    const cta = document.createElement('a');
    cta.className = 'header-quote';
    cta.href = '/konfigurator.html';
    cta.textContent = 'Angebot anfordern';
    headerRow.appendChild(cta);
  }

  const bar = document.createElement('div');
  bar.className = 'site-bar';
  bar.innerHTML = '<a class="site-bar__call" href="tel:+4917673553961">' + phoneSvg + 'Anrufen</a><a class="site-bar__wa" href="https://wa.me/4917673553961?text=Hallo%20Parkett%20Heidt%2C%20ich%20m%C3%B6chte%20ein%20Angebot%20anfragen." target="_blank" rel="noopener" aria-label="Per WhatsApp schreiben"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.200 8.200 0 0 1-4.200-1.150l-.3-.18-3 .78.800-2.900-.2-.300A8.200 8.200 0 1 1 12 20.200zm4.500-6.100c-.25-.120-1.460-.720-1.690-.800-.230-.080-.390-.120-.560.120-.160.250-.640.800-.780.970-.140.160-.290.180-.540.060a6.700 6.700 0 0 1-2-1.230 7.400 7.400 0 0 1-1.370-1.700c-.140-.250 0-.380.110-.500.110-.110.250-.290.370-.430.120-.140.160-.250.250-.410.080-.160.040-.310-.020-.430-.060-.120-.560-1.340-.760-1.840-.200-.480-.410-.420-.560-.420h-.480c-.160 0-.430.060-.660.310-.230.250-.870.850-.870 2.070s.890 2.400 1.010 2.570c.120.160 1.750 2.670 4.240 3.740.590.260 1.050.410 1.410.520.590.190 1.130.160 1.560.100.480-.070 1.460-.600 1.670-1.170.210-.580.210-1.070.140-1.170-.060-.110-.230-.170-.470-.290z"/></svg></a><a class="site-bar__quote" href="/konfigurator.html">Angebot anfordern</a>';
  body.appendChild(bar);
  body.classList.add('has-site-bar');
});
