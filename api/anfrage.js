/**
 * Nimmt die Anfrage aus dem Konfigurator an und schickt sie per E-Mail an Parkett Heidt.
 *
 * Zugangsdaten stehen nur in den Umgebungsvariablen bei Vercel:
 *   SMTP_HOST, SMTP_USER, SMTP_PASS   Postfach, über das gesendet wird
 *   SMTP_PORT                         freiwillig, sonst 465
 *   ANFRAGE_AN                        freiwillig, sonst support@parkett-heidt.de
 *   CRM_WEBHOOK_URL                   freiwillig, Eingang der Bonus-App: https://…/api/v1/leads
 *   CRM_TOKEN                         Schlüssel des API-Zugangs mit dem Recht "Anfragen: Nur abgeben"
 *
 * Alles außer { ok: true } heißt für die Seite: Der Besucher sendet selbst per WhatsApp oder E-Mail.
 * Deshalb wird nie still verworfen, auch nicht bei Verdacht auf Spam.
 */
import nodemailer from 'nodemailer';

const MAX_FOTOS = 5;
const MAX_FOTOS_BYTES = 4_200_000; // Vercel nimmt höchstens 4,5 MB pro Anfrage an
const MAX_TEXT = 8000;

const antwort = (status, grund) => Response.json(grund ? { ok: false, grund } : { ok: true }, { status });
const einzeilig = (wert, laenge) => String(wert ?? '').replace(/[\r\n\t\0]+/g, ' ').trim().slice(0, laenge);
const istJpeg = (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;

function vonEigenerSeite(request) {
  try {
    const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
    return new URL(request.headers.get('origin')).host === host;
  } catch {
    return false;
  }
}

// Antworten für den Eingang der Bonus-App: Feld im Formular, feste Kennung, Frage.
// Die Kennungen nicht ändern, ihnen kann man in der App Auftragsfelder zuordnen.
const CRM_ANTWORTEN = [
  ['arbeiten', 'arbeiten', 'Welche Arbeiten?'],
  ['boden', 'boden', 'Welcher Bodenbelag?'],
  ['bodenVorhanden', 'boden-vorhanden', 'Vorhandener Boden'],
  ['holzart', 'holzart', 'Welche Holzart?'],
  ['zustand', 'zustand', 'Zustand des Bodens'],
  ['nachoelen', 'nachoelen', 'Holzboden nachölen?'],
  ['flaecheM2', 'flaeche', 'Fläche in m²'],
  ['flaecheVerlegenM2', 'flaeche-verlegen', 'Davon neu verlegen in m²'],
  ['raeume', 'raeume', 'Anzahl Räume'],
  ['treppeMaterial', 'treppe-material', 'Woraus ist die Treppe heute?'],
  ['treppeStufen', 'treppe-stufen', 'Anzahl Stufen'],
  ['alterBodenRaus', 'alter-boden-raus', 'Muss der alte Boden raus?'],
  ['neuerBodenVorhanden', 'neuer-boden-vorhanden', 'Neuer Boden schon vorhanden?'],
  ['versiegelung', 'versiegelung', 'Lack, Öl oder Hartwachs?'],
  ['lackart', 'lackart', 'Welcher Lack?'],
  ['fussleisten', 'fussleisten', 'Fußleisten'],
  ['fussleistenMeter', 'fussleisten-meter', 'Fußleisten in Metern'],
  ['fussleistenBesorgt', 'fussleisten-besorgt', 'Wer besorgt die Fußleisten?'],
  ['plz', 'plz', 'Postleitzahl'],
  ['etage', 'etage', 'Etage'],
  ['aufzug', 'aufzug', 'Aufzug vorhanden?'],
  ['zeitraum', 'zeitraum', 'Gewünschter Zeitraum']
];

/** Baut die Anfrage für POST /api/v1/leads der Bonus-App. Unbekannte Felder lehnt sie ab. */
function crmAnfrage(roh, anzahlFotos) {
  let daten;
  try {
    daten = Object(JSON.parse(roh));
  } catch {
    daten = {};
  }
  // Steuer- und unsichtbare Richtungszeichen lehnt die Bonus-App ab
  const feld = (name, laenge) => [...(['string', 'number'].includes(typeof daten[name]) ? String(daten[name]) : '')
    .toWellFormed()
    .replace(/\r\n?/g, '\n')
    .replace(/[\0-\x08\x0b-\x1f\x7f-\x9f\u061c\u200b\u200e\u200f\u202a-\u202e\u2060\u2066-\u2069\ufeff]/g, '')
    .trim()].slice(0, laenge).join(''); // ganze Zeichen, damit kein Emoji zerteilt wird

  const answers = CRM_ANTWORTEN
    .map(([name, key, question]) => ({ key, question, answer: feld(name, 500) }))
    .filter(({ answer }) => answer);
  if (anzahlFotos) answers.push({ key: 'fotos', question: 'Fotos', answer: `${anzahlFotos}, siehe E-Mail` });

  const email = feld('email', 160);
  const emailGueltig = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  if (email && !emailGueltig) answers.push({ key: 'email-unklar', question: 'E-Mail (bitte prüfen)', answer: email });

  const bestaetigt = feld('hinweisBestaetigt', 30);
  return {
    name: feld('name', 255) || undefined,
    company: feld('firma', 255) || undefined,
    phone: feld('telefon', 160) || undefined,
    email: emailGueltig ? email : undefined,
    message: feld('nachricht', 5000) || undefined,
    answers,
    source: { kind: 'form', label: 'Website-Formular' },
    consent: {
      label: 'Datenschutzhinweis im Formular',
      text: feld('hinweis', 4000) || undefined,
      accepted_at: /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/.test(bestaetigt) ? bestaetigt : undefined
    }
  };
}

/** Übergibt die Anfrage an das CRM. Ein Fehler hält die E-Mail nie auf. */
async function anCrm(anfrage) {
  try {
    const { CRM_WEBHOOK_URL, CRM_TOKEN } = process.env;
    if (new URL(CRM_WEBHOOK_URL).protocol !== 'https:') throw new Error('nur https');
    const antwortCrm = await fetch(CRM_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(CRM_TOKEN && { Authorization: `Bearer ${CRM_TOKEN}` }) },
      body: JSON.stringify(anfrage), // lässt leere Felder (undefined) weg
      redirect: 'error',
      signal: AbortSignal.timeout(8000)
    });
    if (!antwortCrm.ok) throw new Error(`Status ${antwortCrm.status}`);
    return true;
  } catch (fehler) {
    // Ohne Adresse und Kundendaten, die Adresse kann einen Schlüssel enthalten
    console.error('CRM-Übergabe fehlgeschlagen:', /^(Status \d+|nur https)$/.test(fehler.message) ? fehler.message : fehler.name);
    return false;
  }
}

export async function POST(request) {
  const { SMTP_HOST, SMTP_USER, SMTP_PASS, SMTP_PORT, ANFRAGE_AN } = process.env;
  if (!vonEigenerSeite(request)) return antwort(403, 'herkunft');
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return antwort(503, 'nicht-eingerichtet');

  let form;
  try {
    form = await request.formData();
  } catch {
    return antwort(400, 'ungueltig');
  }

  // Spam: verstecktes Feld ausgefüllt oder Formular in unter drei Sekunden abgeschickt
  if (form.get('zusatz') || !(Number(form.get('dauer')) >= 3)) return antwort(422, 'spam');

  const text = String(form.get('text') ?? '').replace(/\0/g, '').trim();
  const name = einzeilig(form.get('name'), 120);
  const telefon = einzeilig(form.get('telefon'), 40);
  const plz = einzeilig(form.get('plz'), 5);
  const arbeiten = einzeilig(form.get('arbeiten'), 120);
  const email = einzeilig(form.get('email'), 200);
  if (!text || text.length > MAX_TEXT || !name || !telefon || !/^\d{5}$/.test(plz)) return antwort(400, 'ungueltig');

  const dateien = form.getAll('fotos');
  if (dateien.length > MAX_FOTOS || dateien.some(d => typeof d === 'string')) return antwort(400, 'fotos');
  if (dateien.reduce((summe, d) => summe + d.size, 0) > MAX_FOTOS_BYTES) return antwort(413, 'fotos');
  const fotos = await Promise.all(dateien.map(async d => Buffer.from(await d.arrayBuffer())));
  if (!fotos.every(istJpeg)) return antwort(400, 'fotos');

  const crmFehlt = process.env.CRM_WEBHOOK_URL && !(await anCrm(crmAnfrage(form.get('daten'), fotos.length)));

  const port = Number(SMTP_PORT) || 465;
  const transport = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    requireTLS: port !== 465, // nie unverschlüsselt senden
    auth: { user: SMTP_USER, pass: SMTP_PASS },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 20000
  });

  try {
    await transport.sendMail({
      from: { name: 'Anfrage Website', address: SMTP_USER },
      to: ANFRAGE_AN || 'support@parkett-heidt.de',
      replyTo: /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(email) ? { name, address: email } : undefined,
      subject: `Neue Anfrage: ${[arbeiten, plz, name].filter(Boolean).join(', ')}`,
      text: crmFehlt ? `${text}\n\nHINWEIS: Diese Anfrage kam nicht im CRM an. Bitte dort von Hand anlegen.` : text,
      attachments: fotos.map((content, i) => ({ filename: `foto-${i + 1}.jpg`, content, contentType: 'image/jpeg' }))
    });
  } catch (fehler) {
    // Nur der Fehlercode, keine Kundendaten ins Protokoll
    console.error('Anfrage nicht gesendet:', fehler.code || fehler.name, fehler.responseCode || '');
    return antwort(502, 'versand');
  }
  return antwort(200);
}
