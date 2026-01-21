// ============================================
// GESTIÓN DE ASISTENCIA
// ============================================

import { db, GESTION_ACTUAL } from '../config/firebase-config.js';
import { 
  collection, 
  doc,
  setDoc,
  getDocs,
  query,
  where
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

// Estados: A (Asistencia), F (Falta), R (Retraso), L (Licencia)

// ============================================
// CONVERTIR FORMATO DE FECHA (DD/MM/YYYY → YYYY-MM-DD)
// ============================================
function convertirFormatoFecha(fecha) {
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
// OBTENER RANGO DE FECHAS POR TRIMESTRE (BOLIVIA)
// ============================================
function obtenerRangoTrimestre(trimestre) {
    const añoActual = new Date().getFullYear();
    const mesActual = new Date().getMonth() + 1;
    
    let añoEscolar;
    if (mesActual >= 8) {
        añoEscolar = trimestre === 3 ? añoActual : añoActual + 1;
    } else {
        añoEscolar = añoActual;
    }
    
    const rangos = {
        1: { 
            inicio: `${añoEscolar}-02-01`,
            fin: `${añoEscolar}-05-07`
        },
        2: { 
            inicio: `${añoEscolar}-05-08`, 
            fin: `${añoEscolar}-08-27`
        },
        3: { 
            inicio: `${añoEscolar}-08-28`,
            fin: `${añoEscolar}-12-05`
        }
    };
    
    return rangos[trimestre] || rangos[3];
}

// ============================================
// REGISTRAR ASISTENCIA (✅ CORREGIDO)
// ============================================
export async function registrarAsistencia(datos) {
  try {
    const { estudianteId, fecha, estado, colegio } = datos;

    let fechaFinal = fecha;
    
    if (fecha.match(/^\d{2}\/\d{2}\/\d{4}$/)) {
      const [dia, mes, año] = fecha.split('/');
      fechaFinal = `${año}-${mes}-${dia}`;
    }
    
    if (fecha.match(/^\d{4}-\d{2}-\d{2}$/)) {
      fechaFinal = fecha;
    }

    const fechaObj = new Date(fechaFinal + 'T12:00:00');
    if (fechaObj.getDay() === 0) {
      throw new Error('No se puede registrar asistencia los domingos');
    }

    if (!['A', 'F', 'R', 'L'].includes(estado)) {
      throw new Error('Estado inválido');
    }

    const asistenciaId = `${estudianteId}_${fechaFinal}`;
    const docRef = doc(db, 'asistencias', asistenciaId);

    await setDoc(docRef, {
      estudianteId,
      fecha: fechaFinal,
      estado,
      colegio,
      gestion: GESTION_ACTUAL,
      fechaRegistro: new Date().toISOString()
    });

    console.log('✅ Asistencia guardada:', { estudianteId, fecha: fechaFinal, estado });
    return { success: true };

  } catch (error) {
    console.error('❌ Error al registrar asistencia:', error);
    throw error;
  }
}

// ============================================
// REGISTRAR ASISTENCIA MASIVA (TODO EL CURSO)
// ============================================
export async function registrarAsistenciaMasiva(estudiantes, fecha, colegio) {
  try {
    const promises = estudiantes.map(est => 
      registrarAsistencia({
        estudianteId: est.id,
        fecha,
        estado: est.estado,
        colegio
      })
    );

    await Promise.all(promises);

    return { success: true };

  } catch (error) {
    console.error('Error al registrar asistencia masiva:', error);
    throw error;
  }
}

// ============================================
// OBTENER ASISTENCIAS DE UN ESTUDIANTE
// ============================================
export async function obtenerAsistenciasEstudiante(estudianteId, trimestre = null) {
  try {
    let q;
    
    if (trimestre) {
      const rango = obtenerRangoTrimestre(trimestre);
      q = query(
        collection(db, 'asistencias'),
        where('estudianteId', '==', estudianteId),
        where('gestion', '==', GESTION_ACTUAL),
        where('fecha', '>=', rango.inicio),
        where('fecha', '<=', rango.fin)
      );
    } else {
      q = query(
        collection(db, 'asistencias'),
        where('estudianteId', '==', estudianteId),
        where('gestion', '==', GESTION_ACTUAL)
      );
    }

    const querySnapshot = await getDocs(q);
    const asistencias = [];

    querySnapshot.forEach((doc) => {
      asistencias.push({ id: doc.id, ...doc.data() });
    });

    return asistencias;

  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
}

// ============================================
// CALCULAR ESTADÍSTICAS DE ASISTENCIA
// ============================================
export async function calcularEstadisticasAsistencia(estudianteId, trimestre = null) {
  try {
    const asistencias = await obtenerAsistenciasEstudiante(estudianteId, trimestre);

    const stats = {
      A: 0,
      F: 0,
      R: 0,
      L: 0,
      total: asistencias.length
    };

    asistencias.forEach(ast => {
      stats[ast.estado]++;
    });

    const asistenciaEfectiva = stats.A + stats.R + stats.L;
    stats.porcentaje = stats.total > 0 
      ? Math.round((asistenciaEfectiva / stats.total) * 100) 
      : 0;

    if (stats.F === 0) {
      stats.color = 'green';
      stats.nivel = '🟢';
    } else if (stats.F <= 2) {
      stats.color = 'yellow';
      stats.nivel = '🟡';
    } else {
      stats.color = 'red';
      stats.nivel = '🔴';
    }

    return stats;

  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
}

// ============================================
// OBTENER ASISTENCIA POR FECHA Y COLEGIO (✅ CORREGIDO)
// ============================================
export async function obtenerAsistenciaPorFecha(fecha, colegio) {
  try {
    let fechaFinal = fecha;
    
    if (fecha.match(/^\d{2}\/\d{2}\/\d{4}$/)) {
      const [dia, mes, año] = fecha.split('/');
      fechaFinal = `${año}-${mes}-${dia}`;
    }
    
    if (fecha.match(/^\d{4}-\d{2}-\d{2}$/)) {
      fechaFinal = fecha;
    }

    console.log('🔍 Buscando asistencias:', { fechaOriginal: fecha, fechaFinal, colegio });

    const q = query(
      collection(db, 'asistencias'),
      where('fecha', '==', fechaFinal),
      where('colegio', '==', colegio),
      where('gestion', '==', GESTION_ACTUAL)
    );

    const querySnapshot = await getDocs(q);
    const asistencias = [];

    querySnapshot.forEach((doc) => {
      asistencias.push({
        id: doc.id,
        ...doc.data()
      });
    });

    console.log('✅ Asistencias encontradas:', asistencias.length);
    return asistencias;

  } catch (error) {
    console.error('❌ Error al obtener asistencias:', error);
    throw error;
  }
}

// ============================================
// VERIFICAR SI ES DÍA HÁBIL
// ============================================
export function esDiaHabil(fecha) {
  const fechaObj = new Date(fecha + 'T12:00:00');
  const dia = fechaObj.getDay();
  
  return dia !== 0;
}

// ============================================
// OBTENER ESTUDIANTES CON PROBLEMAS DE ASISTENCIA
// ============================================
export async function obtenerEstudiantesConProblemas(colegio, trimestre = null) {
  try {
    const { listarEstudiantes } = await import('./crud-estudiantes.js');
    const estudiantes = await listarEstudiantes(colegio);

    const estudiantesConProblemas = [];

    for (const est of estudiantes) {
      const stats = await calcularEstadisticasAsistencia(est.id, trimestre);
      
      if (stats.F >= 3) {
        estudiantesConProblemas.push({
          ...est,
          faltas: stats.F,
          nivel: stats.nivel
        });
      }
    }

    return estudiantesConProblemas;

  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
}