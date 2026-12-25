/**
 * Was die KI im Chat setzen und fragen darf. Alles andere verwirft der Server.
 * Kennungen und Werte müssen zu konfigurator.html passen.
 *   werte  erlaubte Auswahl, mehrere = Mehrfachauswahl
 *   bis    größte erlaubte ganze Zahl
 */
const ja = ['ja', 'nein'];
const jaOffen = [...ja, 'offen'];

export const FELDER = {
  arbeiten: { werte: ['verlegen', 'schleifen', 'reparatur', 'pflege', 'sockelleisten', 'treppe', 'beratung'], mehrere: true },
  versiegelung: { werte: ['lack', 'oel', 'wachs', 'offen'] },
  lackart: { werte: ['1k', '2k', 'invisible', 'supra', 'offen'] },
  bodenVorhanden: { werte: ['landhausdielen', 'massivholzdielen', 'stabparkett', 'holz', 'vinyl', 'laminat', 'anderes', 'offen'], mehrere: true },
  bodenart: { werte: ['landhausdielen', 'massivholzdielen', 'stabparkett', 'vinyl', 'laminat', 'anderes', 'offen'], mehrere: true },
  treppeMaterial: { werte: ['holz', 'beton', 'stein', 'offen'] },
  treppeStufen: { bis: 200 },
  flaeche: { bis: 10000 },
  flaecheVerlegen: { bis: 10000 },
  raeume: { bis: 100 },
  holzart: { werte: ['eiche', 'buche', 'ahorn', 'nussbaum', 'andere', 'offen'] },
  zustand: { werte: ['matt', 'kratzer', 'dellen', 'flecken', 'fugen', 'lose', 'offen'], mehrere: true },
  nachoelen: { werte: jaOffen },
  altbodenRaus: { werte: jaOffen },
  bodenGekauft: { werte: jaOffen },
  fussleistenDazu: { werte: ja },
  flArbeiten: { werte: ['neu', 'entfernen'], mehrere: true },
  flLieferung: { werte: ['heidt', 'kunde'] },
  flMeter: { bis: 10000 },
  plz: { muster: /^\d{5}$/ },
  etage: { werte: ['eg', '1', '2', '3', '4', '5+', 'keller', 'dachgeschoss'] },
  aufzug: { werte: ja },
  // Ein genaues Datum wählt der Kunde selbst
  zeitrahmen: { werte: ['asap', '1-2wochen', '3-4wochen', '1-3monate', '3-6monate', 'flexibel'] }
};

// Diese Fragen darf die KI stellen, aber nicht selbst beantworten
export const NUR_FRAGEN = ['terminVon', 'terminBis', 'fotoFeld'];

// Feste Antworten, in der Reihenfolge von ANTWORTEN in konfigurator-chat.js
export const AUSKUENFTE = ['oberflaechen', 'schleifen-oder-austauschen', 'dauer-schleifen', 'dauer-verlegen', 'staub', 'moebel', 'fussbodenheizung', 'kosten'];

// Vorschläge nach Wichtigkeit. Der Chat zeigt davon die ersten drei, die im Formular gerade nötig sind.
export const MAX_FRAGEN = 12;

const NICHT_SCHLEIFBAR = ['vinyl', 'laminat', 'anderes'];

function wertPruefen(feld, wert) {
  if (feld.muster) return feld.muster.test(String(wert)) ? String(wert) : null;
  if (feld.bis) return Number.isInteger(Number(wert)) && Number(wert) > 0 && Number(wert) <= feld.bis ? String(Number(wert)) : null;
  const liste = [...new Set([].concat(wert))].filter(w => feld.werte.includes(w));
  if (!liste.length) return null;
  return feld.mehrere ? liste : liste[0];
}

/** Lässt nur bekannte Felder mit erlaubten Werten durch. */
export function angabenPruefen(roh) {
  const angaben = {};
  for (const [name, feld] of Object.entries(FELDER)) {
    if (!Object.hasOwn(Object(roh), name)) continue;
    const wert = wertPruefen(feld, roh[name]);
    if (wert !== null) angaben[name] = wert;
  }
  return angaben;
}

/** Prüft den Vorschlag der KI gegen Felder und Fachregeln. */
export function vorschlagPruefen(vorschlag, stand) {
  const roh = Object(vorschlag);
  const angaben = angabenPruefen(roh.angaben);
  let auskunft = AUSKUENFTE.includes(roh.auskunft) ? roh.auskunft : '';

  // Nur Holz lässt sich schleifen
  const arbeiten = angaben.arbeiten || stand.arbeiten || [];
  if (arbeiten.includes('schleifen') && angaben.bodenVorhanden) {
    const passend = angaben.bodenVorhanden.filter(b => !NICHT_SCHLEIFBAR.includes(b));
    if (passend.length < angaben.bodenVorhanden.length) auskunft = 'schleifen-oder-austauschen';
    if (passend.length) angaben.bodenVorhanden = passend;
    else delete angaben.bodenVorhanden;
  }

  const bekannt = [...Object.keys(FELDER), ...NUR_FRAGEN];
  const fragen = [...new Set([].concat(roh.fragen || []))]
    .filter(f => bekannt.includes(f) && !Object.hasOwn(angaben, f))
    .slice(0, MAX_FRAGEN);
  return { angaben, fragen, auskunft, notieren: roh.notieren === true && !auskunft };
}
