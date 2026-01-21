// ============================================
// GESTIÓN DE AVISOS OFICIALES
// ============================================

import { db } from '../config/firebase-config.js';
import { collection, addDoc, getDocs, query, where, doc, deleteDoc, updateDoc, orderBy } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { subirArchivo, eliminarArchivo } from '../utils/cloudinary-upload.js';
import { alertaExito, alertaError, mostrarLoading, cerrarLoading } from '../utils/helpers.js';

// ============================================
// CREAR AVISO
// ============================================
export async function crearAviso(datos, archivo = null) {
  if (!datos.titulo || !datos.descripcion || !datos.fecha) {
    throw new Error('Completa todos los campos obligatorios');
  }

  mostrarLoading('Creando aviso...');

  try {
    const avisoData = {
      colegioId: datos.colegio,
      titulo: datos.titulo,
      descripcion: datos.descripcion,
      fecha: datos.fecha,
      destacado: datos.destacado || false,
      urgente: datos.urgente || false,
      activo: true,
      fechaCreacion: new Date().toISOString()
    };

    // Si hay documento adjunto, subir a Cloudinary
    if (archivo) {
      // Validación ya se hace en subirArchivo
      const resultado = await subirArchivo(archivo, 'avisos');
      
      // Verificar que la subida fue exitosa
      if (!resultado || !resultado.url) {
        throw new Error('Error al subir el PDF a Cloudinary.');
      }
      
      // Guardar metadatos del documento usando la información devuelta por Cloudinary
      avisoData.documento = {
        url: resultado.url,
        publicId: resultado.publicId,
        nombreOriginal: resultado.nombreOriginal || archivo.name,
        formato: resultado.formato || resultado.format || null,
        resource_type: resultado.resource_type || null,
        tamaño: resultado.tamaño || null
      };
    }

    await addDoc(collection(db, 'avisos'), avisoData);

    cerrarLoading();
    alertaExito('Aviso publicado correctamente');
    return avisoData;
  } catch (error) {
    cerrarLoading();
    console.error('Error al crear aviso:', error);
    alertaError(error.message || 'Error al crear aviso');
    throw error;
  }
}

// ============================================
// LISTAR AVISOS (Dashboard Admin)
// ============================================
export async function listarAvisos(colegio) {
  try {
    // Query simple sin índices
    const querySnapshot = await getDocs(collection(db, 'avisos'));
    const avisos = [];

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      // Filtrar en memoria (no requiere índices)
      if (data.colegioId === colegio && data.activo === true) {
        avisos.push({
          id: doc.id,
          ...data
        });
      }
    });

    // Ordenar en memoria
    return avisos.sort((a, b) => new Date(b.fechaCreacion) - new Date(a.fechaCreacion));
  } catch (error) {
    console.error('Error al listar avisos:', error);
    throw error;
  }
}

// ============================================
// LISTAR AVISOS PÚBLICOS (para index.html)
// ============================================
export async function listarAvisosPublicos(colegio, limite = 10) {
  try {
    // Query simple sin índices
    const querySnapshot = await getDocs(collection(db, 'avisos'));
    const avisos = [];

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      // Filtrar en memoria
      if (data.colegioId === colegio && data.activo === true) {
        avisos.push({
          id: doc.id,
          ...data
        });
      }
    });

    // Ordenar en memoria por fecha
    avisos.sort((a, b) => new Date(b.fechaCreacion) - new Date(a.fechaCreacion));

    // Limitar resultados
    return avisos.slice(0, limite);
  } catch (error) {
    console.error('Error al listar avisos públicos:', error);
    throw error;
  }
}

// ============================================
// ELIMINAR AVISO
// ============================================
export async function eliminarAviso(avisoId, publicId = null) {
  try {
    mostrarLoading('Eliminando aviso...');

    // Si tiene documento adjunto, eliminar de Cloudinary
    if (publicId) {
      await eliminarArchivo(publicId);
    }

    // Eliminar de Firestore
    await deleteDoc(doc(db, 'avisos', avisoId));

    cerrarLoading();
    alertaExito('Aviso eliminado correctamente');
  } catch (error) {
    cerrarLoading();
    console.error('Error al eliminar aviso:', error);
    alertaError('Error al eliminar aviso');
    throw error;
  }
}

// ============================================
// ACTUALIZAR ESTADO DE AVISO
// ============================================
export async function actualizarEstadoAviso(avisoId, nuevoEstado) {
  try {
    await updateDoc(doc(db, 'avisos', avisoId), {
      activo: nuevoEstado
    });
    return true;
  } catch (error) {
    console.error('Error al actualizar estado del aviso:', error);
    throw error;
  }
}
