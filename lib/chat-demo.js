/**
 * Nachgestellte KI zum Ausprobieren und Testen: erkennt Stichwörter, kostet nichts.
 * Antwortet im selben Format wie später das Sprachmodell. Auf der echten Website nie aktiv.
 */
const STICHWORTE = {
  arbeiten: [[/schleif|abschliff/, 'schleifen'], [/verleg/, 'verlegen'], [/repar|ausbesser/, 'reparatur'], [/reinig|säuber|sauber|pfleg/, 'pflege'], [/fu(ß|ss)leist|sockelleist/, 'sockelleisten'], [/trepp/, 'treppe'], [/berat/, 'beratung']],
  boden: [[/landhausdiele/, 'landhausdielen'], [/massivholzdiele/, 'massivholzdielen'], [/stabparkett|fischgr/, 'stabparkett'], [/vinyl/, 'vinyl'], [/laminat/, 'laminat']],
  versiegelung: [[/lack/, 'lack'], [/hartwachs/, 'wachs'], [/\böl|geölt|ölen/, 'oel']],
  lackart: [[/1k/, '1k'], [/2k/, '2k'], [/invisible/, 'invisible'], [/supra/, 'supra']],
  holzart: [[/eiche/, 'eiche'], [/buche/, 'buche'], [/ahorn/, 'ahorn'], [/nussbaum/, 'nussbaum']],
  zustand: [[/kratz/, 'kratzer'], [/delle/, 'dellen'], [/fleck/, 'flecken'], [/fuge/, 'fugen'], [/matt|stumpf/, 'matt'], [/lose|locker/, 'lose']],
  etage: [[/erdgeschoss/, 'eg'], [/keller/, 'keller'], [/dachgeschoss/, 'dachgeschoss']],
  zeitrahmen: [[/sofort|so schnell|dringend/, 'asap'], [/flexibel/, 'flexibel']]
};
const AUSKUNFT = [
  [/kost|preis|teuer/, 'kosten'], [/staub/, 'staub'], [/möbel/, 'moebel'], [/fu(ß|ss)bodenheizung/, 'fussbodenheizung'],
  [/lange.*verleg|verleg.*lange/, 'dauer-verlegen'], [/wie lange|dauer/, 'dauer-schleifen'], [/unterschied|lack oder|öl oder/, 'oberflaechen']
];

// Welche davon wirklich nötig sind, entscheidet das Formular
const REIHENFOLGE = [
  'arbeiten', 'versiegelung', 'lackart', 'bodenVorhanden', 'bodenart', 'treppeMaterial', 'treppeStufen', 'flaeche', 'flaecheVerlegen',
  'raeume', 'holzart', 'zustand', 'nachoelen', 'altbodenRaus', 'bodenGekauft', 'fussleistenDazu', 'flArbeiten', 'flLieferung', 'flMeter',
  'plz', 'etage', 'aufzug', 'zeitrahmen', 'terminVon', 'terminBis', 'fotoFeld'
];

export function demo({ text, stand, offen }) {
  const t = text.toLowerCase();
  const finde = (name) => STICHWORTE[name].filter(([muster]) => muster.test(t)).map(([, wert]) => wert);
  const zahl = (muster) => t.match(muster)?.[1];
  const auskunft = AUSKUNFT.find(([muster]) => muster.test(t))?.[1] || '';
  // Eine reine Frage soll keine Arbeit auswählen
  const nurFrage = auskunft && t.endsWith('?');

  const angaben = {};
  if (!nurFrage) {
    const arbeiten = [...new Set([...(stand.arbeiten || []), ...finde('arbeiten')])];
    if (finde('arbeiten').length) angaben.arbeiten = arbeiten;
    const boden = finde('boden');
    if (boden.length) angaben[arbeiten.includes('verlegen') ? 'bodenart' : 'bodenVorhanden'] = boden;
    if (finde('zustand').length) angaben.zustand = finde('zustand');
    ['versiegelung', 'lackart', 'holzart', 'etage', 'zeitrahmen'].forEach(f => { if (finde(f).length) [angaben[f]] = finde(f); });
    angaben.flaeche = zahl(/(\d+)\s*(?:m²|m2|qm|quadratmeter)/);
    angaben.raeume = zahl(/(\d+)\s*(?:räume|zimmer)/);
    angaben.plz = zahl(/\b(\d{5})\b/);
    angaben.treppeStufen = zahl(/(\d+)\s*stufen/);
  }
  const ausblenden = [];
  if (/parkett|holz|diele/.test(t)) ['bodenart', 'bodenVorhanden'].forEach(feld => ausblenden.push({ feld, werte: ['vinyl', 'laminat', 'anderes'] }));
  if (/kein(en)? lack/.test(t)) {
    delete angaben.versiegelung;
    ausblenden.push({ feld: 'versiegelung', werte: ['lack'] });
  }
  const erkannt = Object.values(angaben).some(Boolean);
  return { angaben, ausblenden, fragen: REIHENFOLGE.filter(f => (offen.includes(f) || Object.values(angaben).some(Boolean)) && !angaben[f] && !stand[f]), auskunft, notieren: Boolean(text) && !erkannt && !auskunft };
}
