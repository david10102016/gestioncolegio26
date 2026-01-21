const admin = require('firebase-admin');
const args = require('minimist')(process.argv.slice(2));

function usage() {
  console.log('Usage: node create_admin_doc.js --uid UID --email admin@example.com [--role admin]');
  process.exit(1);
}

const uid = args.uid || args.u;
const email = args.email || args.e;
const role = args.role || 'admin';

if (!uid || !email) usage();

if (!admin.apps.length) {
  try {
    admin.initializeApp();
  } catch (err) {
    console.error('Failed to initialize firebase-admin:', err.message || err);
    process.exit(1);
  }
}

async function run() {
  try {
    const db = admin.firestore();
    const docRef = db.collection('admins').doc(uid);
    const now = admin.firestore.FieldValue.serverTimestamp();
    await docRef.set({
      email,
      role,
      createdAt: now
    }, { merge: true });
    console.log(`Created/updated admins/${uid}`);
    process.exit(0);
  } catch (err) {
    console.error('Error creating admin doc:', err.message || err);
    process.exit(1);
  }
}

run();
