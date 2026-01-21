// ============================================
// CRUD DE ESTUDIANTES
// ============================================

import { db, GESTION_ACTUAL } from '../config/firebase-config.js';
import { 
  collection, 
  addDoc, 
  getDocs, 
  doc, 
  getDoc,
  updateDoc, 
  deleteDoc,
  query,
  where,
  orderBy
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { hashPassword, registrarLogSeguridad } from '../utils/seguridad.js';

// ============================================
// CREAR ESTUDIANTE
// ============================================
export async function crearEstudiante(datos) {
  try {
    // Validar campos obligatorios
    if (!datos.nombres || !datos.apellidos) {
      throw new Error('Nombres y apellidos son obligatorios');
    }

    // Generar contraseña si no viene
    let passwordOriginal;
    if (!datos.password) {
      // Formato: PrimerLetraApellido + PrimerLetraNombre + año
      const inicialApellido = datos.apellidos.charAt(0).toUpperCase();
      const inicialNombre = datos.nombres.charAt(0).toUpperCase();
      passwordOriginal = `${inicialApellido}${inicialNombre}${new Date().getFullYear()}`;
    } else {
      passwordOriginal = datos.password;
    }

    // Generar hash de la contraseña
    const passwordHash = await hashPassword(passwordOriginal);

    const nuevoEstudiante = {
      nombres: datos.nombres.toUpperCase(),
      apellidos: datos.apellidos.toUpperCase(),
      ci: datos.ci || '',
      rude: datos.rude || '',
      telefono: datos.telefono || '',
      colegio: datos.colegio,
      // ✅ NUEVOS CAMPOS: nivel, curso, paralelo
      nivel: datos.nivel || 'secundaria', // Por defecto secundaria
      curso: datos.curso || '6to_secundaria', // ID del curso
      paralelo: datos.paralelo || 'A',
      // ✅ NUEVO: Especialidad técnica (solo para 4to, 5to, 6to secundaria)
      especialidad: datos.especialidad || null,
      // Mantener compatibilidad temporal con campo antiguo (se eliminará después)
      materia: datos.materia || 'Sistemas Informáticos',
      password: passwordHash,
      gestion: GESTION_ACTUAL,
      activo: true,
      fechaCreacion: new Date().toISOString(),
      avatarUrl: null
    };

    const docRef = await addDoc(collection(db, 'estudiantes'), nuevoEstudiante);

    return { 
      success: true, 
      id: docRef.id,
      password: datos.password
    };

  } catch (error) {
    console.error('Error al crear estudiante:', error);
    throw error;
  }
}

// ============================================
// LISTAR ESTUDIANTES
// ============================================
export async function listarEstudiantes(filtros = {}) {
  try {
    // Query simple sin índices compuestos
    const q = query(
      collection(db, 'estudiantes'),
      where('gestion', '==', GESTION_ACTUAL)
    );

    const querySnapshot = await getDocs(q);
    let estudiantes = [];

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      // Filtrado en cliente (no requiere índices)
      if (data.activo !== false) {
        estudiantes.push({
          id: doc.id,
          ...data
        });
      }
    });

    // Aplicar filtros en cliente
    if (filtros.colegio) {
      estudiantes = estudiantes.filter(e => e.colegio === filtros.colegio);
    }
    if (filtros.nivel) {
      estudiantes = estudiantes.filter(e => e.nivel === filtros.nivel);
    }
    if (filtros.curso) {
      estudiantes = estudiantes.filter(e => e.curso === filtros.curso);
    }
    if (filtros.paralelo) {
      estudiantes = estudiantes.filter(e => e.paralelo === filtros.paralelo);
    }
    if (filtros.especialidad) {
      estudiantes = estudiantes.filter(e => e.especialidad === filtros.especialidad);
    }

    return estudiantes;

  } catch (error) {
    console.error('Error al listar estudiantes:', error);
    throw error;
  }
}

// ============================================
// OBTENER ESTUDIANTE POR ID
// ============================================
export async function obtenerEstudiante(id) {
  try {
    const docRef = doc(db, 'estudiantes', id);
    const docSnap = await getDoc(docRef);

    if (!docSnap.exists()) {
      throw new Error('Estudiante no encontrado');
    }

    return {
      id: docSnap.id,
      ...docSnap.data()
    };

  } catch (error) {
    console.error('Error al obtener estudiante:', error);
    throw error;
  }
}

// ============================================
// ACTUALIZAR ESTUDIANTE
// ============================================
export async function actualizarEstudiante(id, datos) {
  try {
    const docRef = doc(db, 'estudiantes', id);

    const datosActualizados = {
      ...datos,
      fechaModificacion: new Date().toISOString()
    };

    // Convertir a mayúsculas si viene nombres/apellidos
    if (datos.nombres) datosActualizados.nombres = datos.nombres.toUpperCase();
    if (datos.apellidos) datosActualizados.apellidos = datos.apellidos.toUpperCase();

    await updateDoc(docRef, datosActualizados);

    return { success: true };

  } catch (error) {
    console.error('Error al actualizar estudiante:', error);
    throw error;
  }
}

// ============================================
// ELIMINAR ESTUDIANTE (lógico)
// ============================================
export async function eliminarEstudiante(id) {
  try {
    const docRef = doc(db, 'estudiantes', id);

    await updateDoc(docRef, {
      activo: false,
      fechaEliminacion: new Date().toISOString()
    });

    return { success: true };

  } catch (error) {
    console.error('Error al eliminar estudiante:', error);
    throw error;
  }
}

// ============================================
// BUSCAR ESTUDIANTES
// ============================================
export async function buscarEstudiantes(termino, filtros = {}) {
  try {
    const estudiantes = await listarEstudiantes(filtros);
    
    const terminoLower = termino.toLowerCase();

    return estudiantes.filter(est => {
      const nombreCompleto = `${est.nombres} ${est.apellidos}`.toLowerCase();
      const ci = est.ci || '';
      
      return nombreCompleto.includes(terminoLower) || ci.includes(termino);
    });

  } catch (error) {
    console.error('Error al buscar estudiantes:', error);
    throw error;
  }
}

// ============================================
// VERIFICAR ESTUDIANTES INCOMPLETOS
// ============================================
export async function obtenerEstudiantesIncompletos() {
  try {
    const estudiantes = await listarEstudiantes();

    return estudiantes.filter(est => 
      !est.ci || !est.rude || !est.telefono
    );

  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
}

// ============================================
// RESETEAR CONTRASEÑA
// ============================================
export async function resetearPassword(id) {
  try {
    const estudiante = await obtenerEstudiante(id);

    // Generar nueva contraseña
    const inicialApellido = estudiante.apellidos.charAt(0);
    const inicialNombre = estudiante.nombres.charAt(0);
    const nuevaPassword = `${inicialApellido}${inicialNombre}${new Date().getFullYear()}`;

    // Generar hash de la nueva contraseña
    const passwordHash = await hashPassword(nuevaPassword);

    // Actualizar con el hash
    await actualizarEstudiante(id, { password: passwordHash });

    await registrarLogSeguridad('reset_password', id, 'Contraseña reseteada por administrador');

    return { success: true, password: nuevaPassword };

  } catch (error) {
    console.error('Error al resetear contraseña:', error);
    throw error;
  }
}