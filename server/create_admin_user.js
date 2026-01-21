const fs = require('fs');
const path = require('path');
const admin = require('firebase-admin');

function usage() {
  console.log('Usage: node create_admin_user.js --email admin@example.com --password Pass1234');
  process.exit(1);
}

const args = require('minimist')(process.argv.slice(2));
const email = args.email || args.e;
const password = args.password || args.p;

if (!email || !password) usage();

// Initialize Admin SDK. It will use GOOGLE_APPLICATION_CREDENTIALS env var if set.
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
    // Check if user exists
    let user;
    try {
      user = await admin.auth().getUserByEmail(email);
      console.log('User already exists:', user.uid);
    } catch (err) {
      if (err.code === 'auth/user-not-found' || /user-not-found/i.test(err.message)) {
        user = null;
      } else {
        throw err;
      }
    }

    if (!user) {
      const created = await admin.auth().createUser({
        email,
        password,
        emailVerified: true,
        disabled: false,
      });
      console.log('Created user:', created.uid);

      // Optionally add a doc in Firestore under collection `admins`
      try {
        const db = admin.firestore();
        await db.collection('admins').doc(created.uid).set({
          email,
          role: 'admin',
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        console.log('Created Firestore admin doc for', created.uid);
      } catch (err) {
        console.warn('Could not create Firestore doc (check Firestore enabled & permissions):', err.message || err);
      }
    } else {
      console.log('No action taken. If you want to update password, use admin.auth().updateUser in a script.');
    }
  } catch (err) {
    console.error('Error:', err.message || err);
    process.exit(1);
  }
}

run();
