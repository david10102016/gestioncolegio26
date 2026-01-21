// ============================================
// UTILIDADES DE SEGURIDAD
// ============================================

/**
 * Genera un hash SHA-256 de una contraseña
 * @param {string} password - La contraseña a hashear
 * @returns {Promise<string>} El hash generado
 */
export async function hashPassword(password) {
  try {
    // Convertir la contraseña a bytes
    const msgBuffer = new TextEncoder().encode(password);
    
    // Generar el hash
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
    
    // Convertir el hash a string hexadecimal
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    
    return hashHex;
  } catch (error) {
    console.error('Error al generar hash:', error);
    throw error;
  }
}

/**
 * Verifica si una contraseña coincide con un hash
 * @param {string} password - La contraseña a verificar
 * @param {string} hash - El hash contra el que verificar
 * @returns {Promise<boolean>} true si coinciden, false si no
 */
export async function verificarPassword(password, hash) {
  try {
    const hashCalculado = await hashPassword(password);
    return hashCalculado === hash;
  } catch (error) {
    console.error('Error al verificar contraseña:', error);
    throw error;
  }
}

/**
 * Genera un log de seguridad
 * @param {string} tipo - El tipo de evento
 * @param {string} usuario - El usuario que realizó la acción
 * @param {string} descripcion - Descripción del evento
 */
export async function registrarLogSeguridad(tipo, usuario, descripcion) {
  try {
    const { addDoc, collection } = await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js');
    const { db } = await import('../config/firebase-config.js');
    
    await addDoc(collection(db, 'logs_seguridad'), {
      tipo,
      usuario,
      descripcion,
      fecha: new Date().toISOString(),
      ip: 'No disponible', // Por privacidad
      userAgent: navigator.userAgent
    });
  } catch (error) {
    console.error('Error al registrar log:', error);
    // No lanzamos el error para no interrumpir el flujo principal
  }
}