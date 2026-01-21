// ============================================
// CRUD DE ACTIVIDADES/TAREAS
// ============================================

import { db, GESTION_ACTUAL } from '../config/firebase-config.js';
import { 
  collection, 
  addDoc, 
  getDocs, 
  doc,
  updateDoc, 
  deleteDoc,
  query,
  where,
  orderBy
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

// Límites por dimensión (2026: SER absorbe DECIDIR)
const LIMITES = {
  ser: 10,
  saber: 45,
  hacer: 40,
  autoevaluacion: 5
};

// Máximo de actividades por dimensión
const MAX_ACTIVIDADES = 10;

// ============================================
// NORMALIZAR FECHA (✅ NUEVA FUNCIÓN)
// ============================================
function normalizarFecha(fecha) {
  if (!fecha) return fecha;
  
  // Si ya está en formato YYYY-MM-DD, retornar igual
  if (fecha.match(/^\d{4}-\d{2}-\d{2}$/)) {
    return fecha;
  }
  
  // Convertir de DD/MM/YYYY a YYYY-MM-DD
  if (fecha.match(/^\d{2}\/\d{2}\/\d{4}$/)) {
    const [dia, mes, año] = fecha.split('/');
    return `${año}-${mes}-${dia}`;
  }
  
  return fecha;
}

// ============================================
// CREAR ACTIVIDAD (✅ CORREGIDO)
// ============================================
export async function crearActividad(datos) {
  try {
    // Validar campos
    if (!datos.titulo || !datos.tipo || !datos.colegio || !datos.fecha) {
      throw new Error('Todos los campos son obligatorios');
    }

    // ✅ Validar máximo 10 actividades (solo SABER y HACER)
    if (datos.tipo === 'saber' || datos.tipo === 'hacer') {
      const actividadesExistentes = await listarActividades(datos.colegio, datos.trimestre);
      const cantidadTipo = actividadesExistentes.filter(act => act.tipo === datos.tipo).length;

      if (cantidadTipo >= MAX_ACTIVIDADES) {
        throw new Error(`Ya tienes ${MAX_ACTIVIDADES} actividades de ${datos.tipo.toUpperCase()}. Máximo permitido.`);
      }
    }

    // ❌ Bloquear creación de actividades SER/AUTOEVALUACIÓN (calificación directa)
    // 2026: DECIDIR ya no existe
    if (datos.tipo === 'ser' || datos.tipo === 'autoevaluacion') {
      throw new Error(`No se pueden crear actividades de tipo ${datos.tipo.toUpperCase()}. Se califican directamente.`);
    }

    // ✅ NORMALIZAR FECHA ANTES DE GUARDAR
    const fechaNormalizada = normalizarFecha(datos.fecha);

    const nuevaActividad = {
      titulo: datos.titulo,
      tipo: datos.tipo,
      puntajeMaximo: datos.puntajeMaximo || LIMITES[datos.tipo],
      descripcion: datos.descripcion || '',
      fecha: fechaNormalizada,
      colegio: datos.colegio,
      trimestre: datos.trimestre || 3,
      // ✅ NUEVOS CAMPOS: nivel, curso, paralelo, materiaId
      nivel: datos.nivel || 'secundaria',
      curso: datos.curso || '6to_secundaria',
      paralelo: datos.paralelo || 'A',
      materiaId: datos.materiaId || null, // 🔥 ID de la materia desde Firestore collection "materias"
      gestion: GESTION_ACTUAL,
      activa: true,
      esAuto: false,
      archivoConsigna: datos.archivoConsigna || null, // Cloudinary file info
      fechaCreacion: new Date().toISOString()
    };

    const docRef = await addDoc(collection(db, 'actividades'), nuevaActividad);

    console.log('✅ Actividad creada:', { id: docRef.id, tipo: datos.tipo, fecha: fechaNormalizada });
    return { success: true, id: docRef.id };

  } catch (error) {
    console.error('Error al crear actividad:', error);
    throw error;
  }
}

// ============================================
// EDITAR ACTIVIDAD (✅ CORREGIDO)
// ============================================
export async function editarActividad(id, datos) {
  try {
    // Validar campos obligatorios
    if (!datos.titulo || !datos.fecha) {
      throw new Error('Título y fecha son obligatorios');
    }

    // ✅ NORMALIZAR FECHA ANTES DE GUARDAR
    const fechaNormalizada = normalizarFecha(datos.fecha);

    const docRef = doc(db, 'actividades', id);

    // Solo actualizar campos editables
    await updateDoc(docRef, {
      titulo: datos.titulo,
      fecha: fechaNormalizada,
      descripcion: datos.descripcion || '',
      puntajeMaximo: datos.puntajeMaximo,
      fechaModificacion: new Date().toISOString()
    });

    console.log('✅ Actividad editada:', { id, titulo: datos.titulo, fecha: fechaNormalizada });
    return { success: true };

  } catch (error) {
    console.error('Error al editar actividad:', error);
    throw error;
  }
}

// ============================================
// LISTAR ACTIVIDADES
// ============================================
export async function listarActividades(filtros = {}) {
  try {
    const condiciones = [
      where('gestion', '==', GESTION_ACTUAL),
      where('activa', '==', true),
      where('esAuto', '==', false)
    ];

    // ✅ FILTROS DINÁMICOS
    if (filtros.colegio) condiciones.push(where('colegio', '==', filtros.colegio));
    if (filtros.trimestre !== undefined) condiciones.push(where('trimestre', '==', filtros.trimestre));
    if (filtros.nivel) condiciones.push(where('nivel', '==', filtros.nivel));
    if (filtros.curso) condiciones.push(where('curso', '==', filtros.curso));
    if (filtros.paralelo) condiciones.push(where('paralelo', '==', filtros.paralelo));
    if (filtros.materia) condiciones.push(where('materia', '==', filtros.materia));

    condiciones.push(orderBy('fecha', 'desc'));

    const q = query(collection(db, 'actividades'), ...condiciones);
    const querySnapshot = await getDocs(q);
    const actividades = [];

    querySnapshot.forEach((doc) => {
      actividades.push({
        id: doc.id,
        ...doc.data()
      });
    });

    return actividades;

  } catch (error) {
    console.error('Error al listar actividades:', error);
    throw error;
  }
}

// ============================================
// ELIMINAR ACTIVIDAD
// ============================================
export async function eliminarActividad(id) {
  try {
    const docRef = doc(db, 'actividades', id);

    await updateDoc(docRef, {
      activa: false,
      fechaEliminacion: new Date().toISOString()
    });

    console.log('✅ Actividad eliminada (soft delete):', id);
    return { success: true };

  } catch (error) {
    console.error('Error al eliminar actividad:', error);
    throw error;
  }
}

// ============================================
// OBTENER TOTALES POR DIMENSIÓN (✅ ACTUALIZADO)
// ============================================
export async function obtenerTotalesDimension(colegio, trimestre = 3) {
  try {
    const actividades = await listarActividades(colegio, trimestre);

    // Contar actividades por tipo
    const contadores = {
      ser: 0,
      saber: 0,
      hacer: 0,
      autoevaluacion: 0
    };

    actividades.forEach(act => {
      contadores[act.tipo]++;
    });

    return {
      contadores,
      disponibles: {
        ser: 'N/A (Calificación directa)',
        saber: `${contadores.saber}/${MAX_ACTIVIDADES} actividades`,
        hacer: `${contadores.hacer}/${MAX_ACTIVIDADES} actividades`,
        autoevaluacion: 'N/A (Calificación directa)'
      },
      limites: LIMITES
    };

  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
}