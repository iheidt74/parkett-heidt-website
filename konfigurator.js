/**
 * Konfigurator – Parkett Heidt
 * Schritte und Folgefragen richten sich nach den gewählten Arbeiten.
 * Die Anfrage geht samt Fotos über /api/anfrage direkt raus. Klappt das nicht
 * oder möchte der Besucher lieber WhatsApp, sendet er den fertigen Text selbst.
 * Der Chat (konfigurator-chat.js) stellt dieselben Fragen einzeln und füllt dieses Formular aus.
 */
import './konfigurator.css';
import { erstelleChat } from './konfigurator-chat.js';
import { erklaerungenImFenster } from './konfigurator-erklaerung.js';
document.addEventListener('DOMContentLoaded', function() {
  'use strict';
  erklaerungenImFenster();

  const $ = (id) => document.getElementById(id);
  const value = (id) => $(id).value.trim();
  const data = { kundentyp: 'privat' };
  const geladen = Date.now();
  let current = 'arbeiten';
  let modus = 'formular';

  const has = (field, option) => (data[field] || []).includes(option);

  // --- Welche Fragen sind gerade nötig? ---
  const nurFussleisten = () => has('arbeiten', 'sockelleisten') && data.arbeiten.length === 1;
  const fussleistenAnbieten = () => !has('arbeiten', 'sockelleisten') && (verlegen() || schleifen());
  const mitFussleisten = () => has('arbeiten', 'sockelleisten') || (fussleistenAnbieten() && data.fussleistenDazu === 'ja');
  const verlegen = () => has('arbeiten', 'verlegen');
  const schleifen = () => has('arbeiten', 'schleifen');
  // Neuer und vorhandener Boden sind getrennte Fragen: Verlegen betrifft den neuen, der Rest den vorhandenen
  const amBestand = () => ['schleifen', 'reparatur', 'pflege'].some(a => has('arbeiten', a));
  const beides = () => verlegen() && amBestand();
  const vorhandenFragen = () => amBestand() || (has('arbeiten', 'beratung') && !verlegen());
  // Eine Treppe misst man in Stufen, Fußleisten in Metern
  const flaecheFragen = () => (data.arbeiten || []).some(a => !['treppe', 'sockelleisten'].includes(a));
  // Bei Schleifen und Treppe zusammen kann auch nur die Treppe gemeint sein
  const flaecheNoetig = () => verlegen() || (schleifen() && !has('arbeiten', 'treppe'));
  const vorhandenNoetig = () => amBestand() && !(schleifen() && has('arbeiten', 'treppe'));
  const aufzugFragen = () => etageFragen() && !['', 'eg', 'keller'].includes(value('etage'));
  const details = () => verlegen() || amBestand();
  const HOLZ = ['landhausdielen', 'massivholzdielen', 'stabparkett', 'holz'];
  const holzVorhanden = () => schleifen() || (amBestand() && HOLZ.some(b => has('bodenVorhanden', b)));
  const holzNeu = () => verlegen() && HOLZ.some(b => has('bodenart', b));
  const holzFragen = () => holzVorhanden() || holzNeu();
  const nachoelenFragen = () => has('arbeiten', 'pflege') && !schleifen() && holzVorhanden();
  // Nur Holz lässt sich schleifen. „Anderes“ heißt dann „Anderer Holzboden“.
  // Sonst erscheint „Anderer Holzboden“ nur, wenn es schon gewählt ist, etwa durch die KI im Chat.
  const passtZurArbeit = (boden) => (schleifen() ? !['vinyl', 'laminat', 'anderes'].includes(boden) : boden !== 'holz' || has('bodenVorhanden', 'holz'));
  // Reinigen behebt keine Dellen, Fugen oder losen Stellen, eine Reparatur keinen matten Boden. Matt wird nur Holz.
  function passtZumZustand(zustand) {
    if (has('zustand', zustand)) return true; // schon Gewähltes bleibt sichtbar
    if (['dellen', 'fugen', 'lose'].includes(zustand)) return schleifen() || has('arbeiten', 'reparatur');
    if (zustand !== 'matt') return true;
    const boeden = data.bodenVorhanden || [];
    const ohneHolz = boeden.length > 0 && boeden.every(b => ['vinyl', 'laminat'].includes(b));
    return !ohneHolz && (schleifen() || has('arbeiten', 'pflege'));
  }
  // Wer den neuen Boden noch nicht kennt, hat ihn auch nicht gekauft
  const gekauftFragen = () => verlegen() && !((data.bodenart || []).length === 1 && has('bodenart', 'offen'));
  // Für eine reine Beratung sind Etage und Aufzug unwichtig
  const etageFragen = () => data.arbeiten.some(a => a !== 'beratung');

  function vorhandenText() {
    const arbeiten = ['schleifen', 'reparatur', 'pflege'].filter(a => has('arbeiten', a));
    if (!arbeiten.length) return 'Um welchen Boden geht es?';
    if (arbeiten.length > 1) return schleifen() ? 'Welchen Holzboden haben Sie?' : 'Welchen Boden haben Sie?';
    return {
      schleifen: 'Welcher Holzboden soll geschliffen werden?',
      reparatur: 'Welcher Boden soll repariert werden?',
      pflege: 'Welcher Boden soll gereinigt werden?'
    }[arbeiten[0]];
  }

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
      details() && 'details',
      mitFussleisten() && 'fussleisten',
      'termin',
      'kontakt'
    ].filter(Boolean);
  }

  // Grobe Schätzung: quadratische Räume plus 10 %, je Raum eine Tür abgezogen
  function geschaetzteMeter() {
    const flaeche = Number(value('flaeche'));
    if (!flaecheFragen() || !(flaeche > 0)) return 0;
    const raeume = Math.max(1, Number(value('raeume')) || 1);
    return Math.max(1, Math.round(4 * Math.sqrt(flaeche * raeume) * 1.1 - 0.9 * raeume));
  }

  const lackFrage = () => schleifen() && data.versiegelung === 'lack';

  function refresh() {
    // Böden, die nicht zur Arbeit passen, verschwinden samt Auswahl
    const vorhandene = [...document.querySelectorAll('[data-field="bodenVorhanden"] .option-card')];
    vorhandene.forEach(k => { k.hidden = !passtZurArbeit(k.dataset.value); });
    data.bodenVorhanden = (data.bodenVorhanden || []).filter(passtZurArbeit);
    mark(vorhandene, k => data.bodenVorhanden.includes(k.dataset.value));

    document.querySelectorAll('[data-field="zustand"] .option-card').forEach(k => { k.hidden = !passtZumZustand(k.dataset.value); });

    $('flaecheReq').hidden = !flaecheNoetig();
    $('vorhandenReq').hidden = !vorhandenNoetig();
    $('vorhandenFrage').textContent = vorhandenText();
    $('holzFrage').textContent = !holzVorhanden() ? 'Welche Holzart wünschen Sie?' : beides() ? 'Welche Holzart hat der vorhandene Boden?' : 'Welche Holzart ist es?';
    const sichtbar = {
      verlegen: verlegen(),
      schleifen: schleifen(),
      vorhanden: vorhandenFragen(),
      beides: beides(),
      treppe: has('arbeiten', 'treppe'),
      flaeche: flaecheFragen(),
      nachoelen: nachoelenFragen(),
      lack: lackFrage(),
      holz: holzFragen(),
      zustand: amBestand(),
      gekauft: gekauftFragen(),
      etage: etageFragen(),
      fussleistenFrage: fussleistenAnbieten(),
      neu: has('flArbeiten', 'neu'),
      zeitraum: data.zeitrahmen === 'zeitraum'
    };
    document.querySelectorAll('[data-when]').forEach(el => { el.hidden = !sichtbar[el.dataset.when]; });
    $('terminVon').min = heute();
    $('terminBis').min = value('terminVon') || heute();
    const meter = geschaetzteMeter();
    $('flSchaetzung').hidden = !meter;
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

  // Auswahl setzen: Liste bei Mehrfachauswahl, sonst ein einzelner Wert
  function waehle(field, wert) {
    data[field] = wert;
    mark([...document.querySelectorAll(`.option-grid[data-field="${field}"] .option-card`)], c => [].concat(wert).includes(c.dataset.value));
    refresh();
  }

  document.querySelectorAll('.option-grid').forEach(grid => {
    const field = grid.dataset.field;
    grid.querySelectorAll('.option-card').forEach(card => makeButton(card, () => {
      const wert = card.dataset.value;
      if (grid.dataset.multi !== 'true') return waehle(field, wert);
      const old = data[field] || [];
      waehle(field, old.includes(wert) ? old.filter(v => v !== wert) : [...old, wert]);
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
    typButtons.forEach(b => {
      b.classList.toggle('active', b === btn);
      b.setAttribute('aria-pressed', String(b === btn));
    });
    data.kundentyp = btn.dataset.value;
    $('firmaField').hidden = data.kundentyp !== 'firma';
  }));

  ['flaeche', 'raeume', 'etage', 'terminVon'].forEach(id => $(id).addEventListener('input', refresh));
  // Kalender beim Klick auf das ganze Feld öffnen, nicht nur auf das Symbol
  ['terminVon', 'terminBis'].forEach(id => $(id).addEventListener('click', e => {
    try { e.target.showPicker(); } catch { /* älterer Browser: Symbol im Feld nutzen */ }
  }));
  $('flSchaetzung').addEventListener('click', () => { $('flMeter').value = geschaetzteMeter(); });

  // --- Schritte ---
  const wrapper = document.querySelector('.konfig-wrapper');

  function show(step, ziel = wrapper) {
    document.querySelectorAll('.konfig-step').forEach(el => {
      const active = el.dataset.step === step;
      el.classList.toggle('active', active);
    });
    current = step;
    wrapper.dataset.aktuell = step;
    refresh();
    if ($('konfig-toast')) $('konfig-toast').style.opacity = '0';
    if (ziel) ziel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  document.querySelectorAll('[data-nav]').forEach(btn => btn.addEventListener('click', () => {
    const forward = btn.dataset.nav === 'next';
    if (forward && !validate(current)) return;
    if (!forward && modus === 'chat') return chat.zurueck();
    const list = steps();
    show(list[list.indexOf(current) + (forward ? 1 : -1)]);
  }));

  // --- Prüfung ---
  function fail(message, id) {
    showToast(message);
    if (id) $(id).focus();
    return false;
  }

  // Liefert den ersten Fehler als [Meldung, Feld] oder null
  function pruefe(step) {
    switch (step) {
      case 'arbeiten':
        return data.arbeiten.length > 0 ? null : ['Bitte wählen Sie mindestens eine Arbeitsart.'];
      case 'boden':
        if (vorhandenNoetig() && !data.bodenVorhanden.length) return ['Bitte wählen Sie den vorhandenen Boden aus.'];
        if (verlegen() && !(data.bodenart || []).length) return ['Bitte wählen Sie den neuen Boden aus.'];
        if (flaecheNoetig() && !(Number(value('flaeche')) > 0)) return ['Bitte geben Sie die Gesamtfläche an.', 'flaeche'];
        if (beides() && Number(value('flaecheVerlegen')) > Number(value('flaeche'))) return ['Die neu zu verlegende Fläche ist größer als die Gesamtfläche.', 'flaecheVerlegen'];
        return null;
      case 'fussleisten':
        if (!(data.flArbeiten || []).length) return ['Bitte wählen Sie, was mit den Fußleisten passieren soll.'];
        return null;
      case 'termin':
        if (!/^\d{5}$/.test(value('plz'))) return ['Bitte geben Sie Ihre Postleitzahl mit 5 Ziffern an.', 'plz'];
        if (!data.zeitrahmen) return ['Bitte wählen Sie einen Zeitrahmen.'];
        if (data.zeitrahmen !== 'zeitraum') return null;
        if (!value('terminVon')) return ['Bitte wählen Sie das Datum „Von“.', 'terminVon'];
        if (value('terminVon') < heute()) return ['Das Datum „Von“ liegt in der Vergangenheit.', 'terminVon'];
        if (!value('terminBis')) return ['Bitte wählen Sie das Datum „Bis“.', 'terminBis'];
        return value('terminBis') >= value('terminVon') ? null : ['„Bis“ darf nicht vor „Von“ liegen.', 'terminBis'];
      case 'kontakt':
        if (!value('name')) return ['Bitte geben Sie Ihren Namen ein.', 'name'];
        if (value('telefon').replace(/\D/g, '').length < 6) return ['Bitte geben Sie Ihre Telefonnummer ein.', 'telefon'];
        if (!$('email').checkValidity()) return ['Bitte prüfen Sie Ihre E-Mail-Adresse oder lassen Sie das Feld leer.', 'email'];
        return $('dsgvo').checked ? null : ['Bitte stimmen Sie der Datenschutzerklärung zu.', 'dsgvo'];
    }
    return null;
  }

  function validate(step) {
    const fehler = pruefe(step);
    return !fehler || fail(...fehler);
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

  // Beim Verlegen der neue Boden, sonst der vorhandene
  const bodenLabel = () => (verlegen() ? label('bodenart') : vorhandenFragen() ? label('bodenVorhanden') : '');
  const holzLabel = () => label('holzart') && label('holzart') + (beides() ? ` (${holzVorhanden() ? 'vorhandener' : 'neuer'} Boden)` : '');

  function section(title, rows) {
    const lines = rows.filter(row => row && row[1]).map(([name, text]) => `${name}: ${text}`);
    return lines.length ? [title.toUpperCase(), ...lines, ''] : [];
  }

  function buildText() {
    const neu = has('flArbeiten', 'neu');
    const einheit = (id, unit) => value(id) && `${value(id)} ${unit}`.trim();
    return [
      ...section('Auftrag', [
        ['Arbeiten', label('arbeiten')],
        ...(beides()
          ? [['Vorhandener Boden', label('bodenVorhanden')], ['Neuer Boden', label('bodenart')]]
          : [['Boden', bodenLabel()]]),
        holzFragen() && ['Holzart', holzLabel()],
        amBestand() && ['Zustand', label('zustand')],
        nachoelenFragen() && ['Nachölen', label('nachoelen')],
        flaecheFragen() && ['Fläche', einheit('flaeche', 'm²')],
        beides() && ['Davon neu verlegen', einheit('flaecheVerlegen', 'm²')],
        flaecheFragen() && ['Räume', value('raeume')],
        verlegen() && ['Alter Boden raus', label('altbodenRaus')],
        gekauftFragen() && ['Neuer Boden vorhanden', label('bodenGekauft')],
        schleifen() && ['Oberfläche', label('versiegelung')],
        lackFrage() && ['Lack', label('lackart')],
        has('arbeiten', 'treppe') && ['Treppe heute', label('treppeMaterial')],
        has('arbeiten', 'treppe') && ['Stufen', value('treppeStufen')],
        fussleistenAnbieten() && ['Fußleisten dazu', label('fussleistenDazu')]
      ]),
      ...(mitFussleisten() ? section('Fußleisten', [
        ['Gewünscht', label('flArbeiten')],
        ['Länge', einheit('flMeter', 'm') || 'bitte vor Ort messen'],
        neu && ['Neue Leisten besorgt', data.flLieferung && (data.flLieferung === 'heidt' ? 'Parkett Heidt' : 'Kunde hat sie schon')]
      ]) : []),
      ...section('Ort und Termin', [
        ['PLZ', value('plz')],
        etageFragen() && ['Etage', value('etage') && $('etage').selectedOptions[0].textContent],
        aufzugFragen() && ['Aufzug', label('aufzug')],
        ['Zeitraum', data.zeitrahmen === 'zeitraum' ? `${datum('terminVon')} bis ${datum('terminBis')}` : label('zeitrahmen')]
      ]),
      ...section('Kontakt', [
        data.kundentyp === 'firma' && ['Firma', value('firmenname')],
        ['Name', value('name')],
        ['Telefon', value('telefon')],
        ['E-Mail', value('email')],
        ['Nachricht', value('nachricht')]
      ])
    ].join('\n').trim();
  }

  // --- Dieselben Angaben als einzelne Felder, für die Übergabe an ein CRM ---
  function buildDaten() {
    const neu = has('flArbeiten', 'neu');
    return {
      arbeiten: label('arbeiten'),
      boden: bodenLabel(),
      bodenVorhanden: beides() ? label('bodenVorhanden') : '',
      holzart: holzFragen() ? holzLabel() : '',
      zustand: amBestand() ? label('zustand') : '',
      nachoelen: nachoelenFragen() ? label('nachoelen') : '',
      flaecheM2: flaecheFragen() && Number(value('flaeche')) || '',
      flaecheVerlegenM2: beides() && Number(value('flaecheVerlegen')) || '',
      raeume: flaecheFragen() && Number(value('raeume')) || '',
      treppeMaterial: has('arbeiten', 'treppe') ? label('treppeMaterial') : '',
      treppeStufen: has('arbeiten', 'treppe') && Number(value('treppeStufen')) || '',
      alterBodenRaus: verlegen() ? label('altbodenRaus') : '',
      neuerBodenVorhanden: gekauftFragen() ? label('bodenGekauft') : '',
      versiegelung: schleifen() ? label('versiegelung') : '',
      lackart: lackFrage() ? label('lackart') : '',
      fussleisten: mitFussleisten() ? label('flArbeiten') : '',
      fussleistenMeter: mitFussleisten() && Number(value('flMeter')) || '',
      fussleistenBesorgt: mitFussleisten() && neu ? label('flLieferung') : '',
      plz: value('plz'),
      etage: etageFragen() && value('etage') ? $('etage').selectedOptions[0].textContent : '',
      aufzug: aufzugFragen() ? label('aufzug') : '',
      zeitraum: data.zeitrahmen === 'zeitraum' ? `${datum('terminVon')} bis ${datum('terminBis')}` : label('zeitrahmen'),
      kundentyp: data.kundentyp,
      firma: data.kundentyp === 'firma' ? value('firmenname') : '',
      name: value('name'),
      telefon: value('telefon'),
      email: value('email'),
      nachricht: value('nachricht'),
      hinweis: $('dsgvo').labels[0].textContent,
      hinweisBestaetigt
    };
  }

  let hinweisBestaetigt = '';
  $('dsgvo').addEventListener('change', () => { hinweisBestaetigt = new Date().toISOString(); });

  // --- Fotos: im Browser verkleinern, damit sie auch bei schwachem Netz durchgehen ---
  const MAX_FOTOS = 5;
  const MAX_FOTO_BYTES = 800_000; // 5 Fotos bleiben so unter der Grenze des Servers
  const fotos = [];

  async function verkleinern(datei) {
    const url = URL.createObjectURL(datei);
    try {
      const bild = new Image();
      bild.src = url;
      await bild.decode();
      // Reicht die Größe nicht, wird das Foto stufenweise kleiner. Aufnahmeort und andere Zusatzdaten fallen dabei weg.
      for (const [kante, qualitaet] of [[1600, 0.8], [1600, 0.6], [1200, 0.6], [800, 0.5]]) {
        const faktor = Math.min(1, kante / Math.max(bild.naturalWidth, bild.naturalHeight));
        const flaeche = document.createElement('canvas');
        flaeche.width = Math.max(1, Math.round(bild.naturalWidth * faktor));
        flaeche.height = Math.max(1, Math.round(bild.naturalHeight * faktor));
        const stift = flaeche.getContext('2d');
        stift.fillStyle = '#fff';
        stift.fillRect(0, 0, flaeche.width, flaeche.height);
        stift.drawImage(bild, 0, 0, flaeche.width, flaeche.height);
        const jpeg = await new Promise(fertig => flaeche.toBlob(fertig, 'image/jpeg', qualitaet));
        if (jpeg && jpeg.size <= MAX_FOTO_BYTES) return jpeg;
      }
      throw new Error('zu groß');
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function zeigeFotos() {
    $('fotoListe').replaceChildren(...fotos.map((foto, i) => {
      const eintrag = document.createElement('li');
      const bild = document.createElement('img');
      bild.src = foto.url;
      bild.alt = `Foto ${i + 1}`;
      const weg = document.createElement('button');
      weg.type = 'button';
      weg.textContent = '×';
      weg.setAttribute('aria-label', `Foto ${i + 1} entfernen`);
      weg.addEventListener('click', () => {
        URL.revokeObjectURL(foto.url);
        fotos.splice(fotos.indexOf(foto), 1);
        zeigeFotos();
        $('fotos').focus();
      });
      eintrag.append(bild, weg);
      return eintrag;
    }));
    $('fotoFeld').dispatchEvent(new Event('fotosneu')); // für den Chat
  }

  $('fotos').addEventListener('change', async () => {
    const feld = $('fotos');
    const dateien = [...feld.files];
    const frei = MAX_FOTOS - fotos.length;
    feld.value = ''; // dasselbe Foto lässt sich so erneut wählen
    feld.disabled = $('submitBtn').disabled = true;
    let unlesbar = 0;
    for (const datei of dateien.slice(0, frei)) {
      try {
        const blob = await verkleinern(datei);
        fotos.push({ blob, url: URL.createObjectURL(blob) });
      } catch {
        unlesbar++;
      }
    }
    feld.disabled = $('submitBtn').disabled = false;
    zeigeFotos();
    if (unlesbar) showToast('Ein Foto ließ sich nicht öffnen. Bitte wählen Sie ein JPG oder PNG.');
    else if (dateien.length > frei) showToast(`Es gehen höchstens ${MAX_FOTOS} Fotos mit.`);
  });

  // --- Absenden ---
  function abschluss(step, titel) {
    document.querySelectorAll('[data-summary]').forEach(el => { el.textContent = buildText(); });
    show(step);
    document.querySelector('.progress-bar-fill').style.width = '100%';
    document.querySelector('.step-indicator').textContent = titel;
    document.querySelector(`[data-step="${step}"] h2`).focus({ preventScroll: true });
  }

  function selbstSenden(hinweis) {
    const text = buildText();
    $('sendWhatsapp').href = `https://wa.me/4917673553961?text=${encodeURIComponent(text)}`;
    $('sendMail').href = `mailto:support@parkett-heidt.de?subject=${encodeURIComponent('Anfrage über die Website')}&body=${encodeURIComponent(text.replace(/\n/g, '\r\n'))}`;
    $('sendHint').textContent = hinweis + (fotos.length ? ' Hängen Sie Ihre Fotos bitte dort noch einmal an.' : '');
    abschluss('selbst-senden', 'Letzter Schritt: Anfrage senden');
  }

  async function direktSenden() {
    const form = new FormData();
    form.set('text', buildText());
    form.set('daten', JSON.stringify(buildDaten()));
    form.set('arbeiten', label('arbeiten'));
    ['name', 'telefon', 'email', 'plz'].forEach(id => form.set(id, value(id)));
    form.set('zusatz', $('kfZusatz').value);
    form.set('dauer', String(Math.round((Date.now() - geladen) / 1000)));
    fotos.forEach((foto, i) => form.append('fotos', foto.blob, `foto-${i + 1}.jpg`));
    try {
      const antwort = await fetch('/api/anfrage', { method: 'POST', body: form, signal: AbortSignal.timeout(60_000) });
      return await antwort.json();
    } catch {
      return { ok: false };
    }
  }

  $('submitBtn').addEventListener('click', async () => {
    if (!validate('kontakt')) return;
    const knopf = $('submitBtn');
    const beschriftung = knopf.innerHTML;
    const gesperrt = document.querySelectorAll('[data-step="kontakt"] :is(button, input, textarea)');
    gesperrt.forEach(el => { el.disabled = true; });
    knopf.textContent = 'Wird gesendet …';
    const ergebnis = await direktSenden();
    gesperrt.forEach(el => { el.disabled = false; });
    knopf.innerHTML = beschriftung;

    if (ergebnis.ok === true) return abschluss('gesendet', 'Anfrage gesendet');
    selbstSenden(ergebnis.grund === 'nicht-eingerichtet'
      ? 'Ihre Anfrage ist fertig. Wählen Sie, wie Sie sie senden möchten.'
      : 'Das direkte Absenden hat gerade nicht geklappt. Ihre Angaben sind noch da. Senden Sie sie bitte auf einem dieser Wege.');
  });

  $('whatsappBtn').addEventListener('click', () => {
    if (!validate('kontakt')) return;
    selbstSenden('WhatsApp öffnet sich mit Ihrer fertigen Anfrage. Tippen Sie dort nur noch auf Senden.');
    // Blockiert der Browser das Öffnen, bleiben die Schaltflächen.
    window.open($('sendWhatsapp').href, '_blank', 'noopener');
  });

  // --- Formular oder Chat: beide füllen dieselben Felder ---
  const modusButtons = [...document.querySelectorAll('[data-modus-wahl]')];
  const chat = erstelleChat({
    data, fotos, steps, pruefe, waehle, geschaetzteMeter,
    zeigeChat(titel, anteil) {
      if (current !== 'chat') show('chat', null);
      document.querySelector('.step-indicator').textContent = titel;
      document.querySelector('.progress-bar-fill').style.width = Math.max(4, anteil * 100) + '%';
    },
    fertig(ziel) {
      show('kontakt', ziel);
      document.querySelector('.step-indicator').textContent = 'Letzter Schritt: Kontaktdaten';
    }
  });

  function setzeModus(neu, optionen) {
    if (neu === modus) return;
    modus = neu;
    wrapper.dataset.modus = neu;
    modusButtons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.modusWahl === neu)));
    if (neu === 'chat') return chat.oeffnen(current, optionen);
    chat.schliessen();
    // Im Formular geht es bei der ersten Angabe weiter, die noch fehlt
    show(steps().find(step => pruefe(step)) || 'kontakt');
  }

  modusButtons.forEach(b => b.addEventListener('click', () => setzeModus(b.dataset.modusWahl)));

  refresh();
  if (params.get('modus') === 'chat') setzeModus('chat', { springen: false });
});
