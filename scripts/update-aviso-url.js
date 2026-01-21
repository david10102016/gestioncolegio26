#!/usr/bin/env node
// Script para actualizar documento.url en la colección 'avisos'
// Uso:
// node scripts/update-aviso-url.js --publicId="avisos/xxx.pdf" --newUrl="/assets/avisos/organigrama.pdf"
// o
// node scripts/update-aviso-url.js --docId="DOCUMENT_ID" --newUrl="/assets/avisos/organigrama.pdf"

const fs = require('fs');
const path = require('path');

function parseArgs() {
  const args = {};
  process.argv.slice(2).forEach((arg) => {
    const m = arg.match(/^--([^=]+)=(.*)$/);
    if (m) args[m[1]] = m[2];
  });
  return args;
}

async function main() {
  const args = parseArgs();
  const newUrl = args.newUrl;
  const publicId = args.publicId;
  const docId = args.docId;
  const dry = args.dry === 'true' || args.dry === '1';

  if (!newUrl) {
    console.error('Error: --newUrl is required');
    process.exit(1);
  }

  if (!publicId && !docId) {
    console.error('Error: provide either --publicId or --docId');
    process.exit(1);
  }

  // Inicializar Firebase Admin
  let admin;
  try {
    admin = require('firebase-admin');
  } catch (e) {
    console.error('firebase-admin no está instalado. Instálalo con: npm install firebase-admin');
    process.exit(1);
  }

  // Credenciales: usa GOOGLE_APPLICATION_CREDENTIALS o --keyPath
  const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS || args.keyPath;
  if (!keyPath) {
    console.error('Error: configura GOOGLE_APPLICATION_CREDENTIALS o pasa --keyPath=serviceAccount.json');
    process.exit(1);
  }

  if (!fs.existsSync(keyPath)) {
    console.error('Error: el archivo de credenciales no existe en:', keyPath);
    process.exit(1);
  }

  const serviceAccount = require(path.resolve(keyPath));
  admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
  const db = admin.firestore();

  if (docId) {
    const ref = db.collection('avisos').doc(docId);
    console.log(`Actualizando doc ${docId} -> documento.url = ${newUrl}`);
    if (!dry) await ref.update({ 'documento.url': newUrl });
    console.log('Hecho.');
    process.exit(0);
  }

  // Buscar por publicId
  const q = db.collection('avisos').where('documento.publicId', '==', publicId);
  const snap = await q.get();
  if (snap.empty) {
    console.log('No se encontraron documentos con publicId =', publicId);
    process.exit(0);
  }

  console.log(`Encontrados ${snap.size} documentos. Iterando...`);
  let updated = 0;
  for (const doc of snap.docs) {
    console.log(' -', doc.id, 'titulo:', (doc.data() && doc.data().titulo) || '(sin título)');
    if (!dry) {
      await db.collection('avisos').doc(doc.id).update({ 'documento.url': newUrl });
    }
    updated++;
  }

  console.log(`Actualizados: ${updated}`);
  process.exit(0);
}

main().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
