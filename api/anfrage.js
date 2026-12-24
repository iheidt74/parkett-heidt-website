/**
 * Nimmt die Anfrage aus dem Konfigurator an und schickt sie per E-Mail an Parkett Heidt.
 *
 * Zugangsdaten stehen nur in den Umgebungsvariablen bei Vercel:
 *   SMTP_HOST, SMTP_USER, SMTP_PASS   Postfach, über das gesendet wird
 *   SMTP_PORT                         freiwillig, sonst 465
 *   ANFRAGE_AN                        freiwillig, sonst support@parkett-heidt.de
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
      text,
      attachments: fotos.map((content, i) => ({ filename: `foto-${i + 1}.jpg`, content, contentType: 'image/jpeg' }))
    });
  } catch (fehler) {
    // Nur der Fehlercode, keine Kundendaten ins Protokoll
    console.error('Anfrage nicht gesendet:', fehler.code || fehler.name, fehler.responseCode || '');
    return antwort(502, 'versand');
  }
  return antwort(200);
}
