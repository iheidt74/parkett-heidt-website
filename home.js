/**
 * Startseite: Angebots-Starter im Einstieg.
 * Ohne JavaScript bleiben die Auswahlfelder normale Links zum Konfigurator.
 */
document.addEventListener('DOMContentLoaded', () => {
  const root = document.getElementById('angebot-starten');
  if (!root) return;

  const step1 = root.querySelector('[data-starter-step="1"]');
  const step2 = root.querySelector('[data-starter-step="2"]');
  const options = [...root.querySelectorAll('.hv-opt')];
  const choice = root.querySelector('[data-starter-choice]');
  const area = root.querySelector('[data-starter-area]');
  const range = root.querySelector('input[type="range"]');
  const output = root.querySelector('[data-starter-output]');
  const unknown = root.querySelector('[data-starter-unknown]');
  const back = root.querySelector('[data-starter-back]');
  const go = root.querySelector('[data-starter-go]');
  const withArea = ['schleifen', 'verlegen'];
  const state = { arbeiten: '', label: '' };

  function update() {
    const needsArea = withArea.includes(state.arbeiten);
    area.hidden = !needsArea;
    range.disabled = unknown.checked;
    output.textContent = unknown.checked ? 'Fläche offen' : `${range.value} m²`;
    output.classList.toggle('is-off', unknown.checked);
    choice.textContent = state.label;
    const params = new URLSearchParams({ arbeiten: state.arbeiten });
    if (needsArea && !unknown.checked) params.set('flaeche', range.value);
    go.href = `/konfigurator.html?${params}`;
  }

  options.forEach(option => {
    option.setAttribute('role', 'button');
    option.setAttribute('aria-pressed', 'false');
    option.addEventListener('click', event => {
      event.preventDefault();
      state.arbeiten = option.dataset.value;
      state.label = option.textContent.trim();
      options.forEach(o => o.setAttribute('aria-pressed', String(o === option)));
      update();
      step1.hidden = true;
      step2.hidden = false;
      (area.hidden ? go : range).focus();
    });
    option.addEventListener('keydown', event => {
      if (event.key === ' ') { event.preventDefault(); option.click(); }
    });
  });

  range.addEventListener('input', update);
  unknown.addEventListener('change', update);
  back.addEventListener('click', () => {
    step2.hidden = true;
    step1.hidden = false;
    const active = options.find(o => o.getAttribute('aria-pressed') === 'true');
    (active || options[0]).focus();
  });
});

// Hero video: no motion for people who asked for less, and none on data saver
(function () {
  var v = document.querySelector('.hv-hero__video');
  if (!v) return;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var saver = navigator.connection && navigator.connection.saveData;
  if (reduce || saver) { v.removeAttribute('autoplay'); v.pause(); v.preload = 'none'; }
})();
