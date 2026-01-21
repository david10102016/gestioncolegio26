// ============================================
// SISTEMA DE AUTENTICACIÓN
// ============================================

import { auth, db } from '../config/firebase-config.js';
import { signInWithEmailAndPassword, signOut } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import { collection, query, where, getDocs, doc, updateDoc, getDoc } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { hashPassword, verificarPassword, registrarLogSeguridad } from '../utils/seguridad.js';

// ============================================
// LOGIN
// ============================================
export async function login(usuario, password) {
  try {
    // Verificar si es EMAIL (admin con Firebase Authentication)
    if (usuario.includes('@')) {
      try {
        // Login directo con Firebase Authentication
        const userCredential = await signInWithEmailAndPassword(auth, usuario, password);
        
        // Guardar sesión de admin
        localStorage.setItem('rol', 'admin');
        localStorage.setItem('nombreUsuario', 'Administrador');
        localStorage.setItem('adminId', userCredential.user.uid);
        localStorage.setItem('usuarioId', userCredential.user.uid);
        localStorage.setItem('usuarioActual', JSON.stringify({
          usuario: usuario.split('@')[0],
          nombre: 'Administrador',
          rol: 'admin'
        }));
        
        await registrarLogSeguridad('login_exitoso', usuario, 'Login admin exitoso');
        
        // Redireccionar
        window.location.href = 'dashboard-admin.html';
        return { success: true, rol: 'admin' };
      } catch (error) {
        await registrarLogSeguridad('login_fallido', usuario, 'Credenciales incorrectas');
        throw new Error('Email o contraseña incorrectos');
      }
    }
    
    // Verificar si es ADMIN (usuario 'admin' con Firestore)
    if (usuario === 'admin') {
      // Buscar admin en la colección usuarios_admin
      const adminQuery = query(
        collection(db, 'usuarios_admin'),
        where('usuario', '==', usuario)
      );
      
      const adminSnapshot = await getDocs(adminQuery);
      if (adminSnapshot.empty) {
        throw new Error('Usuario no encontrado');
      }

      const adminDoc = adminSnapshot.docs[0];
      const admin = { id: adminDoc.id, ...adminDoc.data() };

      // Verificar que esté activo
      if (!admin.activo) {
        throw new Error('Usuario desactivado. Contacta al administrador.');
      }

      // Verificar contraseña hasheada
      const passwordValida = await verificarPassword(password, admin.password);
      if (!passwordValida) {
        await registrarLogSeguridad('login_fallido', usuario, 'Intento de login como admin fallido');
        throw new Error('Contraseña incorrecta');
      }

      // Guardar sesión con ROL ESPECÍFICO (director, secretaria, profesor)
      const rolUsuario = admin.rol || 'admin'; // Fallback para admin legacy
      localStorage.setItem('rol', rolUsuario);
      localStorage.setItem('nombreUsuario', admin.nombre);
      localStorage.setItem('adminId', admin.id);
      localStorage.setItem('usuarioId', admin.id); // ✅ ID genérico para cualquier admin
      
      // Si es profesor, guardar materias asignadas
      if (rolUsuario === 'profesor' && admin.materiasAsignadas) {
        localStorage.setItem('materiasAsignadas', JSON.stringify(admin.materiasAsignadas));
      }
      
      await registrarLogSeguridad('login_exitoso', usuario, `Login ${rolUsuario} exitoso`);
      
      // Redireccionar
      window.location.href = 'dashboard-admin.html';
      return { success: true, rol: rolUsuario };
    }

    // Buscar estudiante por CI
    const q = query(
      collection(db, 'estudiantes'),
      where('ci', '==', usuario),
      where('activo', '==', true)
    );

    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
      await registrarLogSeguridad('login_fallido', usuario, 'Usuario no encontrado');
      throw new Error('Usuario no encontrado');
    }

    const estudianteDoc = querySnapshot.docs[0];
    const estudiante = { id: estudianteDoc.id, ...estudianteDoc.data() };

    // Verificar contraseña hasheada
    const passwordValida = await verificarPassword(password, estudiante.password);
    if (!passwordValida) {
      await registrarLogSeguridad('login_fallido', usuario, 'Contraseña incorrecta');
      throw new Error('Contraseña incorrecta');
    }

    // Guardar sesión
    localStorage.setItem('rol', 'estudiante');
    localStorage.setItem('estudianteId', estudiante.id);
    localStorage.setItem('nombreUsuario', `${estudiante.nombres} ${estudiante.apellidos}`);

    // Redireccionar
    window.location.href = 'dashboard-estudiante.html';
    return { success: true, rol: 'estudiante' };

  } catch (error) {
    console.error('Error en login:', error);
    throw error;
  }
}

// ============================================
// LOGOUT
// ============================================
export function logout() {
  localStorage.clear();
  window.location.href = 'index.html';
}

// ============================================
// VERIFICAR SESIÓN
// ============================================
export function verificarSesion() {
  const rol = localStorage.getItem('rol');
  
  if (!rol) {
    window.location.href = 'index.html';
    return null;
  }

  // ✅ Soporte para múltiples roles admin
  const esAdmin = ['admin', 'director', 'secretaria', 'profesor'].includes(rol);

  return {
    rol: rol,
    esAdmin: esAdmin,
    estudianteId: localStorage.getItem('estudianteId'),
    usuarioId: localStorage.getItem('usuarioId') || localStorage.getItem('adminId'),
    nombreUsuario: localStorage.getItem('nombreUsuario'),
    materiasAsignadas: rol === 'profesor' ? JSON.parse(localStorage.getItem('materiasAsignadas') || '[]') : null
  };
}

// ============================================
// CAMBIAR CONTRASEÑA
// ============================================
export async function cambiarPassword(estudianteId, passwordActual, passwordNueva) {
  try {
    const docRef = doc(db, 'estudiantes', estudianteId);
    const docSnap = await getDoc(docRef);

    if (!docSnap.exists()) {
      throw new Error('Estudiante no encontrado');
    }

    const estudiante = docSnap.data();

    // Verificar contraseña actual hasheada
    const passwordValida = await verificarPassword(passwordActual, estudiante.password);
    if (!passwordValida) {
      await registrarLogSeguridad('cambio_password_fallido', estudianteId, 'Contraseña actual incorrecta');
      throw new Error('Contraseña actual incorrecta');
    }

    // Generar hash de la nueva contraseña
    const passwordHash = await hashPassword(passwordNueva);

    await updateDoc(docRef, {
      password: passwordHash,
      fechaModificacion: new Date().toISOString()
    });

    await registrarLogSeguridad('cambio_password_exitoso', estudianteId, 'Contraseña cambiada exitosamente');

    return { success: true };

  } catch (error) {
    console.error('Error al cambiar contraseña:', error);
    throw error;
  }
}