// ============================================
// GESTIÓN DE HORARIOS ESCOLARES
// ============================================

import { db } from '../config/firebase-config.js';
import { collection, addDoc, getDocs, query, where, doc, deleteDoc, orderBy } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { subirArchivo, eliminarArchivo } from '../utils/cloudinary-upload.js';
import { alertaExito, alertaError, mostrarLoading, cerrarLoading, confirmarAccion } from '../utils/helpers.js';

// ============================================
// SUBIR HORARIO
// ============================================
export async function subirHorario(archivo, colegio, nivel, curso, paralelo, gestion = 2026) {
  if (!archivo) {
    throw new Error('No se seleccionó ningún archivo');
  }

  // Validar tamaño (máx 5MB)
  if (archivo.size > 5 * 1024 * 1024) {
    throw new Error('El archivo no debe superar 5MB');
  }

  // Validar tipo
  const tiposPermitidos = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
  if (!tiposPermitidos.includes(archivo.type)) {
    throw new Error('Solo se permiten archivos PDF, JPG o PNG');
  }

  mostrarLoading('Subiendo horario...');

  try {
    // Subir a Cloudinary
    const resultado = await subirArchivo(archivo, 'horarios');
    
    // Verificar que la subida fue exitosa
    if (!resultado || !resultado.url) {
      throw new Error('Error al subir el archivo a Cloudinary. Verifica tu configuración.');
    }

    // Guardar en Firestore
    const horarioData = {
      colegioId: colegio,
      nivel: nivel,
      curso: curso,
      paralelo: paralelo,
      gestion: gestion,
      archivo: {
        url: resultado.url,
        publicId: resultado.publicId,
        tipo: archivo.type.includes('pdf') ? 'pdf' : 'imagen',
        nombreOriginal: archivo.name
      },
      fechaSubida: new Date().toISOString(),
      activo: true
    };

    await addDoc(collection(db, 'horarios'), horarioData);

    cerrarLoading();
    return horarioData;
  } catch (error) {
    cerrarLoading();
    console.error('Error al subir horario:', error);
    throw error;
  }
}

// ============================================
// LISTAR HORARIOS
// ============================================
export async function listarHorarios(colegio, nivel, curso, paralelo, gestion = 2026) {
  try {
    // Query simple sin índices compuestos
    const querySnapshot = await getDocs(collection(db, 'horarios'));
    const horarios = [];

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      // Filtrar TODO en memoria (no requiere índices)
      if (data.colegioId === colegio &&
          data.nivel === nivel && 
          data.curso === curso && 
          data.paralelo === paralelo && 
          data.gestion === gestion &&
          data.activo === true) {
        horarios.push({
          id: doc.id,
          ...data
        });
      }
    });

    // Ordenar por fecha en memoria
    return horarios.sort((a, b) => new Date(b.fechaSubida) - new Date(a.fechaSubida));
  } catch (error) {
    console.error('Error al listar horarios:', error);
    throw error;
  }
}

// ============================================
// LISTAR HORARIOS PÚBLICOS (para index.html)
// ============================================
export async function listarHorariosPublicos(colegio, gestion = 2026) {
  try {
    // Query simple sin índices
    const querySnapshot = await getDocs(collection(db, 'horarios'));
    const horarios = [];

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      // Filtrar en memoria
      if (data.colegioId === colegio && 
          data.gestion === gestion && 
          data.activo === true) {
        horarios.push({
          id: doc.id,
          ...data
        });
      }
    });

    // Agrupar por nivel y curso
    const agrupados = {
      primaria: [],
      secundaria: []
    };

    horarios.forEach(h => {
      if (h.nivel === 'primaria') {
        agrupados.primaria.push(h);
      } else {
        agrupados.secundaria.push(h);
      }
    });

    return agrupados;
  } catch (error) {
    console.error('Error al listar horarios públicos:', error);
    throw error;
  }
}

// ============================================
// ELIMINAR HORARIO
// ============================================
export async function eliminarHorario(horarioId, publicId) {
  try {
    mostrarLoading('Eliminando horario...');

    // Eliminar de Cloudinary
    if (publicId) {
      await eliminarArchivo(publicId);
    }

    // Eliminar de Firestore
    await deleteDoc(doc(db, 'horarios', horarioId));

    cerrarLoading();
    alertaExito('Horario eliminado correctamente');
  } catch (error) {
    cerrarLoading();
    console.error('Error al eliminar horario:', error);
    alertaError('Error al eliminar horario');
    throw error;
  }
}
