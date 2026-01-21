// ============================================
// CONFIGURACIÓN DE FIREBASE
// ============================================

import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';

// TUS CREDENCIALES DE FIREBASE (actualizadas para el proyecto gestionColegio)
const firebaseConfig = {
  apiKey: "AIzaSyAZj6N2TbBCMa-2sSvqHodUNOD3n9B3wRQ",
  authDomain: "gestioncolegio-325df.firebaseapp.com",
  projectId: "gestioncolegio-325df",
  storageBucket: "gestioncolegio-325df.firebasestorage.app",
  messagingSenderId: "496490044930",
  appId: "1:496490044930:web:16259e061bd294823a111b"
};

// Inicializar Firebase
const app = initializeApp(firebaseConfig);

// Exportar servicios
export const db = getFirestore(app);
export const auth = getAuth(app);

// Gestión escolar actual
export const GESTION_ACTUAL = 2026;

console.log('✅ Firebase inicializado correctamente');