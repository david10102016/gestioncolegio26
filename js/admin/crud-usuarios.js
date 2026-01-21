// ============================================
// CRUD DE USUARIOS ADMINISTRATIVOS
// Sistema de Roles: Director, Secretaria, Profesor
// ============================================

import { db, GESTION_ACTUAL } from '../config/firebase-config.js';
import { 
  collection, 
  addDoc, 
  getDocs, 
  doc,
  getDoc,
  updateDoc, 
  query,
  where,
  orderBy
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { hashPassword } from '../utils/seguridad.js';

// Roles disponibles
export const ROLES = {
  DIRECTOR: 'director',
  SECRETARIA: 'secretaria',
  PROFESOR: 'profesor'
};

// Permisos por rol
export const PERMISOS = {
  director: {
    nombre: 'Director',
    descripcion: 'Acceso completo al sistema',
    permisos: [
      'gestionar_estudiantes',
      'gestionar_profesores',
      'gestionar_calificaciones',
      'gestionar_materias',
      'gestionar_actividades',
      'ver_reportes',
      'cambiar_trimestre',
      'gestionar_usuarios'
    ]
  },
  secretaria: {
    nombre: 'Secretaria',
    descripcion: 'Gestión administrativa de estudiantes',
    permisos: [
      'gestionar_estudiantes',
      'ver_reportes',
      'gestionar_asistencia'
    ]
  },
  profesor: {
    nombre: 'Profesor',
    descripcion: 'Gestión de calificaciones de sus materias',
    permisos: [
      'gestionar_calificaciones_propias',
      'gestionar_actividades_propias',
      'ver_estudiantes',
      'gestionar_asistencia_propias'
    ]
  }
};

// ============================================
// CREAR USUARIO
// ============================================
export async function crearUsuario(datos) {
  try {
    // Validar campos obligatorios
    if (!datos.nombre || !datos.usuario || !datos.password || !datos.rol) {
      throw new Error('Todos los campos obligatorios son requeridos');
    }

    // Validar rol
    if (!Object.values(ROLES).includes(datos.rol)) {
      throw new Error('Rol inválido');
    }

    // Verificar que el usuario no exista
    const q = query(
      collection(db, 'usuarios_admin'),
      where('usuario', '==', datos.usuario)
    );
    const snapshot = await getDocs(q);
    
    if (!snapshot.empty) {
      throw new Error('El usuario ya existe');
    }

    // Hashear contraseña
    const passwordHash = await hashPassword(datos.password);

    const nuevoUsuario = {
      nombre: datos.nombre,
      usuario: datos.usuario,
      password: passwordHash,
      rol: datos.rol,
      email: datos.email || null,
      telefono: datos.telefono || null,
      colegio: datos.colegio,
      // Si es profesor, asignar materias
      materiasAsignadas: datos.rol === ROLES.PROFESOR ? (datos.materiasAsignadas || []) : null,
      activo: true,
      gestion: GESTION_ACTUAL,
      fechaCreacion: new Date().toISOString()
    };

    const docRef = await addDoc(collection(db, 'usuarios_admin'), nuevoUsuario);

    console.log('✅ Usuario creado:', { id: docRef.id, rol: datos.rol });
    return { success: true, id: docRef.id };

  } catch (error) {
    console.error('Error al crear usuario:', error);
    throw error;
  }
}

// ============================================
// LISTAR USUARIOS
// ============================================
export async function listarUsuarios(filtros = {}) {
  try {
    // Intentar la consulta compuesta primero (más eficiente)
    try {
      let q = collection(db, 'usuarios_admin');
      const conditions = [];

      if (filtros.colegio) conditions.push(where('colegio', '==', filtros.colegio));
      if (filtros.rol) conditions.push(where('rol', '==', filtros.rol));
      if (filtros.activo !== undefined) {
        conditions.push(where('activo', '==', filtros.activo));
      } else {
        conditions.push(where('activo', '==', true));
      }

      if (conditions.length > 0) {
        q = query(q, ...conditions, orderBy('nombre', 'asc'));
      } else {
        q = query(q, orderBy('nombre', 'asc'));
      }

      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (queryError) {
      // Si falla por índice compuesto en Firestore, hacer fallback: obtener todo y filtrar en memoria
      console.warn('Consulta compuesta falló, aplicando fallback client-side:', queryError.message || queryError);

      const snapshotAll = await getDocs(collection(db, 'usuarios_admin'));
      let usuarios = snapshotAll.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      // Aplicar filtros en memoria
      if (filtros.colegio) {
        usuarios = usuarios.filter(u => u.colegio === filtros.colegio);
      }
      if (filtros.rol) {
        usuarios = usuarios.filter(u => u.rol === filtros.rol);
      }
      if (filtros.activo !== undefined) {
        usuarios = usuarios.filter(u => u.activo === filtros.activo);
      } else {
        usuarios = usuarios.filter(u => u.activo === true);
      }

      // Ordenar por nombre
      usuarios.sort((a, b) => (a.nombre || '').localeCompare(b.nombre || ''));
      return usuarios;
    }

  } catch (error) {
    console.error('Error al listar usuarios:', error);
    throw error;
  }
}

// ============================================
// OBTENER USUARIO POR ID
// ============================================
export async function obtenerUsuario(id) {
  try {
    const docRef = doc(db, 'usuarios_admin', id);
    const docSnap = await getDoc(docRef);

    if (!docSnap.exists()) {
      throw new Error('Usuario no encontrado');
    }

    return { id: docSnap.id, ...docSnap.data() };

  } catch (error) {
    console.error('Error al obtener usuario:', error);
    throw error;
  }
}

// ============================================
// ACTUALIZAR USUARIO
// ============================================
export async function actualizarUsuario(id, datos) {
  try {
    const docRef = doc(db, 'usuarios_admin', id);

    const actualizacion = {
      nombre: datos.nombre,
      email: datos.email || null,
      telefono: datos.telefono || null,
      fechaModificacion: new Date().toISOString()
    };

    // Si es profesor, actualizar materias asignadas
    if (datos.rol === ROLES.PROFESOR && datos.materiasAsignadas) {
      actualizacion.materiasAsignadas = datos.materiasAsignadas;
    }

    await updateDoc(docRef, actualizacion);

    console.log('✅ Usuario actualizado:', id);
    return { success: true };

  } catch (error) {
    console.error('Error al actualizar usuario:', error);
    throw error;
  }
}

// ============================================
// DESACTIVAR USUARIO (soft delete)
// ============================================
export async function desactivarUsuario(id) {
  try {
    const docRef = doc(db, 'usuarios_admin', id);

    await updateDoc(docRef, {
      activo: false,
      fechaDesactivacion: new Date().toISOString()
    });

    console.log('✅ Usuario desactivado:', id);
    return { success: true };

  } catch (error) {
    console.error('Error al desactivar usuario:', error);
    throw error;
  }
}

// ============================================
// REACTIVAR USUARIO
// ============================================
export async function reactivarUsuario(id) {
  try {
    const docRef = doc(db, 'usuarios_admin', id);

    await updateDoc(docRef, {
      activo: true,
      fechaReactivacion: new Date().toISOString()
    });

    console.log('✅ Usuario reactivado:', id);
    return { success: true };

  } catch (error) {
    console.error('Error al reactivar usuario:', error);
    throw error;
  }
}

// ============================================
// CAMBIAR CONTRASEÑA
// ============================================
export async function cambiarPassword(id, nuevaPassword) {
  try {
    const passwordHash = await hashPassword(nuevaPassword);
    const docRef = doc(db, 'usuarios_admin', id);

    await updateDoc(docRef, {
      password: passwordHash,
      fechaCambioPassword: new Date().toISOString()
    });

    console.log('✅ Contraseña actualizada:', id);
    return { success: true };

  } catch (error) {
    console.error('Error al cambiar contraseña:', error);
    throw error;
  }
}

// ============================================
// ASIGNAR MATERIAS A PROFESOR
// ============================================
export async function asignarMaterias(profesorId, materiasIds) {
  try {
    // Verificar que el usuario es profesor
    const usuario = await obtenerUsuario(profesorId);
    if (usuario.rol !== ROLES.PROFESOR) {
      throw new Error('Solo se pueden asignar materias a profesores');
    }

    const docRef = doc(db, 'usuarios_admin', profesorId);

    await updateDoc(docRef, {
      materiasAsignadas: materiasIds,
      fechaAsignacionMaterias: new Date().toISOString()
    });

    console.log('✅ Materias asignadas al profesor:', profesorId);
    return { success: true };

  } catch (error) {
    console.error('Error al asignar materias:', error);
    throw error;
  }
}

// ============================================
// VERIFICAR PERMISO
// ============================================
export function tienePermiso(rol, permiso) {
  if (!PERMISOS[rol]) return false;
  return PERMISOS[rol].permisos.includes(permiso);
}

// ============================================
// OBTENER MATERIAS DEL PROFESOR
// ============================================
export async function obtenerMateriasProfesor(profesorId) {
  try {
    const usuario = await obtenerUsuario(profesorId);
    
    if (usuario.rol !== ROLES.PROFESOR) {
      throw new Error('El usuario no es profesor');
    }

    return usuario.materiasAsignadas || [];

  } catch (error) {
    console.error('Error al obtener materias del profesor:', error);
    throw error;
  }
}
