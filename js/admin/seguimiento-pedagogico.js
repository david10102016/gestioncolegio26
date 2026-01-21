// ============================================
// SEGUIMIENTO PEDAGÓGICO Y CONDUCTUAL
// ============================================

import { db } from '../config/firebase-config.js';
import { 
  collection, 
  addDoc, 
  getDocs, 
  doc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  Timestamp
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

// ============================================
// INDICADORES PEDAGÓGICOS (Escala 1-4)
// ============================================
export const INDICADORES = {
  puntualidad: {
    nombre: 'Puntualidad',
    descripcion: 'Llega a tiempo a clase',
    emoji: '⏰'
  },
  atencion: {
    nombre: 'Atención en clase',
    descripcion: 'Se concentra y presta atención',
    emoji: '🧠'
  },
  responsabilidad: {
    nombre: 'Responsabilidad',
    descripcion: 'Cumple con tareas y materiales',
    emoji: '📋'
  },
  cooperacion: {
    nombre: 'Cooperación',
    descripcion: 'Trabaja bien en equipo',
    emoji: '🤝'
  },
  participacion: {
    nombre: 'Participación',
    descripcion: 'Participa activamente',
    emoji: '🙋'
  },
  respeto: {
    nombre: 'Respeto',
    descripcion: 'Trata con respeto a compañeros y profesores',
    emoji: '🤲'
  },
  comunicacion: {
    nombre: 'Comunicación',
    descripcion: 'Se expresa de forma clara y efectiva',
    emoji: '💬'
  },
  autocontrol: {
    nombre: 'Autocontrol emocional',
    descripcion: 'Maneja sus emociones adecuadamente',
    emoji: '😊'
  }
};

// Escala de desarrollo (Bolivia)
export const ESCALA_DESARROLLO = {
  1: { nombre: 'No logrado', color: 'red', emoji: '❌' },
  2: { nombre: 'Avance inicial', color: 'orange', emoji: '🔶' },
  3: { nombre: 'En proceso', color: 'yellow', emoji: '🔸' },
  4: { nombre: 'Logrado', color: 'green', emoji: '✅' }
};

// Tipos de evento
export const TIPOS_EVENTO = {
  clase_regular: 'Clase regular',
  incidente: 'Incidente',
  logro_destacado: 'Logro destacado',
  alerta: 'Alerta'
};

// ============================================
// CREAR REGISTRO DE SEGUIMIENTO
// ============================================
export async function crearRegistroSeguimiento(datos) {
  try {
    // Validar datos obligatorios
    if (!datos.estudianteId || !datos.colegio || !datos.fecha) {
      throw new Error('Faltan datos obligatorios');
    }

    const registro = {
      estudianteId: datos.estudianteId,
      estudianteNombre: datos.estudianteNombre || '',
      colegio: datos.colegio,
      nivel: datos.nivel || null,
      curso: datos.curso || null,
      paralelo: datos.paralelo || null,
      especialidad: datos.especialidad || null,
      
      // Registro
      fecha: datos.fecha,
      profesorId: datos.profesorId || null,
      profesorNombre: datos.profesorNombre || '',
      materiaId: datos.materiaId || null,
      materiaNombre: datos.materiaNombre || null,
      
      // Indicadores (null si no se registraron)
      indicadores: {
        puntualidad: datos.indicadores?.puntualidad || null,
        atencion: datos.indicadores?.atencion || null,
        responsabilidad: datos.indicadores?.responsabilidad || null,
        cooperacion: datos.indicadores?.cooperacion || null,
        participacion: datos.indicadores?.participacion || null,
        respeto: datos.indicadores?.respeto || null,
        comunicacion: datos.indicadores?.comunicacion || null,
        autocontrol: datos.indicadores?.autocontrol || null
      },
      
      // Observación libre (lo más importante)
      observacion: datos.observacion || '',
      
      // Contexto
      evento: datos.evento || 'clase_regular',
      
      // Metadata
      timestamp: Timestamp.now(),
      gestion: new Date().getFullYear()
    };

    const docRef = await addDoc(collection(db, 'seguimiento_pedagogico'), registro);
    
    return { success: true, id: docRef.id };

  } catch (error) {
    console.error('Error al crear registro de seguimiento:', error);
    throw error;
  }
}

// ============================================
// LISTAR REGISTROS DE SEGUIMIENTO
// ============================================
export async function listarRegistrosSeguimiento(filtros = {}) {
  try {
    let q = collection(db, 'seguimiento_pedagogico');
    const condiciones = [];

    // Filtros
    if (filtros.colegio) condiciones.push(where('colegio', '==', filtros.colegio));
    if (filtros.estudianteId) condiciones.push(where('estudianteId', '==', filtros.estudianteId));
    if (filtros.nivel) condiciones.push(where('nivel', '==', filtros.nivel));
    if (filtros.curso) condiciones.push(where('curso', '==', filtros.curso));
    if (filtros.paralelo) condiciones.push(where('paralelo', '==', filtros.paralelo));
    if (filtros.profesorId) condiciones.push(where('profesorId', '==', filtros.profesorId));
    if (filtros.evento) condiciones.push(where('evento', '==', filtros.evento));

    // Aplicar condiciones
    if (condiciones.length > 0) {
      q = query(q, ...condiciones, orderBy('timestamp', 'desc'));
    } else {
      q = query(q, orderBy('timestamp', 'desc'));
    }

    // Límite si se especifica
    if (filtros.limite) {
      q = query(q, limit(filtros.limite));
    }

    const snapshot = await getDocs(q);
    const registros = [];
    
    snapshot.forEach(doc => {
      registros.push({
        id: doc.id,
        ...doc.data()
      });
    });

    return registros;

  } catch (error) {
    console.error('Error al listar registros:', error);
    throw error;
  }
}

// ============================================
// OBTENER HISTORIAL DE ESTUDIANTE
// ============================================
export async function obtenerHistorialEstudiante(estudianteId, filtros = {}) {
  try {
    const registros = await listarRegistrosSeguimiento({
      estudianteId,
      ...filtros
    });

    return registros;

  } catch (error) {
    console.error('Error al obtener historial:', error);
    throw error;
  }
}

// ============================================
// CALCULAR PROMEDIOS DE INDICADORES
// ============================================
export async function calcularPromediosIndicadores(estudianteId, diasRecientes = 30) {
  try {
    const fechaLimite = new Date();
    fechaLimite.setDate(fechaLimite.getDate() - diasRecientes);

    const registros = await obtenerHistorialEstudiante(estudianteId);
    
    // Filtrar por fecha
    const registrosRecientes = registros.filter(r => {
      const fechaRegistro = r.timestamp?.toDate() || new Date(r.fecha);
      return fechaRegistro >= fechaLimite;
    });

    if (registrosRecientes.length === 0) {
      return null;
    }

    // Calcular promedios
    const promedios = {};
    const contadores = {};

    for (const indicador of Object.keys(INDICADORES)) {
      let suma = 0;
      let cantidad = 0;

      registrosRecientes.forEach(r => {
        const valor = r.indicadores?.[indicador];
        if (valor && valor >= 1 && valor <= 4) {
          suma += valor;
          cantidad++;
        }
      });

      if (cantidad > 0) {
        promedios[indicador] = (suma / cantidad).toFixed(1);
        contadores[indicador] = cantidad;
      } else {
        promedios[indicador] = null;
        contadores[indicador] = 0;
      }
    }

    // Calcular promedio general
    const valoresPromedio = Object.values(promedios).filter(p => p !== null);
    const promedioGeneral = valoresPromedio.length > 0
      ? (valoresPromedio.reduce((a, b) => parseFloat(a) + parseFloat(b), 0) / valoresPromedio.length).toFixed(1)
      : null;

    return {
      promedios,
      contadores,
      promedioGeneral,
      totalRegistros: registrosRecientes.length,
      diasConsiderados: diasRecientes
    };

  } catch (error) {
    console.error('Error al calcular promedios:', error);
    throw error;
  }
}

// ============================================
// DETECTAR ALERTAS
// ============================================
export async function detectarAlertas(estudianteId) {
  try {
    const stats = await calcularPromediosIndicadores(estudianteId, 30);
    
    if (!stats) return [];

    const alertas = [];

    // Detectar indicadores en riesgo (promedio < 2.5)
    Object.entries(stats.promedios).forEach(([indicador, promedio]) => {
      if (promedio && parseFloat(promedio) < 2.5) {
        alertas.push({
          tipo: 'indicador_bajo',
          indicador: INDICADORES[indicador].nombre,
          promedio: promedio,
          nivel: 'medio',
          mensaje: `${INDICADORES[indicador].nombre} por debajo del nivel esperado (${promedio}/4)`
        });
      }
    });

    // Detectar tendencia negativa (últimos 7 días peor que últimos 30)
    const stats7dias = await calcularPromediosIndicadores(estudianteId, 7);
    
    if (stats7dias && stats.promedioGeneral && stats7dias.promedioGeneral) {
      const diferencia = parseFloat(stats7dias.promedioGeneral) - parseFloat(stats.promedioGeneral);
      
      if (diferencia < -0.5) {
        alertas.push({
          tipo: 'tendencia_negativa',
          nivel: 'alto',
          mensaje: `Tendencia negativa detectada en los últimos 7 días`
        });
      }
    }

    // Promedio general crítico
    if (stats.promedioGeneral && parseFloat(stats.promedioGeneral) < 2.0) {
      alertas.push({
        tipo: 'promedio_critico',
        nivel: 'alto',
        mensaje: `Promedio general crítico: ${stats.promedioGeneral}/4`
      });
    }

    return alertas;

  } catch (error) {
    console.error('Error al detectar alertas:', error);
    return [];
  }
}

// ============================================
// OBTENER RADAR DEL CURSO
// ============================================
export async function obtenerRadarCurso(filtros = {}) {
  try {
    const { listarEstudiantes } = await import('./crud-estudiantes.js');
    
    // Obtener estudiantes del curso
    const estudiantes = await listarEstudiantes(filtros);
    
    const radar = [];

    for (const est of estudiantes) {
      const stats = await calcularPromediosIndicadores(est.id, 30);
      const alertas = await detectarAlertas(est.id);

      let estado = 'excelente'; // 🟢
      let emoji = '🟢';

      if (stats && stats.promedioGeneral) {
        const promedio = parseFloat(stats.promedioGeneral);
        if (promedio < 2.0) {
          estado = 'en_riesgo';
          emoji = '🔴';
        } else if (promedio < 2.8) {
          estado = 'necesita_atencion';
          emoji = '🟡';
        }
      }

      radar.push({
        estudianteId: est.id,
        nombre: `${est.apellidos} ${est.nombres}`,
        estado,
        emoji,
        promedioGeneral: stats?.promedioGeneral || null,
        alertasActivas: alertas.length,
        ultimoRegistro: null // Se puede mejorar
      });
    }

    // Ordenar: críticos primero
    radar.sort((a, b) => {
      const orden = { en_riesgo: 0, necesita_atencion: 1, excelente: 2 };
      return orden[a.estado] - orden[b.estado];
    });

    return radar;

  } catch (error) {
    console.error('Error al obtener radar del curso:', error);
    throw error;
  }
}

// ============================================
// ACTUALIZAR REGISTRO
// ============================================
export async function actualizarRegistroSeguimiento(id, datos) {
  try {
    const docRef = doc(db, 'seguimiento_pedagogico', id);
    
    await updateDoc(docRef, {
      ...datos,
      ultimaActualizacion: Timestamp.now()
    });

    return { success: true };

  } catch (error) {
    console.error('Error al actualizar registro:', error);
    throw error;
  }
}

// ============================================
// ELIMINAR REGISTRO
// ============================================
export async function eliminarRegistroSeguimiento(id) {
  try {
    await deleteDoc(doc(db, 'seguimiento_pedagogico', id));
    return { success: true };

  } catch (error) {
    console.error('Error al eliminar registro:', error);
    throw error;
  }
}
