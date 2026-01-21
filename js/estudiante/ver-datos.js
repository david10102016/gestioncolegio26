// ============================================
// VISTA ESTUDIANTE/PADRE
// ============================================

import { db } from '../config/firebase-config.js';
import { calcularPromedioTrimestral } from '../admin/calificaciones.js';
import { calcularEstadisticasAsistencia } from '../admin/asistencia.js';
import { obtenerCalificacionesEstudiante } from '../admin/calificaciones.js';
import { obtenerEstado } from '../utils/calculos.js';

// ============================================
// CARGAR DASHBOARD ESTUDIANTE
// ============================================
export async function cargarDashboardEstudiante(estudianteId) {
  try {
    const { obtenerEstudiante } = await import('../admin/crud-estudiantes.js');
    const estudiante = await obtenerEstudiante(estudianteId);

    // Calcular promedios por trimestre
    const promedios = [];
    for (let trimestre = 1; trimestre <= 3; trimestre++) {
      const promedio = await calcularPromedioTrimestral(estudianteId, {
        colegio: estudiante.colegio,
        nivel: estudiante.nivel,
        curso: estudiante.curso,
        paralelo: estudiante.paralelo,
        trimestre: trimestre
      });
      if (promedio && typeof promedio.promedioTrimestral !== 'undefined' && promedio.promedioTrimestral >= 0) {
        promedios[trimestre - 1] = promedio;
      } else {
        promedios[trimestre - 1] = { 
          promedioTrimestral: 0, 
          estado: 'Sin datos', 
          ser: 0, 
          saber: 0, 
          hacer: 0, 

          autoevaluacion: 0 
        };
      }
    }

    // Calcular nota anual si hay los 3 trimestres
    // Calcular nota anual SOLO si Q3 está 100% completo
// Calcular nota anual SOLO si Q3 está 100% completo
    let notaAnual = null;
    const trimestresConDatos = promedios.filter(p => p.promedioTrimestral > 0);

    if (trimestresConDatos.length === 3) {
      // Verificar que Q3 esté COMPLETO (todas las dimensiones > 0)
      // 2026: SER, SABER, HACER, AUTOEVALUACION (DECIDIR eliminado)
      const q3Completo = promedios[2].ser > 0 && 
                         promedios[2].saber > 0 && 
                         promedios[2].hacer > 0 && 
                         promedios[2].autoevaluacion > 0;
      
      // Solo calcular nota anual si Q3 está completo
      if (q3Completo) {
        const promedioAnual = Math.round(
          (promedios[0].promedioTrimestral + promedios[1].promedioTrimestral + promedios[2].promedioTrimestral) / 3
        );
        const estadoAnual = obtenerEstadoAnual(promedioAnual);
        notaAnual = { promedio: promedioAnual, estado: estadoAnual.texto };
      }
    }

    // Obtener datos
    const asistencia = await calcularEstadisticasAsistencia(estudianteId);
    const alertas = await obtenerAlertas(estudianteId);
    
    // ✅ NUEVO: Obtener materias en riesgo del trimestre actual
    const materiasEnRiesgo = await obtenerMateriasEnRiesgo(estudianteId, 3);

    return {
      estudiante,
      promedios,
      asistencia,
      alertas,
      notaAnual,
      materiasEnRiesgo  // ✅ NUEVO
    };

  } catch (error) {
    console.error('Error al cargar dashboard:', error);
    throw error;
  }
}


// ============================================
// OBTENER MATERIAS EN RIESGO (< 51 puntos)
// ============================================
export async function obtenerMateriasEnRiesgo(estudianteId, trimestre = 3) {
  try {
    const { query, collection, where, getDocs } = await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js');
    
    // Obtener todas las calificaciones del trimestre
    const q = query(
      collection(db, 'calificaciones'),
      where('estudianteId', '==', estudianteId),
      where('trimestre', '==', trimestre)
    );
    
    const snapshot = await getDocs(q);
    
    // Agrupar por materia
    const materiasPuntajes = {};
    
    snapshot.forEach(doc => {
      const calif = doc.data();
      
      if (!materiasPuntajes[calif.materia]) {
        materiasPuntajes[calif.materia] = {
          materia: calif.materia,
          puntajeTotal: 0,
          desglose: {
            ser: 0,
            saber: 0,
            hacer: 0,
            autoevaluacion: 0
          },
          actividades: []
        };
      }
      
      // Sumar puntajes por tipo
      const tipo = calif.tipo;
      const nota = calif.nota || 0;
      
      materiasPuntajes[calif.materia].puntajeTotal += nota;
      materiasPuntajes[calif.materia].desglose[tipo] += nota;
      
      if (calif.actividadId) {
        materiasPuntajes[calif.materia].actividades.push({
          titulo: calif.observacion || 'Actividad',
          nota: nota,
          tipo: tipo
        });
      }
    });
    
    // Filtrar solo materias con < 51 puntos
    const materiasEnRiesgo = [];
    
    for (const materia in materiasPuntajes) {
      const datos = materiasPuntajes[materia];
      const promedio = datos.puntajeTotal;
      
      if (promedio < 51 && promedio > 0) {
        const estado = obtenerEstado(promedio);
        
        materiasEnRiesgo.push({
          materia: datos.materia,
          promedio: Math.round(promedio),
          estado: estado.texto,
          desglose: datos.desglose,
          faltante: 51 - promedio,  // Cuántos puntos le faltan para pasar
          color: estado.color,
          nivel: promedio < 36 ? 'crítico' : 'riesgo'
        });
      }
    }
    
    // Ordenar por promedio (más bajo primero)
    materiasEnRiesgo.sort((a, b) => a.promedio - b.promedio);
    
    return materiasEnRiesgo;
    
  } catch (error) {
    console.error('Error al obtener materias en riesgo:', error);
    return [];
  }
}

// ============================================
// OBTENER ALERTAS DEL ESTUDIANTE
// ============================================
export async function obtenerAlertas(estudianteId) {
  try {
    const alertas = [];

    // Verificar asistencia
    const asistencia = await calcularEstadisticasAsistencia(estudianteId);
    
    if (asistencia.F >= 3) {
      alertas.push({
        tipo: 'danger',
        icono: '🔴',
        mensaje: `Tienes ${asistencia.F} faltas registradas`,
        fecha: new Date().toISOString()
      });
    } else if (asistencia.F >= 1) {
      alertas.push({
        tipo: 'warning',
        icono: '🟡',
        mensaje: `Tienes ${asistencia.F} falta(s) registrada(s)`,
        fecha: new Date().toISOString()
      });
    }

    // Verificar tareas no entregadas (revisar todos los trimestres)
    const { listarActividades } = await import('../admin/crud-actividades.js');
    const { obtenerEstudiante } = await import('../admin/crud-estudiantes.js');
    
    const estudiante = await obtenerEstudiante(estudianteId);
    const calificaciones = await obtenerCalificacionesEstudiante(estudianteId);

    // Revisar actividades de todos los trimestres
    for (let trimestre = 1; trimestre <= 3; trimestre++) {
      const actividades = await listarActividades(estudiante.colegio, trimestre);
      
      for (const act of actividades) {
        const calif = calificaciones.find(c => c.actividadId === act.id);
        
        if (!calif || (calif.nota === null || calif.nota === undefined)) {
          const fechaActividad = new Date(act.fecha + 'T12:00:00');
          const hoy = new Date();
          
          if (fechaActividad < hoy) {
            alertas.push({
              tipo: 'danger',
              icono: '🔴',
              mensaje: `Tarea no entregada: "${act.titulo}" - Venció el ${new Date(act.fecha).toLocaleDateString('es-BO')}`,
              fecha: act.fecha
            });
          } else {
            alertas.push({
              tipo: 'info',
              icono: '📝',
              mensaje: `Tarea pendiente: "${act.titulo}" - Vence el ${new Date(act.fecha).toLocaleDateString('es-BO')}`,
              fecha: act.fecha
            });
          }
        }
      }
    }

    // Verificar promedio bajo del trimestre actual
    const promedioQ3 = await calcularPromedioTrimestral(estudianteId, {
      colegio: estudiante.colegio,
      nivel: estudiante.nivel,
      curso: estudiante.curso,
      paralelo: estudiante.paralelo,
      trimestre: 3
    });

    if (promedioQ3.promedioTrimestral > 0 && promedioQ3.promedioTrimestral < 51) {
      alertas.push({
        tipo: 'danger',
        icono: '🔴',
        mensaje: `Tu promedio actual es ${promedioQ3.promedioTrimestral}/100 - Necesitas mejorar`,
        fecha: new Date().toISOString()
      });
    }

    // Ordenar por fecha (más recientes primero)
    alertas.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));

    return alertas;

  } catch (error) {
    console.error('Error al obtener alertas:', error);
    return [];
  }
}

// ============================================
// ============================================
// OBTENER HISTORIAL DE CALIFICACIONES
// ============================================
export async function obtenerHistorialCalificaciones(estudianteId, trimestre = null) {
  try {
    const { obtenerEstudiante } = await import('../admin/crud-estudiantes.js');
    const { listarActividades } = await import('../admin/crud-actividades.js');
    
    const estudiante = await obtenerEstudiante(estudianteId);
    
    // Si no se especifica trimestre, obtener los 3 trimestres
    const trimestres = trimestre ? [trimestre] : [1, 2, 3];
    
    const historial = [];

    for (const trim of trimestres) {
      // 1. Obtener TODAS las actividades del trimestre (SABER y HACER)
      const actividades = await listarActividades(estudiante.colegio, trim);
      
      // 2. Obtener calificaciones del trimestre
      const calificaciones = await obtenerCalificacionesEstudiante(estudianteId, trim);

      // 3. Para cada actividad, buscar si tiene calificación
      for (const actividad of actividades) {
        const calif = calificaciones.find(c => c.actividadId === actividad.id);
        
      historial.push({
        fecha: actividad.fecha,
        titulo: actividad.titulo,
        descripcion: actividad.descripcion || '',
        tipo: actividad.tipo.toUpperCase(),
        trimestre: trim,
        nota: (calif && (calif.nota !== null && calif.nota !== undefined)) ? calif.nota : null,
        puntajeMaximo: actividad.puntajeMaximo,
        observacion: calif ? (calif.observacion || '') : 'Sin calificar',
        // ✅ INCLUIR ARCHIVO CONSIGNA para que el estudiante pueda descargarlo
        archivoConsigna: actividad.archivoConsigna || null
      }); 
      }

      // 4. Agregar calificaciones directas (SER, AUTOEVALUACIÓN)
      // 2026: DECIDIR eliminado, SER ahora vale 10
      const tiposDirectos = ['ser', 'autoevaluacion'];
      const limites = { ser: 10, autoevaluacion: 5 };

      for (const tipo of tiposDirectos) {
        const calif = calificaciones.find(c => c.tipo === tipo);
        
        if (calif) { // Solo agregar si existe la calificación
          historial.push({
            fecha: calif.fechaCalificacion ? calif.fechaCalificacion.split('T')[0] : new Date().toISOString().split('T')[0],
            titulo: tipo.toUpperCase(),
            tipo: tipo.toUpperCase(),
            trimestre: trim,
            nota: calif.nota,
            puntajeMaximo: limites[tipo],
            observacion: calif.observacion || ''
          });
        }
      }
    }

    // Ordenar por trimestre y fecha
    historial.sort((a, b) => {
      if (a.trimestre !== b.trimestre) {
        return a.trimestre - b.trimestre;
      }
      return b.fecha.localeCompare(a.fecha);
    });

    return historial;

  } catch (error) {
    console.error('Error:', error);
    return [];
  }
}

// ============================================
// CAMBIAR CONTRASEÑA
// ============================================
export async function cambiarPasswordEstudiante(estudianteId, passwordActual, passwordNueva) {
  try {
    const { obtenerEstudiante, actualizarEstudiante } = await import('../admin/crud-estudiantes.js');
    const { hashPassword, verificarPassword, registrarLogSeguridad } = await import('../utils/seguridad.js');

    const estudiante = await obtenerEstudiante(estudianteId);

    // Verificar la contraseña actual contra el hash almacenado
    const passwordValida = await verificarPassword(passwordActual, estudiante.password);
    if (!passwordValida) {
      await registrarLogSeguridad('cambio_password_fallido', estudianteId, 'Contraseña actual incorrecta (estudiante)');
      throw new Error('Contraseña actual incorrecta');
    }

    if (passwordNueva.length < 6) {
      throw new Error('La nueva contraseña debe tener al menos 6 caracteres');
    }

    // Hashear la nueva contraseña antes de almacenar
    const passwordHash = await hashPassword(passwordNueva);
    await actualizarEstudiante(estudianteId, { password: passwordHash });

    await registrarLogSeguridad('cambio_password_exitoso', estudianteId, 'Contraseña cambiada por el estudiante');

    return { success: true };

  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
}

// ============================================
// FUNCIÓN AUXILIAR PARA ESTADO ANUAL
// ============================================
function obtenerEstadoAnual(promedio) {
  if (promedio <= 50) return { texto: 'ED (Retenido)', color: 'red' };
  if (promedio <= 68) return { texto: 'DA (Promovido)', color: 'yellow' };
  if (promedio <= 84) return { texto: 'DO (Promovido)', color: 'blue' };
  return { texto: 'DP (Promovido)', color: 'green' };
}