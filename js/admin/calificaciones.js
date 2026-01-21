// ============================================
// GESTIÓN DE CALIFICACIONES
// ============================================

import { db } from '../config/firebase-config.js';
import { 
  collection, 
  addDoc, 
  getDocs, 
  doc,
  setDoc,
  updateDoc,
  getDoc,
  query,
  where
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { calcularPromedio } from '../utils/calculos.js';

// ============================================
// GUARDAR CALIFICACIÓN (✅ CORREGIDO - Guarda trimestre)
// ============================================
// ============================================
// GUARDAR CALIFICACIÓN (✅ CON VALIDACIÓN DE CIERRE)
// ============================================
export async function guardarCalificacion(datos) {
  try {
    // ✅ VALIDAR SI EL TRIMESTRE ESTÁ CERRADO
    const { puedeEditarTrimestre } = await import('./gestion-estado.js');
    const permiso = await puedeEditarTrimestre(datos.trimestre || 3);
    
    if (!permiso.puede) {
      throw new Error(permiso.motivo);
    }
    
    const calificacion = {
      estudianteId: datos.estudianteId,
      actividadId: datos.actividadId || null,
      tipo: datos.tipo,
      nota: parseFloat(datos.nota),
      entregado: datos.nota >= 0,
      observacion: datos.observacion || '',
      trimestre: datos.trimestre || 3,
      // ✅ AGREGAR CAMPOS MULTI-CURSO
      nivel: datos.nivel || null,
      curso: datos.curso || null,
      paralelo: datos.paralelo || null,
      materiaId: datos.materiaId || null,
      fechaCalificacion: new Date().toISOString()
    };

    let calificacionId;
    if (datos.tipo === 'autoevaluacion') {
      calificacionId = `${datos.estudianteId}_autoevaluacion_${datos.trimestre || 3}`;
    } else if (datos.tipo === 'ser') {
      calificacionId = `${datos.estudianteId}_ser_${datos.trimestre || 3}`;
    } else {
      calificacionId = `${datos.estudianteId}_${datos.actividadId}`;
    }
    
    const docRef = doc(db, 'calificaciones', calificacionId);
    await setDoc(docRef, calificacion);

    console.log('✅ Calificación guardada:', { estudianteId: datos.estudianteId, tipo: datos.tipo, trimestre: datos.trimestre });
    return { success: true };

  } catch (error) {
    console.error('Error al guardar calificación:', error);
    throw error;
  }
}

// ============================================
// OBTENER CALIFICACIONES DE UN ESTUDIANTE (✅ CORREGIDO - Filtra por trimestre)
// ============================================
export async function obtenerCalificacionesEstudiante(estudianteId, trimestre = null) {
  try {
    let q;
    
    if (trimestre) {
      // ✅ Filtrar por trimestre específico
      q = query(
        collection(db, 'calificaciones'),
        where('estudianteId', '==', estudianteId),
        where('trimestre', '==', trimestre)
      );
    } else {
      // Traer todas (compatibilidad)
      q = query(
        collection(db, 'calificaciones'),
        where('estudianteId', '==', estudianteId)
      );
    }

    const querySnapshot = await getDocs(q);
    const calificaciones = [];

    querySnapshot.forEach((doc) => {
      calificaciones.push({
        id: doc.id,
        ...doc.data()
      });
    });

    console.log(`✅ Calificaciones encontradas para estudiante ${estudianteId} (T${trimestre || 'todos'}):`, calificaciones.length);
    return calificaciones;

  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
}

// ============================================
// OBTENER CALIFICACIONES POR ESTUDIANTE (✅ CORREGIDO - Acepta trimestre)
// ============================================
export async function obtenerCalificacionesPorEstudiante(estudianteId, trimestre = null) {
  try {
    let q;
    
    if (trimestre) {
      q = query(
        collection(db, 'calificaciones'),
        where('estudianteId', '==', estudianteId),
        where('trimestre', '==', trimestre)
      );
    } else {
      q = query(
        collection(db, 'calificaciones'),
        where('estudianteId', '==', estudianteId)
      );
    }

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error('Error al obtener calificaciones por estudiante:', error);
    throw error;
  }
}

// ============================================
// OBTENER CALIFICACIONES POR ACTIVIDAD
// ============================================
export async function obtenerCalificacionesPorActividad(actividadId) {
  try {
    const q = query(
      collection(db, 'calificaciones'),
      where('actividadId', '==', actividadId)
    );

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error('Error al obtener calificaciones por actividad:', error);
    throw error;
  }
}

// ============================================
// OBTENER ESTADO SEGÚN PROMEDIO
// ============================================
function obtenerEstado(promedio) {
  if (promedio >= 51) {
    return {
      texto: 'Aprobado',
      color: 'green'
    };
  } else {
    return {
      texto: 'Reprobado',
      color: 'red'
    };
  }
}
// ============================================
// CALCULAR PROMEDIO TRIMESTRAL (✅ ACTUALIZADO MULTI-CURSO)
// ============================================
export async function calcularPromedioTrimestral(estudianteId, filtros = {}) {
  try {
    // ✅ Obtener calificaciones DEL trimestre específico
    const trimestre = filtros.trimestre || 3;
    const calificaciones = await obtenerCalificacionesEstudiante(estudianteId, trimestre);

    // Obtener actividades con filtros multi-curso
    const { listarActividades } = await import('./crud-actividades.js');
    const actividadesFiltros = {
      colegio: filtros.colegio,
      nivel: filtros.nivel,
      curso: filtros.curso,
      paralelo: filtros.paralelo,
      trimestre: trimestre
    };
    const actividades = await listarActividades(actividadesFiltros);

    // Agrupar calificaciones por tipo y promediar
    const totalesPorTipo = {
      ser: [],
      saber: [],
      hacer: [],
      autoevaluacion: []
    };

    calificaciones.forEach(calif => {
      if (calif.tipo === 'autoevaluacion') {
        totalesPorTipo.autoevaluacion.push(calif.nota);
      } else if (calif.tipo === 'ser') {
        totalesPorTipo.ser.push(calif.nota);
      } else {
        // Para SABER/HACER que SÍ tienen actividadId
        const actividad = actividades.find(act => act.id === calif.actividadId);
        if (actividad) {
          totalesPorTipo[actividad.tipo].push(calif.nota || 0);
        }
      }
    });

    // Calcular promedios por dimensión (2026: SER=10, SABER=45, HACER=40, AUTO=5)
    const promedios = {
      ser: totalesPorTipo.ser.length > 0 
        ? Math.round(totalesPorTipo.ser.reduce((a, b) => a + b, 0) / totalesPorTipo.ser.length) 
        : 0,
      saber: totalesPorTipo.saber.length > 0 
        ? Math.round(totalesPorTipo.saber.reduce((a, b) => a + b, 0) / totalesPorTipo.saber.length) 
        : 0,
      hacer: totalesPorTipo.hacer.length > 0 
        ? Math.round(totalesPorTipo.hacer.reduce((a, b) => a + b, 0) / totalesPorTipo.hacer.length) 
        : 0,
      autoevaluacion: totalesPorTipo.autoevaluacion.length > 0 
        ? totalesPorTipo.autoevaluacion[0] 
        : 0
    };

    const { total: promedioTrimestral, rango } = calcularPromedio(
      promedios.ser, 
      promedios.saber, 
      promedios.hacer, 
      promedios.autoevaluacion
    );

    return {
      ...promedios,
      promedioTrimestral,
      rango,
      estado: obtenerEstado(promedioTrimestral).texto,
      color: obtenerEstado(promedioTrimestral).color,
      trimestre
    };

  } catch (error) {
    console.error('Error al calcular promedio:', error);
    throw error;
  }
}

// ============================================
// OBTENER ESTUDIANTES CON TAREAS NO ENTREGADAS
// ============================================
export async function obtenerTareasNoEntregadas(actividadId) {
  try {
    const q = query(
      collection(db, 'calificaciones'),
      where('actividadId', '==', actividadId),
      where('entregado', '==', false)
    );

    const querySnapshot = await getDocs(q);
    const noEntregadas = [];

    querySnapshot.forEach((doc) => {
      noEntregadas.push({
        id: doc.id,
        ...doc.data()
      });
    });

    return noEntregadas;

  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
}

// ============================================
// EDITAR CALIFICACIÓN EXISTENTE
// ============================================
// EDITAR CALIFICACIÓN EXISTENTE (✅ CON VALIDACIÓN)
// ============================================
export async function editarCalificacion(calificacionId, nuevosDatos) {
  try {
    // Obtener la calificación original para saber el trimestre
    const docRef = doc(db, 'calificaciones', calificacionId);
    const docSnap = await getDoc(docRef);
    
    if (!docSnap.exists()) {
      throw new Error('Calificación no encontrada');
    }
    
    const calificacionOriginal = docSnap.data();
    
    // ✅ VALIDAR SI EL TRIMESTRE ESTÁ CERRADO
    const { puedeEditarTrimestre } = await import('./gestion-estado.js');
    const permiso = await puedeEditarTrimestre(calificacionOriginal.trimestre || 3);
    
    if (!permiso.puede) {
      throw new Error(permiso.motivo);
    }
    
    await updateDoc(docRef, {
      nota: parseFloat(nuevosDatos.nota),
      observacion: nuevosDatos.observacion || '',
      fechaModificacion: new Date().toISOString()
    });

    return { success: true };
  } catch (error) {
    console.error('Error al editar calificación:', error);
    throw error;
  }
}

// ============================================
// OBTENER CALIFICACIÓN POR ID
// ============================================
export async function obtenerCalificacionPorId(calificacionId) {
  try {
    const docRef = doc(db, 'calificaciones', calificacionId);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() };
    } else {
      throw new Error('Calificación no encontrada');
    }
  } catch (error) {
    console.error('Error al obtener calificación:', error);
    throw error;
  }
}