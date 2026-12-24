/**
 * Konfigurator – Parkett Heidt
 * Schritte und Folgefragen richten sich nach den gewählten Arbeiten.
 * Am Ende öffnet sich die fertige Anfrage in WhatsApp oder im E-Mail-Programm.
 */
import './konfigurator.css';
document.addEventListener('DOMContentLoaded', function() {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const value = (id) => $(id).value.trim();
  const data = { kundentyp: 'privat', kanal: 'whatsapp' };
  let current = 'arbeiten';

  const has = (field, option) => (data[field] || []).includes(option);

  // --- Welche Fragen sind gerade nötig? ---
  const nurFussleisten = () => has('arbeiten', 'sockelleisten') && data.arbeiten.length === 1;
  const fussleistenAnbieten = () => !has('arbeiten', 'sockelleisten') && (has('arbeiten', 'verlegen') || has('arbeiten', 'schleifen'));
  const mitFussleisten = () => has('arbeiten', 'sockelleisten') || (fussleistenAnbieten() && data.fussleistenDazu === 'ja');
  const flaecheFreiwillig = () => (data.arbeiten || []).every(a => ['treppe', 'beratung', 'sockelleisten'].includes(a));
  const leistenLiefern = () => has('flArbeiten', 'neu') && data.flLieferung === 'heidt';
  const aufzugFragen = () => !['', 'eg', 'keller'].includes(value('etage')) && data.objekttyp !== 'einfamilienhaus';

  // Datumsfelder liefern JJJJ-MM-TT, das lässt sich direkt als Text vergleichen
  const heute = () => {
    const d = new Date();
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  };
  const datum = (id) => value(id).split('-').reverse().join('.');

  function steps() {
    return [
      'arbeiten',
      !nurFussleisten() && 'boden',
      mitFussleisten() && 'fussleisten',
      'objekt',
      'termin',
      'kontakt'
    ].filter(Boolean);
  }

  // Grobe Schätzung: quadratische Räume plus 10 %, je Raum eine Tür abgezogen
  function geschaetzteMeter() {
    const flaeche = Number(value('flaeche'));
    if (nurFussleisten() || !(flaeche > 0)) return 0;
    const raeume = Math.max(1, Number(value('raeume')) || 1);
    return Math.max(1, Math.round(4 * Math.sqrt(flaeche * raeume) * 1.1 - 0.9 * raeume));
  }

  function refresh() {
    $('fussleistenFrage').hidden = !fussleistenAnbieten();
    $('flaecheReq').hidden = flaecheFreiwillig();
    const sichtbar = {
      neu: has('flArbeiten', 'neu'),
      liefern: leistenLiefern(),
      entfernen: has('flArbeiten', 'entfernen'),
      zeitraum: data.zeitrahmen === 'zeitraum'
    };
    document.querySelectorAll('[data-when]').forEach(el => { el.hidden = !sichtbar[el.dataset.when]; });
    $('terminVon').min = heute();
    $('terminBis').min = value('terminVon') || heute();
    $('flRaeumeFeld').hidden = !nurFussleisten();
    $('flMeter').disabled = $('flUnbekannt').checked;
    const meter = geschaetzteMeter();
    $('flSchaetzung').hidden = !meter || $('flUnbekannt').checked;
    $('flSchaetzung').textContent = `Grobe Schätzung aus Ihrer Fläche übernehmen: ca. ${meter} m`;
    $('aufzugFeld').hidden = !aufzugFragen();

    const list = steps();
    const position = list.indexOf(current) + 1;
    if (position > 0) {
      document.querySelector('.step-indicator').textContent = `Schritt ${position} von ${list.length}`;
      document.querySelector('.progress-bar-fill').style.width = (position / list.length) * 100 + '%';
    }
  }

  // --- Auswahlkarten, auch per Tastatur bedienbar ---
  function makeButton(card, onSelect) {
    card.setAttribute('role', 'button');
    card.tabIndex = 0;
    card.setAttribute('aria-pressed', String(card.classList.contains('selected')));
    card.addEventListener('click', onSelect);
    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(); }
    });
  }

  function mark(cards, isSelected) {
    cards.forEach(c => {
      c.classList.toggle('selected', isSelected(c));
      c.setAttribute('aria-pressed', String(isSelected(c)));
    });
  }

  document.querySelectorAll('.option-grid, .channel-grid').forEach(grid => {
    const field = grid.dataset.field;
    const cards = [...grid.querySelectorAll('.option-card, .channel-card')];
    cards.forEach(card => makeButton(card, () => {
      if (grid.dataset.multi === 'true') {
        const old = data[field] || [];
        data[field] = old.includes(card.dataset.value) ? old.filter(v => v !== card.dataset.value) : [...old, card.dataset.value];
        mark(cards, c => data[field].includes(c.dataset.value));
      } else {
        data[field] = card.dataset.value;
        mark(cards, c => c === card);
      }
      refresh();
    }));
  });

  // --- Vorauswahl aus der Adresse, z.B. ?arbeiten=schleifen&flaeche=40 (bleibt änderbar) ---
  const params = new URLSearchParams(window.location.search);
  const arbeitenCards = [...document.querySelectorAll('.option-grid[data-field="arbeiten"] .option-card')];
  const wanted = (params.get('arbeiten') || '').split(',');
  data.arbeiten = arbeitenCards.map(c => c.dataset.value).filter(v => wanted.includes(v));
  mark(arbeitenCards, c => data.arbeiten.includes(c.dataset.value));
  const flaecheParam = parseInt(params.get('flaeche'), 10);
  if (flaecheParam > 0 && flaecheParam <= 10000) $('flaeche').value = String(flaecheParam);

  // --- Privat / Firma ---
  const typButtons = [...document.querySelectorAll('.toggle-group button')];
  typButtons.forEach(btn => btn.addEventListener('click', () => {
    typButtons.forEach(b => b.classList.toggle('active', b === btn));
    data.kundentyp = btn.dataset.value;
    $('firmaField').style.display = data.kundentyp === 'firma' ? 'block' : 'none';
  }));

  ['flaeche', 'raeume', 'etage', 'flUnbekannt', 'terminVon'].forEach(id => $(id).addEventListener('input', refresh));
  // Kalender beim Klick auf das ganze Feld öffnen, nicht nur auf das Symbol
  ['terminVon', 'terminBis'].forEach(id => $(id).addEventListener('click', e => {
    try { e.target.showPicker(); } catch { /* älterer Browser: Symbol im Feld nutzen */ }
  }));
  $('flSchaetzung').addEventListener('click', () => { $('flMeter').value = geschaetzteMeter(); });

  // --- Schritte ---
  function show(step) {
    document.querySelectorAll('.konfig-step').forEach(el => {
      const active = el.dataset.step === step;
      el.classList.toggle('active', active);
      el.style.display = active ? 'block' : 'none';
    });
    current = step;
    refresh();
    document.querySelector('.konfig-wrapper').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  document.querySelectorAll('[data-nav]').forEach(btn => btn.addEventListener('click', () => {
    const forward = btn.dataset.nav === 'next';
    if (forward && !validate(current)) return;
    const list = steps();
    show(list[list.indexOf(current) + (forward ? 1 : -1)]);
  }));

  // --- Prüfung ---
  function fail(message, id) {
    showToast(message);
    if (id) $(id).focus();
    return false;
  }

  function validate(step) {
    switch (step) {
      case 'arbeiten':
        return data.arbeiten.length > 0 || fail('Bitte wählen Sie mindestens eine Arbeitsart.');
      case 'boden':
        if (flaecheFreiwillig()) return true;
        if (!(data.bodenart || []).length) return fail('Bitte wählen Sie mindestens einen Bodenbelag.');
        return Number(value('flaeche')) > 0 || fail('Bitte geben Sie die Gesamtfläche an.', 'flaeche');
      case 'fussleisten':
        if (!(data.flArbeiten || []).length) return fail('Bitte wählen Sie, was mit den Fußleisten passieren soll.');
        if (has('flArbeiten', 'neu') && !data.flLieferung) return fail('Bitte wählen Sie, wer die neuen Leisten besorgt.');
        return $('flUnbekannt').checked || Number(value('flMeter')) > 0 || fail('Bitte geben Sie die Meter an oder wählen Sie „Weiß ich nicht“.', 'flMeter');
      case 'objekt':
        if (!data.objekttyp) return fail('Bitte wählen Sie den Objekttyp.');
        return value('etage') !== '' || fail('Bitte wählen Sie die Etage.', 'etage');
      case 'termin':
        if (!data.zeitrahmen) return fail('Bitte wählen Sie einen Zeitrahmen.');
        if (data.zeitrahmen !== 'zeitraum') return true;
        if (!value('terminVon')) return fail('Bitte wählen Sie das Datum „Von“.', 'terminVon');
        if (value('terminVon') < heute()) return fail('Das Datum „Von“ liegt in der Vergangenheit.', 'terminVon');
        if (!value('terminBis')) return fail('Bitte wählen Sie das Datum „Bis“.', 'terminBis');
        return value('terminBis') >= value('terminVon') || fail('„Bis“ darf nicht vor „Von“ liegen.', 'terminBis');
      case 'kontakt':
        if (!value('vorname')) return fail('Bitte geben Sie Ihren Vornamen ein.', 'vorname');
        if (!value('nachname')) return fail('Bitte geben Sie Ihren Nachnamen ein.', 'nachname');
        if (!value('telefon')) return fail('Bitte geben Sie Ihre Telefonnummer ein.', 'telefon');
        return $('dsgvo').checked || fail('Bitte stimmen Sie der Datenschutzerklärung zu.', 'dsgvo');
    }
    return true;
  }

  let toastTimer;
  function showToast(msg) {
    let toast = $('konfig-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'konfig-toast';
      toast.setAttribute('role', 'alert');
      toast.style.cssText = 'position:fixed;bottom:6rem;left:50%;transform:translateX(-50%);background:#333333;color:white;padding:0.75rem 1.5rem;border-radius:8px;font-size:0.95rem;z-index:9999;opacity:0;transition:opacity 0.3s;box-shadow:0 4px 12px rgba(0,0,0,0.2);width:max-content;max-width:90%;text-align:center;pointer-events:none;';
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.style.opacity = '1';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.style.opacity = '0'; }, 3500);
  }

  // --- Anfrage als Text ---
  // Beschriftungen wie auf den Karten, nur Antworten auf Fragen, die auch gestellt wurden
  function label(field) {
    const chosen = [].concat(data[field] || []);
    return [...document.querySelectorAll(`[data-field="${field}"] [data-value]`)]
      .filter(c => chosen.includes(c.dataset.value))
      .map(c => c.textContent.trim()).join(', ');
  }

  function section(title, rows) {
    const lines = rows.filter(row => row && row[1]).map(([name, text]) => `${name}: ${text}`);
    return lines.length ? [title.toUpperCase(), ...lines, ''] : [];
  }

  function buildText() {
    const mitBoden = steps().includes('boden');
    const neu = has('flArbeiten', 'neu');
    const weg = has('flArbeiten', 'entfernen');
    const einheit = (id, unit) => value(id) && `${value(id)} ${unit}`.trim();
    return [
      'Anfrage über parkettheidt.de', '',
      ...section('Auftrag', [
        ['Arbeiten', label('arbeiten')],
        mitBoden && ['Boden', label('bodenart')],
        mitBoden && ['Fläche', einheit('flaeche', 'm²')],
        mitBoden && ['Räume', value('raeume')]
      ]),
      ...(mitFussleisten() ? section('Fußleisten', [
        ['Gewünscht', label('flArbeiten')],
        ['Länge', $('flUnbekannt').checked ? 'bitte vor Ort messen' : einheit('flMeter', 'm')],
        nurFussleisten() && ['Räume', value('flRaeume')],
        neu && ['Neue Leisten besorgt', data.flLieferung === 'heidt' ? 'Parkett Heidt' : 'Kunde hat sie schon'],
        leistenLiefern() && ['Material', label('flMaterial')],
        leistenLiefern() && ['Form', label('flProfil')],
        leistenLiefern() && ['Höhe', value('flHoehe') || 'noch offen'],
        weg && ['Alte Leisten befestigt', label('flBefestigung')],
        weg && ['Alte Leisten entsorgen', label('flEntsorgung')]
      ]) : []),
      ...section('Objekt', [
        ['Art', label('objekttyp')],
        ['Etage', $('etage').selectedOptions[0].textContent],
        aufzugFragen() && ['Aufzug', label('aufzug')],
        ['Zeitraum', data.zeitrahmen === 'zeitraum' ? `${datum('terminVon')} bis ${datum('terminBis')}` : label('zeitrahmen')],
        data.fotos === 'ja' && ['Fotos', 'schicke ich mit']
      ]),
      ...section('Kontakt', [
        data.kundentyp === 'firma' && ['Firma', value('firmenname')],
        ['Name', `${value('vorname')} ${value('nachname')}`],
        ['Telefon', value('telefon')],
        ['E-Mail', value('email')],
        ['Adresse', [value('strasse'), `${value('plz')} ${value('ort')}`.trim()].filter(Boolean).join(', ')],
        ['Nachricht', value('nachricht')]
      ])
    ].join('\n').trim();
  }

  // --- Abschluss: WhatsApp oder E-Mail mit fertigem Text öffnen ---
  $('submitBtn').addEventListener('click', () => {
    if (!validate('kontakt')) return;
    const text = buildText();
    const viaWhatsapp = data.kanal === 'whatsapp';
    const whatsappLink = `https://wa.me/4917673553961?text=${encodeURIComponent(text)}`;
    const mailtoLink = `mailto:support@parkett-heidt.de?subject=${encodeURIComponent('Anfrage über Konfigurator – Parkett Heidt')}&body=${encodeURIComponent(text.replace(/\n/g, '\r\n'))}`;

    const sendWhatsapp = $('sendWhatsapp');
    const sendMail = $('sendMail');
    sendWhatsapp.href = whatsappLink;
    sendMail.href = mailtoLink;
    const [first, second] = viaWhatsapp ? [sendWhatsapp, sendMail] : [sendMail, sendWhatsapp];
    first.classList.add('btn-send-primary');
    second.classList.remove('btn-send-primary');
    first.parentNode.insertBefore(first, second);
    $('sendHint').textContent = (viaWhatsapp
      ? 'WhatsApp öffnet sich mit Ihrer fertigen Anfrage. Tippen Sie dort nur noch auf Senden.'
      : 'Ihr E-Mail-Programm öffnet sich mit Ihrer fertigen Anfrage. Klicken Sie dort nur noch auf Senden.')
      + (data.fotos === 'ja' ? ' Hängen Sie Ihre Fotos bitte dort an.' : '');
    $('sendSummary').textContent = text;

    show('success');
    document.querySelector('.progress-bar-fill').style.width = '100%';
    document.querySelector('.step-indicator').textContent = 'Letzter Schritt: Anfrage senden';

    // Blockiert der Browser das Öffnen, bleiben die Schaltflächen.
    if (viaWhatsapp) window.open(whatsappLink, '_blank', 'noopener');
    else window.location.href = mailtoLink;
  });

  refresh();
});
