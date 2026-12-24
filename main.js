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
  bar.innerHTML = '<a class="site-bar__call" href="tel:+4917673553961">' + phoneSvg + 'Anrufen</a><a class="site-bar__quote" href="/konfigurator.html">Angebot anfordern</a>';
  body.appendChild(bar);
  body.classList.add('has-site-bar');
});

// --- WhatsApp chat: floating button, quick replies, QR code on desktop ---
document.addEventListener('DOMContentLoaded', () => {
  const NUMBER = '4917673553961';
  const link = (t) => 'https://wa.me/' + NUMBER + '?text=' + encodeURIComponent(t);
  const icon = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.150l-.3-.18-3 .78.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.100c-.25-.120-1.460-.720-1.690-.8-.23-.080-.39-.120-.56.120-.16.250-.64.8-.78.970-.14.160-.29.180-.54.060a6.700 6.700 0 0 1-2-1.230 7.400 7.400 0 0 1-1.370-1.700c-.14-.25 0-.38.110-.5.110-.110.250-.290.370-.430.120-.140.160-.250.250-.410.080-.160.040-.310-.02-.430-.06-.120-.56-1.340-.76-1.840-.2-.48-.41-.42-.56-.42h-.48c-.16 0-.43.060-.66.310-.23.250-.87.850-.87 2.070s.890 2.400 1.010 2.570c.120.160 1.750 2.670 4.240 3.740.590.260 1.050.410 1.410.520.590.190 1.130.160 1.560.1.480-.070 1.460-.6 1.670-1.170.210-.58.210-1.070.140-1.170-.06-.110-.23-.170-.47-.290z"/></svg>';
  const chips = [
    ['Foto vom Boden schicken', 'Hallo Parkett Heidt, ich schicke Ihnen gleich ein Foto von meinem Boden und bitte um eine erste Einschätzung.', true],
    ['Parkett schleifen', 'Hallo Parkett Heidt, ich möchte Parkett schleifen lassen. Fläche ca. ___ m², Ort: ___'],
    ['Boden verlegen', 'Hallo Parkett Heidt, ich möchte einen neuen Boden verlegen lassen. Fläche ca. ___ m², Ort: ___'],
    ['Treppe renovieren', 'Hallo Parkett Heidt, ich möchte eine Treppe renovieren lassen. Ort: ___'],
    ['Bitte um Rückruf', 'Hallo Parkett Heidt, bitte rufen Sie mich zurück. Am besten erreichbar: ___']
  ];
  const fab = document.createElement('button');
  fab.className = 'wa-fab'; fab.type = 'button';
  fab.setAttribute('aria-expanded', 'false'); fab.setAttribute('aria-controls', 'wa-panel');
  fab.setAttribute('aria-label', 'WhatsApp-Chat öffnen');
  fab.innerHTML = icon + '<span>WhatsApp</span>';
  const panel = document.createElement('div');
  panel.className = 'wa-panel'; panel.id = 'wa-panel';
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'WhatsApp-Chat mit Parkett Heidt');
  panel.innerHTML =
    '<div class="wa-head"><div class="wa-avatar" aria-hidden="true">PH</div><div><strong>Parkett Heidt</strong><small>Mo–Fr 9–18 Uhr</small></div><button class="wa-close" type="button" aria-label="Chat schließen">&times;</button></div>' +
    '<div class="wa-body"><p class="wa-msg">Hallo! Am schnellsten geht es mit einem Foto von Ihrem Boden.</p><p class="wa-msg">Worum geht es?</p><div class="wa-chips">' +
    chips.map(c => '<a class="wa-chip' + (c[2] ? ' wa-chip--photo' : '') + '" href="' + link(c[1]) + '" target="_blank" rel="noopener">' + c[0] + '<span aria-hidden="true">›</span></a>').join('') +
    '</div></div>' +
    '<div class="wa-qr"><img src="/img/wa-qr.svg" alt="QR-Code für den WhatsApp-Chat" width="96" height="96"><span><strong>Am Computer?</strong><br>Code mit dem Handy scannen, der Chat öffnet sich dort.</span></div>';
  document.body.appendChild(panel); document.body.appendChild(fab);
  const set = (open) => { panel.classList.toggle('is-open', open); fab.setAttribute('aria-expanded', String(open)); };
  fab.addEventListener('click', () => set(!panel.classList.contains('is-open')));
  panel.querySelector('.wa-close').addEventListener('click', () => { set(false); fab.focus(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
  document.querySelectorAll('[data-wa-open]').forEach(b => b.addEventListener('click', () => { set(true); panel.querySelector('.wa-chip').focus(); }));
});

// --- Kontaktformular: Nachricht fertig ausgefüllt per E-Mail oder WhatsApp öffnen ---
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('kontaktForm');
  if (!form) return;
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const text = [
      data.get('message').trim(),
      '',
      'Name: ' + data.get('name').trim(),
      'E-Mail: ' + data.get('email').trim(),
      data.get('phone').trim() && 'Telefon: ' + data.get('phone').trim()
    ].join('\n').trim();
    const hint = document.getElementById('kontaktHint');
    if (event.submitter && event.submitter.value === 'whatsapp') {
      window.open('https://wa.me/4917673553961?text=' + encodeURIComponent(text), '_blank', 'noopener');
      hint.textContent = 'WhatsApp öffnet sich mit Ihrer Nachricht. Tippen Sie dort noch auf Senden.';
    } else {
      window.location.href = 'mailto:support@parkett-heidt.de?subject=' + encodeURIComponent('Kontaktanfrage über die Website') + '&body=' + encodeURIComponent(text.replace(/\n/g, '\r\n'));
      hint.textContent = 'Ihr E-Mail-Programm öffnet sich mit Ihrer Nachricht. Klicken Sie dort noch auf Senden. Öffnet sich nichts, nutzen Sie bitte WhatsApp oder rufen Sie an: 0176 73553961.';
    }
  });
});
