// ============================================
// GESTIÓN DE ESTADO DE TRIMESTRES Y GESTIÓN ESCOLAR
// ============================================

import { db } from '../config/firebase-config.js';
import { 
  doc,
  getDoc,
  setDoc,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

// ============================================
// OBTENER ESTADO ACTUAL DE LA GESTIÓN
// ============================================
export async function obtenerEstadoGestion() {
  try {
    const añoActual = new Date().getFullYear();
    const docRef = doc(db, 'gestion_estado', `${añoActual}`);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      return {
        año: añoActual,
        ...docSnap.data()
      };
    } else {
      // Si no existe, crear estado inicial (solo Q1 abierto por defecto)
      const estadoInicial = {
        año: añoActual,
        trimestre1: 'abierto',
        trimestre2: 'cerrado',
        trimestre3: 'cerrado',
        trimestreActivo: 1, // ✅ Por defecto Q1
        gestionCerrada: false,
        fechaCreacion: new Date().toISOString()
      };
      
      await setDoc(docRef, estadoInicial);
      return estadoInicial;
    }
  } catch (error) {
    console.error('Error al obtener estado:', error);
    throw error;
  }
}

// ============================================
// OBTENER TRIMESTRE ACTIVO (Q1, Q2 o Q3)
// ============================================
export async function obtenerTrimestreActivo() {
  try {
    const estado = await obtenerEstadoGestion();
    return estado.trimestreActivo || 1; // Por defecto Q1
  } catch (error) {
    console.error('Error al obtener trimestre activo:', error);
    return 1; // Fallback a Q1
  }
}

// ============================================
// CAMBIAR TRIMESTRE ACTIVO (Solo Director)
// ============================================
export async function cambiarTrimestreActivo(nuevoTrimestre) {
  try {
    if (![1, 2, 3].includes(nuevoTrimestre)) {
      throw new Error('Trimestre inválido. Debe ser 1, 2 o 3');
    }

    const estado = await obtenerEstadoGestion();
    
    // Verificar que el trimestre esté abierto
    if (estado[`trimestre${nuevoTrimestre}`] === 'cerrado') {
      throw new Error(`El trimestre ${nuevoTrimestre} está cerrado. Debes abrirlo primero.`);
    }

    const añoActual = new Date().getFullYear();
    const docRef = doc(db, 'gestion_estado', `${añoActual}`);
    
    await setDoc(docRef, {
      trimestreActivo: nuevoTrimestre,
      fechaCambioTrimestre: new Date().toISOString()
    }, { merge: true });

    console.log(`✅ Trimestre activo cambiado a Q${nuevoTrimestre}`);
    return { success: true, trimestreActivo: nuevoTrimestre };
  } catch (error) {
    console.error('Error al cambiar trimestre activo:', error);
    throw error;
  }
}

// ============================================
// CERRAR TRIMESTRE
// ============================================
export async function cerrarTrimestre(trimestre) {
  try {
    const añoActual = new Date().getFullYear();
    const docRef = doc(db, 'gestion_estado', `${añoActual}`);
    
    const campo = `trimestre${trimestre}`;
    const campoCierre = `fechaCierre${trimestre}`;
    
    await setDoc(docRef, {
      [campo]: 'cerrado',
      [campoCierre]: serverTimestamp()
    }, { merge: true });

    console.log(`✅ Trimestre ${trimestre} cerrado`);
    return { success: true };
  } catch (error) {
    console.error('Error al cerrar trimestre:', error);
    throw error;
  }
}

// ============================================
// ABRIR TRIMESTRE (REABRIR)
// ============================================
export async function abrirTrimestre(trimestre) {
  try {
    const añoActual = new Date().getFullYear();
    const docRef = doc(db, 'gestion_estado', `${añoActual}`);
    
    const campo = `trimestre${trimestre}`;
    const campoReapertura = `fechaReapertura${trimestre}`;
    
    await setDoc(docRef, {
      [campo]: 'abierto',
      [campoReapertura]: serverTimestamp()
    }, { merge: true });

    console.log(`✅ Trimestre ${trimestre} reabierto`);
    return { success: true };
  } catch (error) {
    console.error('Error al abrir trimestre:', error);
    throw error;
  }
}

// ============================================
// CERRAR GESTIÓN ESCOLAR
// ============================================
export async function cerrarGestionEscolar() {
  try {
    const añoActual = new Date().getFullYear();
    const docRef = doc(db, 'gestion_estado', `${añoActual}`);
    
    // Verificar que los 3 trimestres estén cerrados
    const estado = await obtenerEstadoGestion();
    
    if (estado.trimestre1 !== 'cerrado' || 
        estado.trimestre2 !== 'cerrado' || 
        estado.trimestre3 !== 'cerrado') {
      throw new Error('Debes cerrar los 3 trimestres antes de cerrar la gestión escolar');
    }
    
    await setDoc(docRef, {
      gestionCerrada: true,
      fechaCierreGestion: serverTimestamp()
    }, { merge: true });

    console.log(`✅ Gestión escolar ${añoActual} cerrada`);
    return { success: true };
  } catch (error) {
    console.error('Error al cerrar gestión:', error);
    throw error;
  }
}

// ============================================
// ABRIR GESTIÓN ESCOLAR (REABRIR)
// ============================================
export async function abrirGestionEscolar() {
  try {
    const añoActual = new Date().getFullYear();
    const docRef = doc(db, 'gestion_estado', `${añoActual}`);
    
    await setDoc(docRef, {
      gestionCerrada: false,
      fechaReaperturaGestion: serverTimestamp()
    }, { merge: true });

    console.log(`✅ Gestión escolar ${añoActual} reabierta`);
    return { success: true };
  } catch (error) {
    console.error('Error al abrir gestión:', error);
    throw error;
  }
}

// ============================================
// VERIFICAR SI SE PUEDE EDITAR UN TRIMESTRE
// ============================================
export async function puedeEditarTrimestre(trimestre) {
  try {
    const estado = await obtenerEstadoGestion();
    
    // Si la gestión está cerrada, no se puede editar nada
    if (estado.gestionCerrada) {
      return {
        puede: false,
        motivo: 'La gestión escolar está cerrada'
      };
    }
    
    // Verificar si el trimestre específico está cerrado
    const estadoTrimestre = estado[`trimestre${trimestre}`];
    
    if (estadoTrimestre === 'cerrado') {
      return {
        puede: false,
        motivo: `El trimestre ${trimestre} está cerrado`
      };
    }
    
    return {
      puede: true,
      motivo: null
    };
  } catch (error) {
    console.error('Error al verificar permisos:', error);
    return {
      puede: false,
      motivo: 'Error al verificar estado'
    };
  }
}

// ============================================
// OBTENER TEXTO DE ESTADO PARA UI
// ============================================
export function obtenerTextoEstado(estado) {
  return estado === 'cerrado' ? '✅ Cerrado' : '🔓 Abierto';
}

// ============================================
// OBTENER COLOR DE ESTADO
// ============================================
export function obtenerColorEstado(estado) {
  return estado === 'cerrado' ? 'green' : 'blue';
}