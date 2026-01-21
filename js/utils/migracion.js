// ============================================
// MIGRACIÓN DE CONTRASEÑAS
// ============================================

import { db } from '../config/firebase-config.js';
import { collection, getDocs, doc, updateDoc } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { hashPassword } from './seguridad.js';

/**
 * Migra las contraseñas en texto plano a hash SHA-256
 */
export async function migrarContraseñas() {
  try {
    console.log('🔄 Iniciando migración de contraseñas...');
    
    // Obtener todos los estudiantes
    const querySnapshot = await getDocs(collection(db, 'estudiantes'));
    const total = querySnapshot.size;
    let procesados = 0;
    
    for (const docEstudiante of querySnapshot.docs) {
      const estudiante = docEstudiante.data();
      
      // Si la contraseña parece ser un hash (64 caracteres hexadecimales), la saltamos
      if (estudiante.password && estudiante.password.length === 64 && /^[a-f0-9]+$/.test(estudiante.password)) {
        console.log(`✓ Estudiante ${docEstudiante.id} ya tiene contraseña hasheada`);
        procesados++;
        continue;
      }
      
      // Hashear la contraseña
      const passwordHash = await hashPassword(estudiante.password);
      
      // Actualizar en la base de datos
      await updateDoc(doc(db, 'estudiantes', docEstudiante.id), {
        password: passwordHash
      });
      
      console.log(`✓ Actualizada contraseña para estudiante ${docEstudiante.id}`);
      procesados++;
    }
    
    console.log(`✅ Migración completada: ${procesados}/${total} estudiantes procesados`);
    return { success: true, total, procesados };
    
  } catch (error) {
    console.error('❌ Error en la migración:', error);
    throw error;
  }
}