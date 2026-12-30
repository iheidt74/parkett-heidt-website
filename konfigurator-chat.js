/**
 * Chat zum Anfrageformular: stellt dieselben Fragen einzeln, mit Antworten zum Antippen.
 *
 * Der Chat hat keinen eigenen Datenbestand: Jede Antwort landet
 * sofort im Formular, und welche Fragen nötig sind, liest er dort ab. Deshalb kann der
 * Besucher jederzeit wechseln, und beide Wege senden dieselbe Anfrage.
 *
 * Am Anfang beschreibt der Kunde sein Vorhaben frei und hängt Fotos an, danach fragt der Chat nach dem Rest.
 *
 * Mit KI (api/chat.js) versteht der Chat auch freie Texte und zeigt die Fragen, die sie auswählt.
 * Fragen, Antworten und Regeln bleiben die hier und im Formular. Ohne KI, auch bei einem Ausfall,
 * stellt der Chat seine festen Fragen der Reihe nach.
 *
 * Links zu Erklärungen (.konfig-erklaerung unter den Karten) übernimmt der Chat aus dem Formular.
 *
 * Neue Frage: Feld im Formular anlegen, dann hier an der passenden Stelle eintragen.
 *   feld   Auswahlkarten im Formular (data-field)
 *   id     Eingabefeld oder Auswahlliste im Formular
 *   werte  Vorschläge zum Antippen bei Zahlen
 *   wort   Einzahl und Mehrzahl hinter der Zahl in der Antwort
 *   Neue Felder auch in lib/chat-felder.js eintragen, sonst kennt die KI sie nicht.
 *   fotos  Fotofeld des Formulars, wird für diese Frage in den Chat geholt
 */
const textVon = (id) => () => document.getElementById(id).textContent;

const FRAGEN = [
  { step: 'arbeiten', feld: 'arbeiten', pflicht: true, frage: 'Was sollen wir für Sie machen?' },
  { step: 'details', feld: 'versiegelung', frage: 'Was soll nach dem Schleifen auf den Boden?',
    hilfe: 'Lack ist am pflegeleichtesten. Öl wirkt natürlich und lässt sich stellenweise ausbessern. Hartwachs ist Öl mit Wachs: natürlich im Aussehen und wasserabweisend.' },
  { step: 'details', feld: 'lackart', frage: 'Welcher Lack soll es sein?',
    hilfe: 'Wenn Sie unsicher sind, wählen Sie „Weiß ich noch nicht“. Wir beraten Sie vor Ort.' },
  { step: 'boden', feld: 'bodenVorhanden', pflicht: 'vorhandenReq', frage: textVon('vorhandenFrage'),
    hilfe: 'Landhausdielen sind lange, breite Bretter. Stabparkett besteht aus kurzen Stäben, oft im Fischgrätmuster.' },
  { step: 'boden', feld: 'bodenart', pflicht: true, frage: 'Welcher Boden soll verlegt werden?',
    hilfe: 'Landhausdielen sind lange, breite Bretter. Stabparkett besteht aus kurzen Stäben, oft im Fischgrätmuster. Wenn Sie unsicher sind, wählen Sie „Weiß ich noch nicht“.' },
  { step: 'boden', feld: 'treppeMaterial', frage: 'Woraus ist die Treppe heute?' },
  { step: 'boden', id: 'treppeStufen', wort: ['Stufe', 'Stufen'], frage: 'Wie viele Stufen hat die Treppe?' },
  { step: 'boden', id: 'flaeche', pflicht: 'flaecheReq', einheit: 'm²', werte: [20, 40, 60, 80, 100], frage: 'Wie groß ist die Fläche ungefähr?',
    hilfe: 'Eine grobe Schätzung reicht, wir messen vor Ort nach.' },
  { step: 'boden', id: 'flaecheVerlegen', einheit: 'm²', frage: 'Wie viel davon soll neu verlegt werden?' },
  { step: 'boden', id: 'raeume', wort: ['Raum', 'Räume'], werte: [1, 2, 3, 4, 5], frage: 'Wie viele Räume sind es?' },
  { step: 'details', feld: 'holzart', frage: textVon('holzFrage') },
  { step: 'details', feld: 'zustand', frage: 'In welchem Zustand ist der vorhandene Boden?' },
  { step: 'details', feld: 'nachoelen', frage: 'Soll der Holzboden auch nachgeölt werden?' },
  { step: 'details', feld: 'altbodenRaus', frage: 'Muss der alte Boden raus?' },
  { step: 'details', feld: 'bodenGekauft', frage: 'Haben Sie den neuen Boden schon?' },
  { step: 'details', feld: 'fussleistenDazu', frage: 'Sollen wir auch die Fußleisten machen?' },
  { step: 'fussleisten', feld: 'flArbeiten', pflicht: true, frage: 'Was soll mit den Fußleisten passieren?' },
  { step: 'fussleisten', feld: 'flLieferung', frage: 'Wer besorgt die neuen Leisten?' },
  { step: 'fussleisten', id: 'flMeter', einheit: 'm', frage: 'Wie viele Meter Fußleisten ungefähr?',
    hilfe: 'Wenn Sie es nicht wissen, überspringen Sie die Frage. Dann messen wir vor Ort.' },
  { step: 'termin', id: 'plz', pflicht: true, frage: 'Wo soll gearbeitet werden? Bitte nennen Sie die Postleitzahl.' },
  { step: 'termin', id: 'etage', frage: 'In welcher Etage?' },
  { step: 'termin', feld: 'aufzug', frage: 'Gibt es einen Aufzug?' },
  { step: 'termin', feld: 'zeitrahmen', pflicht: true, frage: 'Wann soll es losgehen?' },
  { step: 'termin', id: 'terminVon', pflicht: true, frage: 'Ab welchem Datum?' },
  { step: 'termin', id: 'terminBis', pflicht: true, frage: 'Und bis wann?' },
  { step: 'termin', id: 'fotoFeld', fotos: true, frage: 'Haben Sie Fotos vom Boden oder Raum? Damit können wir genauer schätzen.' }
];

// Feste Antworten auf typische Fragen. Die Angaben stammen von den Leistungsseiten:
// Ändert sich dort etwas, bitte auch hier anpassen. Keine Preise nennen.
// Reihenfolge wie AUSKUENFTE in lib/chat-felder.js.
// Dritter Eintrag, falls vorhanden: Seite mit mehr Informationen.
const ANTWORTEN = [
  ['Lack, Öl oder Hartwachs?', 'Lack ist am pflegeleichtesten, lässt sich aber kaum stellenweise ausbessern. Öl und Hartwachs wirken natürlicher und lassen sich ausbessern, brauchen dafür regelmäßig Pflege.', '/parkett-oberflaechen.html'],
  ['Schleifen oder austauschen?', 'Bei Holzböden reicht oft Schleifen. Laminat und Vinyl lassen sich nicht schleifen, sie werden ausgetauscht. Massivparkett lässt sich 5 bis 8 Mal abschleifen, Fertigparkett 1 bis 2 Mal. Ein Austausch kommt eher infrage, wenn die Holzschicht zu dünn oder der Boden stark beschädigt ist. Das prüfen wir kostenlos vor Ort.'],
  ['Wie lange dauert das Schleifen?', 'In der Regel 1 bis 2 Tage pro Raum. Dazu kommt die Trocknungszeit von Lack oder Öl.'],
  ['Wie lange dauert das Verlegen?', 'Bei Parkett meist 1 bis 3 Tage pro Raum, je nach Größe und Muster. Dazu kommen Trocknungszeiten.'],
  ['Wie stark staubt es?', 'Wenig. Unsere Absaugung entfernt bis zu 99 % des Schleifstaubs.'],
  ['Muss ich die Möbel ausräumen?', 'Der Raum sollte möglichst leer sein. Auf Wunsch helfen wir beim Umräumen.'],
  ['Geht Parkett auf Fußbodenheizung?', 'Ja, viele Parkettarten sind geeignet. Besonders gut passen Fertigparkett und dünnes Stabparkett.'],
  ['Was kostet das?', 'Das hängt von Fläche, Boden und Zustand ab. Senden Sie uns Ihre Anfrage, dann erhalten Sie ein kostenloses und unverbindliches Angebot.']
];

const $ = (id) => document.getElementById(id);
const name = (f) => f.feld || f.id;

function neu(tag, klasse, text) {
  const el = document.createElement(tag);
  if (klasse) el.className = klasse;
  if (text) el.textContent = text;
  if (tag === 'button') el.type = 'button';
  return el;
}

/**
 * formular: Zugriff auf das Formular, siehe Aufruf in konfigurator.js
 *   data, fotos, steps(), pruefe(step), waehle(feld, wert), geschaetzteMeter(), fertig()
 */
export function erstelleChat(formular) {
  const verlauf = $('chatVerlauf');
  const gesehen = new Set(); // freiwillige Fragen, die ohne Angabe beantwortet sind
  let aktuell = null;
  let amAnfang = true; // freie Beschreibung noch nicht abgeschickt oder übersprungen
  let beschreibung = '';

  // Mit KI: { frageKi, plan, blasen, ohne }. plan = Fragen, die sie zuletzt ausgewählt hat,
  // ohne = Antworten je Frage, die nach der Beschreibung nicht passen
  let ki = null;
  let laedt = false;
  let geantwortet = false;
  let sichtbar = false;

  const grid = (f) => document.querySelector(`[data-field="${f.feld}"]`);
  const element = (f) => (f.feld ? grid(f) : $(f.id));
  const mehrfach = (f) => Boolean(f.feld) && grid(f).dataset.multi === 'true';
  const istPflicht = (f) => (typeof f.pflicht === 'string' ? !$(f.pflicht).hidden : Boolean(f.pflicht));
  // Folgefragen blendet das Formular selbst ein und aus
  const fragen = () => FRAGEN.filter(f => formular.steps().includes(f.step) && !element(f).closest('[hidden]'));

  // Fehlermeldung des Formulars, wenn sie genau dieses Eingabefeld betrifft
  function fehlerIn(f) {
    const fehler = formular.pruefe(f.step);
    return fehler && f.id && fehler[1] === f.id ? fehler[0] : '';
  }

  function hatWert(f) {
    if (f.fotos) return formular.fotos.length > 0;
    if (f.feld) return [].concat(formular.data[f.feld] || []).length > 0;
    return $(f.id).value.trim() !== '' && !fehlerIn(f);
  }

  const erledigt = (f) => hatWert(f) || (!istPflicht(f) && gesehen.has(name(f)));

  function antwortText(f) {
    if (!hatWert(f)) return 'Keine Angabe';
    if (f.feld) {
      const gewaehlt = [].concat(formular.data[f.feld]);
      return [...grid(f).querySelectorAll('[data-value]')]
        .filter(k => gewaehlt.includes(k.dataset.value)).map(k => k.textContent.trim()).join(', ');
    }
    if (f.fotos) return formular.fotos.length === 1 ? '1 Foto' : `${formular.fotos.length} Fotos`;
    const feld = $(f.id);
    if (feld.tagName === 'SELECT') return feld.selectedOptions[0].textContent;
    if (feld.type === 'date') return feld.value.split('-').reverse().join('.');
    const wort = f.wort && f.wort[feld.value.trim() === '1' ? 0 : 1];
    return [feld.value.trim(), f.einheit || wort].filter(Boolean).join(' ');
  }

  function setzeWert(f, wert) {
    if (f.feld) return formular.waehle(f.feld, wert);
    $(f.id).value = wert;
    $(f.id).dispatchEvent(new Event('input', { bubbles: true }));
  }

  function weiter(f) {
    geantwortet = true;
    gesehen.add(name(f));
    aktuell = null;
    zeige();
  }

  function ueberspringen(f) {
    setzeWert(f, mehrfach(f) ? [] : '');
    weiter(f);
  }

  // --- Antworten zum Antippen ---
  function knopf(text, bild, beimTippen) {
    const el = neu('button', bild ? 'chat-wahl chat-wahl--bild' : 'chat-wahl');
    if (bild) {
      const img = neu('img');
      img.src = bild;
      img.alt = '';
      el.append(img);
    }
    el.append(neu('span', '', text));
    el.addEventListener('click', () => beimTippen(el));
    return el;
  }

  function auswahl(f) {
    const liste = neu('div', 'chat-auswahl');
    const alle = [...grid(f).querySelectorAll('[data-value]:not([hidden])')];
    // Beim Ändern stehen wieder alle zur Wahl
    const ohne = (ki && f !== aktuell && ki.ohne[f.feld]) || [];
    const passend = alle.filter(k => !ohne.includes(k.dataset.value) || [].concat(formular.data[f.feld] || []).includes(k.dataset.value));
    const karten = passend.some(k => k.dataset.value !== 'offen') ? passend : alle;
    const mehrere = mehrfach(f);
    const weiterKnopf = neu('button', 'chat-weiter', 'Weiter');
    const gewaehlt = () => [].concat(formular.data[f.feld] || []);
    const sperre = () => { weiterKnopf.disabled = istPflicht(f) && !gewaehlt().length; };

    karten.forEach(karte => {
      const wert = karte.dataset.value;
      const bild = karte.querySelector('img');
      const el = knopf(karte.textContent.trim(), bild && bild.getAttribute('src'), () => {
        if (!mehrere) {
          setzeWert(f, wert);
          return weiter(f);
        }
        setzeWert(f, gewaehlt().includes(wert) ? gewaehlt().filter(w => w !== wert) : [...gewaehlt(), wert]);
        el.setAttribute('aria-pressed', String(gewaehlt().includes(wert)));
        sperre();
      });
      el.setAttribute('aria-pressed', String(gewaehlt().includes(wert)));
      liste.append(el);
    });
    if (karten.some(k => k.querySelector('img'))) liste.classList.add('chat-auswahl--bild');
    const erklaerung = grid(f).parentElement.querySelector(':scope > .konfig-erklaerung');
    const mehr = neu('button', 'chat-ueberspringen', 'Nichts dabei? Alle Antworten zeigen');
    mehr.addEventListener('click', () => {
      delete ki.ohne[f.feld];
      mehr.closest('.chat-paar').replaceWith(offeneFrage(f));
      $(frageId(f)).focus({ preventScroll: true });
    });
    const dazu = karten.length < alle.length ? [mehr] : [];
    if (!mehrere) return [liste, ...dazu, ...(erklaerung ? [erklaerung.cloneNode(true)] : [])];
    sperre();
    weiterKnopf.addEventListener('click', () => weiter(f));
    return [neu('p', 'chat-hinweis', 'Mehrere Antworten sind möglich.'), liste, weiterKnopf, ...dazu];
  }

  // --- Fotos: dasselbe Feld wie im Formular, mit Vorschau und Löschen ---
  const fotoFeld = $('fotoFeld');
  const fotosZurueck = () => $('nachricht').closest('.konfig-field').before(fotoFeld);

  let knopfWeiter = null;
  let ohneFotos = '';
  const fotoStand = () => {
    if (!knopfWeiter) return;
    knopfWeiter.disabled = false;
    knopfWeiter.textContent = formular.fotos.length ? 'Weiter' : ohneFotos;
  };
  // Gesperrt, bis die Fotos verkleinert sind. In der Capture-Phase, also vor dem Formular:
  // Sind schon alle Plätze belegt, meldet es sofort „fertig“.
  fotoFeld.addEventListener('change', () => { if (knopfWeiter) knopfWeiter.disabled = true; }, true);
  fotoFeld.addEventListener('fotosneu', fotoStand);

  function fotoFrage(f) {
    knopfWeiter = neu('button', 'chat-weiter');
    ohneFotos = 'Weiter ohne Fotos';
    fotoStand();
    knopfWeiter.addEventListener('click', () => weiter(f));
    return [fotoFeld, knopfWeiter];
  }

  function eingabe(f) {
    const ziel = $(f.id);
    const vorschlag = (text, wert) => knopf(text, '', () => { setzeWert(f, wert); weiter(f); });

    if (ziel.tagName === 'SELECT') {
      const liste = neu('div', 'chat-auswahl');
      liste.append(...[...ziel.options].filter(o => o.value).map(o => vorschlag(o.textContent, o.value)));
      return [liste];
    }

    const teile = [];
    const werte = (f.werte || []).map(w => [f.einheit ? `ca. ${w} ${f.einheit}` : String(w), String(w)]);
    const meter = f.id === 'flMeter' && formular.geschaetzteMeter();
    if (meter) werte.push([`ca. ${meter} m, aus Ihrer Fläche geschätzt`, String(meter)]);
    if (werte.length) {
      const liste = neu('div', 'chat-auswahl');
      liste.append(...werte.map(([text, wert]) => vorschlag(text, wert)));
      teile.push(liste);
    }

    const form = neu('form', 'chat-eingabe');
    form.noValidate = true;
    const feld = neu('input');
    feld.type = ziel.type;
    feld.value = ziel.value;
    feld.dataset.fuer = f.id;
    feld.setAttribute('aria-labelledby', frageId(f));
    feld.setAttribute('aria-describedby', `chatFehler-${f.id}`);
    ['inputmode', 'maxlength', 'min', 'placeholder', 'autocomplete'].forEach(a => {
      if (ziel.hasAttribute(a)) feld.setAttribute(a, ziel.getAttribute(a));
    });
    if (ziel.type === 'number') feld.step = 'any';
    if (werte.length) feld.placeholder = 'Oder selbst eingeben';
    const senden = neu('button', 'chat-weiter', 'Weiter');
    senden.type = 'submit';
    const fehler = neu('p', 'chat-fehler');
    fehler.id = `chatFehler-${f.id}`;
    fehler.setAttribute('role', 'alert');
    form.append(feld, ...(f.einheit ? [neu('span', 'chat-einheit', f.einheit)] : []), senden);

    form.addEventListener('submit', e => {
      e.preventDefault();
      setzeWert(f, feld.value.trim());
      const zahlFalsch = feld.type === 'number' && !feld.validity.valid && 'Bitte geben Sie eine Zahl ab 1 ein.';
      const meldung = zahlFalsch || fehlerIn(f);
      if (!meldung) return weiter(f);
      setzeWert(f, '');
      fehler.textContent = meldung;
      feld.setAttribute('aria-invalid', 'true');
      feld.focus();
    });
    return [...teile, form, fehler];
  }

  // --- Verlauf: immer neu aus dem Stand des Formulars aufgebaut ---
  const frageId = (f) => `chatFrage-${name(f)}`;

  function sprechblase(f, offen) {
    const text = neu('p', 'chat-blase', typeof f.frage === 'function' ? f.frage() : f.frage);
    if (offen) {
      text.id = frageId(f);
      text.tabIndex = -1;
    }
    return text;
  }

  function beantwortet(f) {
    const block = neu('div', 'chat-paar');
    const zeile = neu('div', 'chat-antwort');
    const aendern = neu('button', 'chat-aendern', 'Ändern');
    aendern.setAttribute('aria-label', `Antwort ändern: ${antwortText(f)}`);
    aendern.addEventListener('click', () => { aktuell = f; zeige(); });
    zeile.append(aendern, neu('p', 'chat-blase chat-blase--kunde', antwortText(f)));
    block.append(sprechblase(f), zeile);
    return block;
  }

  function offeneFrage(f) {
    const block = neu('div', 'chat-paar chat-paar--offen');
    block.append(sprechblase(f, true));
    if (f.hilfe) block.append(neu('p', 'chat-hinweis', f.hilfe));
    block.append(...(f.fotos ? fotoFrage(f) : f.feld ? auswahl(f) : eingabe(f)));
    if (!istPflicht(f) && !f.fotos) {
      const skip = neu('button', 'chat-ueberspringen', 'Überspringen');
      skip.addEventListener('click', () => ueberspringen(f));
      block.append(skip);
    }
    return block;
  }

  // --- Anfang: freie Beschreibung und Fotos. Einmal gebaut, damit ein angefangener Text stehen bleibt ---
  const anfang = neu('form', 'chat-paar chat-paar--offen');
  anfang.noValidate = true;
  const anfangFrage = neu('p', 'chat-blase', 'Was brauchen Sie, und was für einen Boden haben Sie?');
  anfangFrage.id = 'chatAnfang';
  anfangFrage.tabIndex = -1;
  const anfangText = neu('textarea', 'chat-beschreibung');
  anfangText.rows = 6;
  anfangText.maxLength = 1200; // wie MAX_TEXT in api/chat.js
  anfangText.placeholder = 'Zum Beispiel: Wir haben etwa 40 m² Eichenparkett in zwei Zimmern, mit vielen Kratzern. Es soll geschliffen und neu lackiert werden.';
  anfangText.setAttribute('aria-labelledby', 'chatAnfang');
  anfangText.setAttribute('aria-describedby', 'chatAnfangFehler');
  const anfangFehler = neu('p', 'chat-fehler');
  anfangFehler.id = 'chatAnfangFehler';
  anfangFehler.setAttribute('role', 'alert');
  const anfangWeiter = neu('button', 'chat-weiter', 'Weiter');
  anfangWeiter.type = 'submit';
  const anfangSkip = neu('button', 'chat-ueberspringen', 'Lieber Fragen zum Antippen');
  anfangSkip.addEventListener('click', () => starte(anfangText.value.trim()));
  anfang.append(anfangFrage, anfangText, anfangFehler, anfangWeiter, anfangSkip);
  anfang.addEventListener('submit', e => {
    e.preventDefault();
    const text = anfangText.value.trim();
    const leer = !text && !formular.fotos.length;
    anfangFehler.textContent = leer ? 'Bitte schreiben Sie kurz, worum es geht, oder wählen Sie Fotos aus.' : '';
    if (leer) return anfangText.focus();
    starte(text);
  });

  // Der Hinweis verschwindet, sobald Text oder Fotos da sind
  anfangText.addEventListener('input', () => { anfangFehler.textContent = ''; });
  fotoFeld.addEventListener('fotosneu', () => { anfangFehler.textContent = ''; });

  function zeigeAnfang(springen) {
    anfangFehler.before(fotoFeld);
    knopfWeiter = anfangWeiter;
    ohneFotos = 'Weiter';
    verlauf.replaceChildren(anfang);
    formular.zeigeChat('Womit können wir helfen?', 0);
    if (!springen) return;
    anfangFrage.focus({ preventScroll: true });
    anfang.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function starte(text) {
    anfangWeiter.disabled = anfangSkip.disabled = true;
    const starten = await kiBereit; // wer schnell schreibt, soll die KI trotzdem bekommen
    anfangWeiter.disabled = anfangSkip.disabled = false;
    if (!sichtbar || !amAnfang) return; // inzwischen ins Formular gewechselt
    amAnfang = false;
    geantwortet = true;
    beschreibung = text;
    if (starten && !ki) starten();
    if (ki && text) return anKi(text, true);
    if (text) notiere(`Im Chat geschrieben: ${text}`);
    zeige();
  }

  // Wechselt der Kunde vorher ins Formular, steht sein Text dort als Nachricht. Kommt er zurück, wandert er wieder her.
  let mitgenommen = '';
  function nimmMit() {
    const text = anfangText.value.trim();
    mitgenommen = amAnfang && text && notiere(text) ? text : '';
  }
  function holeZurueck() {
    const nachricht = $('nachricht');
    if (mitgenommen && nachricht.value.endsWith(mitgenommen)) nachricht.value = nachricht.value.slice(0, -mitgenommen.length).trim();
    else if (mitgenommen) anfangText.value = ''; // im Formular geändert, gilt jetzt dort
    mitgenommen = '';
  }

  const kopf = () => (beschreibung ? [blase(beschreibung, true)] : []);

  function zeige(optionen = {}) {
    // Wer im Formular schon weiter war, braucht die Beschreibung nicht mehr. Arbeiten und Fläche können aus dem Link kommen.
    if (amAnfang && fragen().some(f => !['arbeiten', 'flaeche', 'fotoFeld'].includes(name(f)) && hatWert(f))) amAnfang = false;
    if (amAnfang) return zeigeAnfang(optionen.springen !== false);
    if (ki) return zeigeMitKi(optionen);
    const { springen = true } = optionen;
    fotosZurueck();
    const liste = fragen();
    if (!liste.includes(aktuell)) aktuell = liste.find(f => !erledigt(f)) || null;
    const bis = aktuell ? liste.indexOf(aktuell) : liste.length;
    const bloecke = liste.slice(0, bis).map(beantwortet);

    if (aktuell) {
      const offen = offeneFrage(aktuell);
      verlauf.replaceChildren(...kopf(), ...bloecke, offen);
      formular.zeigeChat(`Frage ${bis + 1} von ${liste.length}`, bis / (liste.length + 1));
      if (!springen) return;
      const feld = offen.querySelector('.chat-eingabe input');
      // Nur wo es nichts anzutippen gibt, gleich ins Feld. Sonst verdeckt die Handytastatur die Vorschläge.
      const fokus = feld && !offen.querySelector('.chat-wahl') && feld.type !== 'date' ? feld : $(frageId(aktuell));
      fokus.focus({ preventScroll: true });
      offen.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      zumSchluss(bloecke);
    }
  }

  function zumSchluss(bloecke) {
    const schluss = neu('p', 'chat-blase', 'Danke, das reicht uns schon. Wie erreichen wir Sie? Tragen Sie bitte unten Ihre Kontaktdaten ein.');
    schluss.id = 'chatFrage';
    schluss.tabIndex = -1;
    verlauf.replaceChildren(...kopf(), ...bloecke, schluss);
    document.querySelector('.chat-fragen').open = false; // sonst stehen die Zwischenfragen vor den Kontaktfeldern
    formular.fertig(schluss);
    schluss.focus({ preventScroll: true });
  }

  // --- Mit KI: freies Schreiben, dazu die Fragen, die sie auswählt ---
  const blase = (text, vonKunde) => neu('p', vonKunde ? 'chat-blase chat-blase--kunde' : 'chat-blase', text);

  function zeigeMitKi({ springen = true } = {}) {
    // Angefangene Eingaben in den anderen offenen Fragen behalten
    const entwuerfe = [...verlauf.querySelectorAll('input[data-fuer]')].map(feld => [feld.dataset.fuer, feld.value]);
    fotosZurueck();
    const liste = fragen();
    if (!liste.includes(aktuell)) aktuell = null;
    const fehlt = liste.filter(f => !erledigt(f));
    const offen = aktuell ? [aktuell] : fehlt.filter(f => ki.plan.includes(name(f)));
    if (!offen.length && fehlt.length && !laedt) return void anKi('');

    const bloecke = liste.filter(f => erledigt(f) && !offen.includes(f)).map(beantwortet);
    if (!fehlt.length && !aktuell) return zumSchluss([...bloecke, ...ki.blasen]);

    const neueste = neu('div', 'chat-paar chat-gruppe');
    neueste.append(...ki.blasen);
    if (laedt) {
      const warten = neu('p', 'chat-blase chat-blase--wartet', 'Einen Moment …');
      warten.setAttribute('role', 'status');
      neueste.append(warten);
    } else {
      neueste.append(...offen.map(offeneFrage), freitext());
    }
    verlauf.replaceChildren(...kopf(), ...bloecke, neueste);
    entwuerfe.forEach(([id, wert]) => {
      const feld = verlauf.querySelector(`input[data-fuer="${id}"]`);
      if (feld && !feld.value) feld.value = wert;
    });
    const titel = fehlt.length === 1 ? 'Noch 1 Frage' : `Noch ${fehlt.length} Fragen`;
    formular.zeigeChat(titel, (liste.length - fehlt.length) / (liste.length + 1));
    if (!springen) return;
    if (offen.length && !laedt) $(frageId(offen[0])).focus({ preventScroll: true });
    neueste.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function freitext() {
    const form = neu('form', 'chat-eingabe chat-freitext');
    const feld = neu('input');
    feld.type = 'text';
    feld.dataset.fuer = 'freitext';
    feld.maxLength = 500;
    feld.placeholder = 'Oder einfach schreiben …';
    feld.setAttribute('aria-label', 'Nachricht an den KI-Assistenten');
    const senden = neu('button', 'chat-weiter', 'Senden');
    senden.type = 'submit';
    form.append(feld, senden);
    form.addEventListener('submit', e => {
      e.preventDefault();
      const text = feld.value.trim();
      feld.value = '';
      if (text) anKi(text);
    });
    return form;
  }

  // Was der Kunde schreibt, geht immer auch wörtlich mit der Anfrage mit. So fehlt nichts, falls die KI etwas falsch versteht.
  function notiere(zeile) {
    const nachricht = $('nachricht');
    const text = [nachricht.value.trim(), zeile].filter(Boolean).join('\n');
    if (text.length > nachricht.maxLength) return false;
    nachricht.value = text;
    return true;
  }

  // Die Beschreibung vom Anfang steht schon oben im Verlauf
  async function anKi(text, vomAnfang) {
    const bisher = fragen();
    ki.blasen = text && !vomAnfang ? [blase(text, true)] : [];
    aktuell = null;
    laedt = true;
    zeigeMitKi();
    try {
      const ergebnis = await ki.frageKi({
        text,
        // Postleitzahl und Datum braucht die KI nicht
        stand: Object.fromEntries(bisher.filter(f => hatWert(f) && !f.fotos && !['plz', 'terminVon', 'terminBis'].includes(name(f)))
          .map(f => [name(f), f.feld ? formular.data[f.feld] : $(f.id).value])),
        offen: bisher.filter(f => !erledigt(f)).map(name)
      });
      laedt = false;
      uebernehme(text, ergebnis);
    } catch (e) {
      laedt = false;
      if (text) notiere(`Im Chat geschrieben: ${text}`);
      const grund = ki.test ? ` (Test: Die KI hat nicht geantwortet, Grund: ${e.message})` : '';
      ki = null;
      begruessung.textContent = begruessungOhneKi + grund;
      if (sichtbar) zeige();
    }
  }

  function uebernehme(text, { angaben, ohne, fragen: plan, auskunft, notieren }) {
    Object.assign(ki.ohne, ohne);
    const gesetzt = FRAGEN.filter(f => Object.hasOwn(angaben, name(f)));
    const vorher = new Map(gesetzt.map(f => [f, antwortText(f)]));
    gesetzt.forEach(f => {
      const wert = angaben[name(f)];
      setzeWert(f, mehrfach(f) && name(f) === 'arbeiten' ? [...new Set([...(formular.data.arbeiten || []), ...wert])] : wert);
    });
    if (text) {
      const passt = notiere(`Im Chat geschrieben: ${text}`);
      // Nur nennen, was neu ist und im Formular wirklich angekommen ist
      const verstanden = fragen().filter(f => gesetzt.includes(f) && hatWert(f) && antwortText(f) !== vorher.get(f)).map(antwortText);
      if (verstanden.length) ki.blasen.push(blase(`Verstanden: ${verstanden.join(', ')}. Sie können alles noch ändern.`));
      if (ANTWORTEN[auskunft]) ki.blasen.push(blase(ANTWORTEN[auskunft][1]));
      else if (notieren || !verstanden.length) {
        ki.blasen.push(blase(passt
          ? 'Das habe ich für Parkett Heidt notiert. Es geht mit Ihrer Anfrage mit, sobald Sie sie absenden.'
          : 'So viel Text passt nicht in die Anfrage. Rufen Sie uns dafür bitte an.'));
      }
    }
    // Welche Fragen passen, entscheidet das Formular. Ort, Termin und Fotos kommen erst, wenn zur Arbeit alles klar ist.
    // Die Auswahl der KI steht vorn, der Rest folgt in der festen Reihenfolge.
    const fehlt = fragen().filter(f => !erledigt(f));
    const zurArbeit = fehlt.filter(f => f.step !== 'termin');
    const moeglich = (zurArbeit.length ? zurArbeit : fehlt).map(name);
    ki.plan = [...new Set([...plan.filter(f => moeglich.includes(f)), ...moeglich])].slice(0, 3);
    if (sichtbar) zeige(); // sonst ist der Kunde inzwischen im Formular
  }

  const begruessung = verlauf.previousElementSibling;
  const begruessungOhneKi = begruessung.textContent;

  // Erst nachfragen, ob es die KI gibt. Bis dahin und ohne sie gilt der feste Ablauf.
  const kiBereit = (async () => {
    try {
      const antwort = await fetch('/api/chat', { signal: AbortSignal.timeout(5000) });
      const status = await antwort.json();
      if (!status.ki) return;
      const { frageKi } = await import('./konfigurator-ki.js');
      return () => {
        ki = { frageKi, plan: ['arbeiten'], blasen: [], ohne: {}, test: status.test };
        begruessung.textContent = 'Guten Tag! Ich bin der KI-Assistent von Parkett Heidt. Beschreiben Sie einfach, worum es geht. Danach frage ich nur, was noch fehlt. Name und Telefonnummer bitte erst am Ende.'
          + (status.test === 'demo' ? ' (Test mit nachgestellter KI)' : status.test ? ` (Test mit echter KI über ${status.test})` : '');
      };
    } catch { /* keine KI, der Chat läuft mit festen Fragen */ }
  })();

  // --- Zwischenfragen: feste Antworten, eigene Fragen gehen mit der Anfrage an den Betrieb ---
  function baueFaq() {
    const liste = neu('div', 'chat-auswahl');
    const ausgabe = neu('div');
    ausgabe.setAttribute('role', 'status');
    const sage = (frage, antwort, seite) => {
      const blase = neu('p', 'chat-blase', antwort);
      if (seite) {
        const link = neu('a', '', 'Mehr dazu');
        link.href = seite;
        link.setAttribute('aria-haspopup', 'dialog');
        blase.append(' ', link);
      }
      ausgabe.replaceChildren(neu('p', 'chat-blase chat-blase--kunde', frage), blase);
      ausgabe.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };
    liste.append(...ANTWORTEN.map(([frage, antwort, seite]) => knopf(frage, '', () => sage(frage, antwort, seite))));

    const form = neu('form', 'chat-eingabe');
    const feld = neu('input');
    feld.type = 'text';
    feld.maxLength = 300;
    feld.required = true;
    feld.placeholder = 'Andere Frage';
    feld.setAttribute('aria-label', 'Andere Frage an Parkett Heidt');
    const senden = neu('button', 'chat-weiter', 'Notieren');
    senden.type = 'submit';
    form.append(feld, senden);
    form.addEventListener('submit', e => {
      e.preventDefault();
      const frage = feld.value.trim();
      if (!frage) return;
      if (!notiere(`Frage: ${frage}`)) return sage(frage, 'So viel Text passt nicht in die Anfrage. Rufen Sie uns dafür bitte an.');
      feld.value = '';
      sage(frage, 'Das beantworten wir Ihnen persönlich. Ihre Frage ist notiert und geht mit Ihrer Anfrage mit, sobald Sie sie absenden.');
    });
    $('chatFaq').append(liste, form, ausgabe);
  }
  baueFaq();

  return {
    schliessen() {
      sichtbar = false;
      nimmMit();
      fotosZurueck();
    },
    /** bisSchritt: Was im Formular schon hinter dem Besucher liegt, fragt der Chat nicht noch einmal. */
    oeffnen(bisSchritt, optionen) {
      const liste = formular.steps();
      const hinter = liste.slice(0, Math.max(0, liste.indexOf(bisSchritt)));
      FRAGEN.forEach(f => { if (hinter.includes(f.step)) gesehen.add(name(f)); });
      aktuell = null;
      sichtbar = true;
      holeZurueck();
      zeige(optionen);
      kiBereit.then(starten => {
        // Wer schon antwortet, behält den festen Ablauf
        if (!starten || ki || geantwortet || !sichtbar) return;
        starten();
        if (!amAnfang) zeige({ springen: false }); // sonst ginge beim Schreiben die Handytastatur zu
      });
    },
    zurueck() {
      aktuell = fragen().at(-1);
      zeige();
    }
  };
}
