/**
 * Erklärungen (Lack, Öl, Hartwachs) in einem kleinen Fenster über Formular und Chat.
 * Die Texte stehen nur auf der Seite parkett-oberflaechen.html und werden von dort geholt.
 * Ein Link mit Anker zeigt den einen Abschnitt, ohne Anker alle.
 */
const SEITE = '/parkett-oberflaechen.html';

let laden = null;
function abschnitte() {
  laden ??= fetch(SEITE)
    .then(antwort => {
      if (!antwort.ok) throw new Error(`HTTP ${antwort.status}`);
      return antwort.text();
    })
    .then(html => [...new DOMParser().parseFromString(html, 'text/html').querySelectorAll('.sp-variante')])
    .catch(fehler => { laden = null; throw fehler; }); // beim nächsten Tippen neu versuchen
  return laden;
}

function kopie(abschnitt) {
  const el = document.importNode(abschnitt, true);
  el.removeAttribute('id');
  // Links zum Hersteller bleiben auf der Seite: Hier soll niemand die Anfrage verlassen
  el.querySelectorAll('a').forEach(a => (a.closest('p') || a).remove());
  return el;
}

export function erklaerungenImFenster() {
  const fenster = document.createElement('dialog');
  fenster.className = 'erklaer-fenster';
  fenster.setAttribute('aria-label', 'Kurz erklärt');
  fenster.innerHTML = '<div class="erklaer-inhalt" tabindex="-1" autofocus></div><button type="button" class="erklaer-zu">Schließen</button>';
  document.body.append(fenster);
  const inhalt = fenster.firstElementChild;

  fenster.querySelector('.erklaer-zu').addEventListener('click', () => fenster.close());
  // Tippen neben das Fenster schließt es: Nur dann ist der dialog selbst das Ziel
  fenster.addEventListener('click', e => { if (e.target === fenster) fenster.close(); });

  document.addEventListener('click', async e => {
    const link = e.target.closest(`a[href^="${SEITE}"]`);
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    const anker = link.hash.slice(1);
    inhalt.textContent = 'Einen Moment …';
    fenster.showModal();
    try {
      const alle = await abschnitte();
      inhalt.replaceChildren(...alle.filter(a => !anker || a.id === anker).map(kopie));
    } catch {
      inhalt.textContent = 'Die Erklärung lässt sich gerade nicht laden. Bitte prüfen Sie Ihre Internetverbindung oder fragen Sie uns: 0176 73553961.';
    }
    inhalt.scrollTop = 0;
  });
}
