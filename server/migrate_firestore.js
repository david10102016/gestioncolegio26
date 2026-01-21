const fs = require('fs');
const path = require('path');
const admin = require('firebase-admin');
const args = require('minimist')(process.argv.slice(2));

function usage() {
  console.log('Usage: node migrate_firestore.js --srcKey C:\\path\\src.json --dstKey C:\\path\\dst.json --collections avisos,estudiantes');
  console.log('Or use --all to migrate all root collections.');
  process.exit(1);
}

const srcKey = args.srcKey || args.s;
const dstKey = args.dstKey || args.d;
const collectionsArg = args.collections || args.c;
const migrateAll = !!args.all;

if (!srcKey || !dstKey) usage();

function loadJson(p) {
  const abs = path.isAbsolute(p) ? p : path.resolve(process.cwd(), p);
  return JSON.parse(fs.readFileSync(abs, 'utf8'));
}

const srcCred = loadJson(srcKey);
const dstCred = loadJson(dstKey);

const srcApp = admin.initializeApp({ credential: admin.credential.cert(srcCred) }, 'src');
const dstApp = admin.initializeApp({ credential: admin.credential.cert(dstCred) }, 'dst');

const srcDb = srcApp.firestore();
const dstDb = dstApp.firestore();

async function copyDocument(srcDocRef, dstDocRef) {
  const snap = await srcDocRef.get();
  if (!snap.exists) return;
  await dstDocRef.set(snap.data());

  // Copy subcollections recursively
  const subs = await srcDocRef.listCollections();
  for (const sub of subs) {
    const docs = await sub.listDocuments();
    for (const d of docs) {
      const dstSubRef = dstDocRef.collection(sub.id).doc(d.id);
      await copyDocument(d, dstSubRef);
    }
  }
}

async function copyCollection(name) {
  console.log('Copying collection:', name);
  const colRef = srcDb.collection(name);
  const docs = await colRef.listDocuments();
  for (const docRef of docs) {
    const dstDocRef = dstDb.collection(name).doc(docRef.id);
    await copyDocument(docRef, dstDocRef);
    console.log('  migrated', name + '/' + docRef.id);
  }
}

async function listRootCollections() {
  return await srcDb.listCollections().then(cols => cols.map(c => c.id));
}

(async function run() {
  try {
    let cols = [];
    if (migrateAll) {
      cols = await listRootCollections();
    } else if (collectionsArg) {
      cols = collectionsArg.split(',').map(s => s.trim()).filter(Boolean);
    } else {
      usage();
    }

    for (const c of cols) {
      await copyCollection(c);
    }

    console.log('Migration completed.');
    process.exit(0);
  } catch (err) {
    console.error('Migration error:', err);
    process.exit(1);
  }
})();
