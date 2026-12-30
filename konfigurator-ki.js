/**
 * Verbindung des Chats zur KI (api/chat.js). Die Antwort ist eine Oberfläche nach A2UI 1.0.
 * Der Katalog kennt nur unsere eigenen Bausteine, gezeichnet werden sie in konfigurator-chat.js
 * mit denselben Karten wie im Formular.
 */
import { Catalog, MessageProcessor } from '@a2ui/web_core';
import { CommonSchemas } from '@a2ui/web_core/v1_0';
import { z } from 'zod';

const KATALOG = 'https://parkettheidt.de/a2ui/anfrage/v1'; // wie in api/chat.js
const katalog = new Catalog(KATALOG, '1.0', [
  { name: 'Formular', schema: z.object({ children: CommonSchemas.ChildList }) },
  { name: 'Frage', schema: z.object({ feld: z.string() }) },
  { name: 'Auskunft', schema: z.object({ nummer: z.number().int() }) },
  { name: 'Notiz', schema: z.object({}) }
]);

/** Liefert { angaben, fragen, ohne, auskunft, notieren } oder wirft einen Fehler. */
export async function frageKi(eingabe) {
  const antwort = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(eingabe),
    signal: AbortSignal.timeout(12_000)
  });
  const { ok, nachrichten, grund } = await antwort.json();
  if (!ok) throw new Error(grund);

  const prozessor = new MessageProcessor([katalog]);
  try {
    prozessor.processMessages(nachrichten);
    const flaeche = prozessor.model.getSurface('anfrage');
    const baustein = (id) => flaeche.componentsModel.get(id);
    const teile = baustein('root').properties.children.map(baustein);
    const vom = (typ) => teile.filter(t => t.type === typ).map(t => t.properties);
    return {
      angaben: { ...flaeche.dataModel.get('/angaben') },
      ohne: { ...flaeche.dataModel.get('/ohne') },
      fragen: vom('Frage').map(f => f.feld),
      auskunft: vom('Auskunft')[0]?.nummer,
      notieren: vom('Notiz').length > 0
    };
  } finally {
    prozessor.dispose();
  }
}
