/**
 * KI für den Chat: versteht freie Texte und wählt die nächsten Fragen aus.
 *
 * Die KI schreibt selbst keinen Text an Kunden. Sie nennt nur Kennungen aus lib/chat-felder.js,
 * hier geprüft und als Oberfläche nach A2UI 1.0 zurückgegeben. So kann sie weder Preise noch Zusagen erfinden.
 * Ist sie nicht eingerichtet oder fällt sie aus, stellt der Chat seine festen Fragen selbst.
 *
 * Umgebungsvariablen bei Vercel:
 *   MISTRAL_API_KEY     schaltet die KI von Mistral ein, siehe lib/chat-mistral.js
 *   OPENROUTER_API_KEY  dasselbe Modell über OpenRouter, nur zum Testen: auf der echten Website ohne Wirkung
 *   KI_ANBIETER         nur bei Bedarf: "aus" schaltet die KI ab, sonst "mistral", "openrouter" oder "demo" (nachgestellt, ohne Kosten)
 * Ohne Einträge läuft in Vorschauen demo, auf der echten Website bleibt die KI aus.
 */
import { demo } from '../lib/chat-demo.js';
import { mistral, openrouter } from '../lib/chat-mistral.js';
import { angabenPruefen, vorschlagPruefen, AUSKUENFTE } from '../lib/chat-felder.js';

const ANBIETER = { demo, mistral, openrouter };
const MAX_TEXT = 1200; // wie das Textfeld am Anfang des Chats
const MAX_BYTES = 6000;
const MAX_ANFRAGEN = 40; // je Besucher in 10 Minuten, siehe zuViele()
const FENSTER = 600_000;
export const KATALOG = 'https://parkettheidt.de/a2ui/anfrage/v1';

function aktiv() {
  const { KI_ANBIETER, MISTRAL_API_KEY, OPENROUTER_API_KEY, VERCEL_ENV } = process.env;
  const bereit = {
    mistral: Boolean(MISTRAL_API_KEY),
    openrouter: Boolean(OPENROUTER_API_KEY) && VERCEL_ENV !== 'production',
    demo: istVorschau() || KI_ANBIETER === 'demo'
  };
  if (KI_ANBIETER) return bereit[KI_ANBIETER] ? KI_ANBIETER : '';
  return Object.keys(bereit).find(name => bereit[name]) || '';
}
// In Vorschauen zeigt der Chat, welche KI läuft und woran sie scheitert
const istVorschau = () => process.env.VERCEL_ENV === 'preview';
const fehler = (status, grund) => Response.json({ ok: false, grund }, { status });

function vonEigenerSeite(request) {
  try {
    const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
    return new URL(request.headers.get('origin')).host === host;
  } catch {
    return false;
  }
}

// Erste Bremse je laufender Funktion. Die feste Grenze setzen Firewall-Regel und Monatslimit beim Anbieter.
const zugriffe = new Map();
function zuViele(request) {
  const wer = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim();
  const jetzt = Date.now();
  if (zugriffe.size > 5000) zugriffe.clear();
  const bisher = (zugriffe.get(wer) || []).filter(zeit => jetzt - zeit < FENSTER);
  zugriffe.set(wer, [...bisher, jetzt]);
  return bisher.length >= MAX_ANFRAGEN;
}

/** E-Mail-Adressen und Telefonnummern bekommt die KI nicht zu sehen. Postleitzahlen und Flächen bleiben. */
export const ohneKontakt = (text) => text
  .replace(/[^\s@]+@[^\s@]+/g, '[entfernt]')
  .replace(/(?:\+|\b0)\d(?:[\s/().-]*\d){5,}/g, '[entfernt]');

function oberflaeche({ angaben, fragen, ohne, auskunft, notieren }) {
  const teile = [
    ...(auskunft ? [{ id: 'auskunft', component: 'Auskunft', nummer: AUSKUENFTE.indexOf(auskunft) }] : []),
    ...(notieren ? [{ id: 'notiz', component: 'Notiz' }] : []),
    ...fragen.map(feld => ({ id: `frage_${feld}`, component: 'Frage', feld }))
  ];
  return [
    { version: '1.0', createSurface: { surfaceId: 'anfrage', catalogId: KATALOG } },
    { version: '1.0', updateDataModel: { surfaceId: 'anfrage', path: '/angaben', value: angaben } },
    { version: '1.0', updateDataModel: { surfaceId: 'anfrage', path: '/ohne', value: ohne } },
    { version: '1.0', updateComponents: { surfaceId: 'anfrage', components: [
      { id: 'root', component: 'Formular', children: teile.map(t => t.id) }, ...teile
    ] } }
  ];
}

/** Nur in Vorschauen: /api/chat?pruefen schickt der KI eine Testanfrage und zeigt das Ergebnis als Text. */
async function pruefen(anbieter) {
  const text = '40 m² Eiche abschleifen, viele Kratzer';
  const zeige = (...zeilen) => new Response(zeilen.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
  if (anbieter === 'demo') return zeige('Es läuft nur die nachgestellte KI.', 'In dieser Vorschau ist kein Schlüssel eingetragen.');
  if (!Object.hasOwn(ANBIETER, anbieter)) return zeige('Die KI ist ausgeschaltet.');
  const beginn = Date.now();
  try {
    const { angaben, fragen, ohne } = vorschlagPruefen(await ANBIETER[anbieter]({ text, stand: {}, offen: ['arbeiten'] }), {});
    return zeige(`Die KI antwortet (${anbieter}, ${Date.now() - beginn} ms).`, `Testanfrage: ${text}`, `Verstanden: ${JSON.stringify(angaben)}`, `Ausgeblendete Antworten: ${JSON.stringify(ohne)}`, `Fragen, die sie vorschlägt (der Chat zeigt davon nur die passenden): ${fragen.join(', ')}`);
  } catch (e) {
    return zeige('Die KI antwortet nicht.', `Grund: ${e.name}`);
  }
}

/** Sagt der Seite, ob der Chat mit KI läuft. */
export function GET(request) {
  const anbieter = aktiv();
  if (istVorschau() && new URL(request.url).searchParams.has('pruefen')) {
    return zuViele(request) ? fehler(429, 'zu-viele') : pruefen(anbieter);
  }
  return Response.json({ ki: Object.hasOwn(ANBIETER, anbieter), test: istVorschau() ? anbieter : '' }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request) {
  if (!vonEigenerSeite(request)) return fehler(403, 'herkunft');
  const anbieter = aktiv();
  if (!Object.hasOwn(ANBIETER, anbieter)) return fehler(503, 'nicht-eingerichtet');
  if (zuViele(request)) return fehler(429, 'zu-viele');

  let eingabe;
  try {
    const roh = await request.text();
    if (roh.length > MAX_BYTES) return fehler(413, 'zu-lang');
    eingabe = Object(JSON.parse(roh));
  } catch {
    return fehler(400, 'ungueltig');
  }
  const text = ohneKontakt(String(eingabe.text ?? '').trim().slice(0, MAX_TEXT));
  const stand = angabenPruefen(eingabe.stand);
  delete stand.plz;
  const offen = (Array.isArray(eingabe.offen) ? eingabe.offen : []).filter(f => typeof f === 'string').slice(0, 40);

  try {
    const vorschlag = await ANBIETER[anbieter]({ text, stand, offen });
    return Response.json({ ok: true, nachrichten: oberflaeche(vorschlagPruefen(vorschlag, stand)) });
  } catch (e) {
    console.error('KI im Chat fehlgeschlagen:', e.name); // ohne Kundentext
    return fehler(502, istVorschau() ? e.name : 'ki');
  }
}
