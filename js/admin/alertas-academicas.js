// ============================================
// SISTEMA DE ALERTAS ACADÉMICAS
// ============================================

import { db, GESTION_ACTUAL } from '../config/firebase-config.js';
import { 
  collection, 
  addDoc,
  getDocs, 
  doc,
  setDoc,
  query,
  where,
  orderBy
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { calcularPromedioTrimestral } from './calificaciones.js';
import { calcularEstadisticasAsistencia } from './asistencia.js';
import { obtenerEstado } from '../utils/calculos.js';

// ============================================
// GENERAR ALERTAS ACADÉMICAS (Ejecutar al fin del día/semana)
// ============================================
export async function generarAlertasAcademicas(trimestre = 3) {
  try {
    console.log('🚨 Generando alertas académicas...');
    
    // Obtener todos los estudiantes activos
    const qEstudiantes = query(
      collection(db, 'estudiantes'),
      where('gestion', '==', GESTION_ACTUAL),
      where('activo', '==', true)
    );
    
    const estudiantesSnapshot = await getDocs(qEstudiantes);
    const alertasGeneradas = [];
    
    for (const docEstudiante of estudiantesSnapshot.docs) {
      const estudiante = { id: docEstudiante.id, ...docEstudiante.data() };
      
      // Calcular promedio del estudiante
      const promedio = await calcularPromedioTrimestral(
        estudiante.id,
        {
          colegio: estudiante.colegio,
          nivel: estudiante.nivel,
          curso: estudiante.curso,
          paralelo: estudiante.paralelo,
          trimestre: trimestre
        }
      );
      
      // Si el promedio es menor a 51, generar alerta
      if (promedio.promedioTrimestral < 51 && promedio.promedioTrimestral > 0) {
        
        // Obtener materias en riesgo
        const materiasEnRiesgo = await obtenerMateriasEnRiesgo(
          estudiante.id,
          trimestre
        );
        
        // Obtener asistencia
        const asistencia = await calcularEstadisticasAsistencia(estudiante.id);
        
        // Determinar nivel de riesgo
        let nivelRiesgo = 'medio';
        if (promedio.promedioTrimestral < 36) {
          nivelRiesgo = 'crítico';
        } else if (promedio.promedioTrimestral >= 36 && promedio.promedioTrimestral <= 50) {
          nivelRiesgo = 'alto';
        }
        
        // Crear o actualizar alerta
        const alertaId = `${estudiante.id}_T${trimestre}_${GESTION_ACTUAL}`;
        const alertaData = {
          estudianteId: estudiante.id,
          estudianteNombre: `${estudiante.apellidos} ${estudiante.nombres}`,
          nivel: estudiante.nivel,
          curso: estudiante.curso,
          paralelo: estudiante.paralelo,
          
          trimestre,
          gestion: GESTION_ACTUAL,
          
          promedioGeneral: promedio.promedioTrimestral,
          estadoGeneral: obtenerEstado(promedio.promedioTrimestral).texto,
          
          materiasEnRiesgo,
          
          faltas: asistencia.F || 0,
          retrasos: asistencia.R || 0,
          porcentajeAsistencia: asistencia.porcentaje || 100,
          
          nivelRiesgo,
          
          enSeguimiento: false,
          planRefuerzoCreado: false,
          reunionPadresRealizada: false,
          
          fechaDeteccion: new Date().toISOString(),
          fechaActualizacion: new Date().toISOString()
        };
        
        await setDoc(doc(db, 'alertas_academicas', alertaId), alertaData);
        alertasGeneradas.push(alertaData);
        
        console.log(`⚠️ Alerta generada para: ${estudiante.apellidos} ${estudiante.nombres}`);
      }
    }
    
    console.log(`✅ ${alertasGeneradas.length} alertas generadas`);
    return { success: true, total: alertasGeneradas.length };
    
  } catch (error) {
    console.error('Error al generar alertas:', error);
    throw error;
  }
}

// ============================================
// OBTENER MATERIAS EN RIESGO DE UN ESTUDIANTE
// ============================================
async function obtenerMateriasEnRiesgo(estudianteId, trimestre) {
  try {
    // Obtener todas las calificaciones del estudiante en el trimestre
    const qCalif = query(
      collection(db, 'calificaciones'),
      where('estudianteId', '==', estudianteId),
      where('trimestre', '==', trimestre)
    );
    
    const califSnapshot = await getDocs(qCalif);
    
    // Agrupar por materia
    const materiasPuntajes = {};
    
    califSnapshot.forEach(docCalif => {
      const calif = docCalif.data();
      
      if (!materiasPuntajes[calif.materia]) {
        materiasPuntajes[calif.materia] = {
          materia: calif.materia,
          puntajeTotal: 0,
          profesorId: calif.profesorId || null,
          profesorNombre: calif.profesorNombre || 'No asignado',
          actividades: []
        };
      }
      
      materiasPuntajes[calif.materia].puntajeTotal += calif.nota || 0;
      
      if (calif.actividadId) {
        materiasPuntajes[calif.materia].actividades.push({
          titulo: calif.actividadTitulo || 'Sin título',
          nota: calif.nota,
          tipo: calif.tipo
        });
      }
    });
    
    // Filtrar solo materias con promedio < 51
    const materiasEnRiesgo = [];
    
    for (const materia in materiasPuntajes) {
      const datos = materiasPuntajes[materia];
      
      // Calcular promedio de la materia
      // En el sistema boliviano 2026: SER(10) + SABER(45) + HACER(40) + AUTO(5) = 100
      const promedio = datos.puntajeTotal;
      
      if (promedio < 51 && promedio > 0) {
        const estado = obtenerEstado(promedio);
        
        // Obtener última actividad
        let ultimaActividad = null;
        if (datos.actividades.length > 0) {
          ultimaActividad = datos.actividades[datos.actividades.length - 1];
        }
        
        materiasEnRiesgo.push({
          materia: datos.materia,
          promedio: Math.round(promedio),
          estado: estado.texto,
          profesorId: datos.profesorId,
          profesorNombre: datos.profesorNombre,
          ultimaActividad: ultimaActividad?.titulo || null,
          notaUltimaActividad: ultimaActividad?.nota || null
        });
      }
    }
    
    return materiasEnRiesgo;
    
  } catch (error) {
    console.error('Error al obtener materias en riesgo:', error);
    return [];
  }
}

// ============================================
// LISTAR ALERTAS ACADÉMICAS CON FILTROS
// ============================================
export async function listarAlertasAcademicas(filtros = {}) {
  try {
    let q = query(
      collection(db, 'alertas_academicas'),
      where('gestion', '==', GESTION_ACTUAL)
    );
    
    // Aplicar filtros
    if (filtros.trimestre) {
      q = query(q, where('trimestre', '==', filtros.trimestre));
    }
    
    if (filtros.nivel) {
      q = query(q, where('nivel', '==', filtros.nivel));
    }
    
    if (filtros.curso) {
      q = query(q, where('curso', '==', filtros.curso));
    }
    
    if (filtros.paralelo) {
      q = query(q, where('paralelo', '==', filtros.paralelo));
    }
    
    if (filtros.nivelRiesgo) {
      q = query(q, where('nivelRiesgo', '==', filtros.nivelRiesgo));
    }
    
    const snapshot = await getDocs(q);
    const alertas = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    
    // Ordenar por promedio (más bajo primero)
    alertas.sort((a, b) => a.promedioGeneral - b.promedioGeneral);
    
    return alertas;
    
  } catch (error) {
    console.error('Error al listar alertas:', error);
    throw error;
  }
}

// ============================================
// OBTENER ALERTAS DE UN PROFESOR (sus materias)
// ============================================
export async function obtenerAlertasProfesor(profesorId, trimestre = 3) {
  try {
    // Obtener todas las alertas del trimestre
    const alertas = await listarAlertasAcademicas({ trimestre });
    
    // Filtrar alertas donde el profesor esté involucrado
    const alertasProfesor = alertas.filter(alerta => {
      return alerta.materiasEnRiesgo.some(materia => 
        materia.profesorId === profesorId
      );
    });
    
    return alertasProfesor;
    
  } catch (error) {
    console.error('Error al obtener alertas del profesor:', error);
    throw error;
  }
}

// ============================================
// OBTENER ESTADÍSTICAS DE ALERTAS
// ============================================
export async function obtenerEstadisticasAlertas(trimestre = 3) {
  try {
    const alertas = await listarAlertasAcademicas({ trimestre });
    
    // Obtener total de estudiantes
    const qEstudiantes = query(
      collection(db, 'estudiantes'),
      where('gestion', '==', GESTION_ACTUAL),
      where('activo', '==', true)
    );
    const estudiantesSnapshot = await getDocs(qEstudiantes);
    const totalEstudiantes = estudiantesSnapshot.size;
    
    // Estadísticas generales
    const stats = {
      totalEstudiantes,
      totalEnRiesgo: alertas.length,
      porcentajeRiesgo: ((alertas.length / totalEstudiantes) * 100).toFixed(1),
      
      // Por nivel de riesgo
      critico: alertas.filter(a => a.nivelRiesgo === 'crítico').length,
      alto: alertas.filter(a => a.nivelRiesgo === 'alto').length,
      medio: alertas.filter(a => a.nivelRiesgo === 'medio').length,
      
      // Por nivel educativo
      primaria: alertas.filter(a => a.nivel === 'Primaria').length,
      secundaria: alertas.filter(a => a.nivel === 'Secundaria').length
    };
    
    // Cursos con más riesgo
    const cursosCantidad = {};
    alertas.forEach(alerta => {
      if (!cursosCantidad[alerta.curso]) {
        cursosCantidad[alerta.curso] = 0;
      }
      cursosCantidad[alerta.curso]++;
    });
    
    stats.cursosConMasRiesgo = Object.entries(cursosCantidad)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([curso, cantidad]) => ({ curso, cantidad }));
    
    // Materias más críticas
    const materiasCantidad = {};
    alertas.forEach(alerta => {
      alerta.materiasEnRiesgo.forEach(materia => {
        if (!materiasCantidad[materia.materia]) {
          materiasCantidad[materia.materia] = 0;
        }
        materiasCantidad[materia.materia]++;
      });
    });
    
    stats.materiasMasCriticas = Object.entries(materiasCantidad)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([materia, cantidad]) => ({ materia, cantidad }));
    
    // Profesores con más estudiantes en riesgo
    const profesoresCantidad = {};
    alertas.forEach(alerta => {
      alerta.materiasEnRiesgo.forEach(materia => {
        if (!profesoresCantidad[materia.profesorNombre]) {
          profesoresCantidad[materia.profesorNombre] = 0;
        }
        profesoresCantidad[materia.profesorNombre]++;
      });
    });
    
    stats.profesoresConMasRiesgo = Object.entries(profesoresCantidad)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([profesor, cantidad]) => ({ profesor, cantidad }));
    
    return stats;
    
  } catch (error) {
    console.error('Error al obtener estadísticas:', error);
    throw error;
  }
}

// ============================================
// MARCAR ESTUDIANTE EN SEGUIMIENTO
// ============================================
export async function marcarEnSeguimiento(alertaId, enSeguimiento = true) {
  try {
    const docRef = doc(db, 'alertas_academicas', alertaId);
    await setDoc(docRef, {
      enSeguimiento,
      fechaActualizacion: new Date().toISOString()
    }, { merge: true });
    
    return { success: true };
  } catch (error) {
    console.error('Error al marcar en seguimiento:', error);
    throw error;
  }
}

// ============================================
// CREAR PLAN DE REFUERZO
// ============================================
export async function crearPlanRefuerzo(datos) {
  try {
    const plan = {
      estudianteId: datos.estudianteId,
      alertaId: datos.alertaId,
      
      materiasRefuerzo: datos.materias || [],
      profesoresInvolucrados: datos.profesores || [],
      
      acciones: datos.acciones || [],
      
      fechaInicio: datos.fechaInicio || new Date().toISOString(),
      fechaFinEstimada: datos.fechaFinEstimada || null,
      
      estado: 'activo',
      
      observaciones: datos.observaciones || '',
      
      fechaCreacion: new Date().toISOString()
    };
    
    const docRef = await addDoc(collection(db, 'planes_refuerzo'), plan);
    
    // Actualizar alerta
    await setDoc(doc(db, 'alertas_academicas', datos.alertaId), {
      planRefuerzoCreado: true,
      planRefuerzoId: docRef.id,
      fechaActualizacion: new Date().toISOString()
    }, { merge: true });
    
    return { success: true, id: docRef.id };
    
  } catch (error) {
    console.error('Error al crear plan de refuerzo:', error);
    throw error;
  }
}

// ============================================
// EXPORTAR ALERTAS A FORMATO PARA REUNIONES
// ============================================
export async function exportarAlertasParaReunion(filtros = {}) {
  try {
    const alertas = await listarAlertasAcademicas(filtros);
    
    // Formato para reunión pedagógica
    const reporte = alertas.map(alerta => ({
      'Estudiante': alerta.estudianteNombre,
      'Curso': alerta.curso,
      'Paralelo': alerta.paralelo,
      'Promedio': alerta.promedioGeneral,
      'Estado': alerta.estadoGeneral,
      'Materias en Riesgo': alerta.materiasEnRiesgo.map(m => m.materia).join(', '),
      'Profesores Involucrados': [...new Set(alerta.materiasEnRiesgo.map(m => m.profesorNombre))].join(', '),
      'Faltas': alerta.faltas,
      'Nivel Riesgo': alerta.nivelRiesgo.toUpperCase(),
      'En Seguimiento': alerta.enSeguimiento ? 'SÍ' : 'NO'
    }));
    
    return reporte;
    
  } catch (error) {
    console.error('Error al exportar alertas:', error);
    throw error;
  }
}

// ============================================
// IDENTIFICAR ESTUDIANTES SOBRESALIENTES (96-100 PUNTOS)
// ============================================
export async function identificarEstudiantesSobresalientes(trimestre = 3, filtros = {}) {
  try {
    console.log('🌟 Identificando estudiantes sobresalientes...');
    
    // Obtener todos los estudiantes activos
    let qEstudiantes = query(
      collection(db, 'estudiantes'),
      where('gestion', '==', GESTION_ACTUAL),
      where('activo', '==', true)
    );
    
    // Aplicar filtros opcionales
    if (filtros.nivel) {
      qEstudiantes = query(qEstudiantes, where('nivel', '==', filtros.nivel));
    }
    if (filtros.curso) {
      qEstudiantes = query(qEstudiantes, where('curso', '==', filtros.curso));
    }
    if (filtros.paralelo) {
      qEstudiantes = query(qEstudiantes, where('paralelo', '==', filtros.paralelo));
    }
    
    const estudiantesSnapshot = await getDocs(qEstudiantes);
    const sobresalientes = [];
    
    for (const docEstudiante of estudiantesSnapshot.docs) {
      const estudiante = { id: docEstudiante.id, ...docEstudiante.data() };
      
      // Calcular promedio del estudiante
      const promedio = await calcularPromedioTrimestral(
        estudiante.id,
        {
          colegio: estudiante.colegio,
          nivel: estudiante.nivel,
          curso: estudiante.curso,
          paralelo: estudiante.paralelo,
          trimestre: trimestre
        }
      );
      
      // Si el promedio es >= 96, es sobresaliente
      if (promedio.promedioTrimestral >= 96) {
        
        // Obtener estadísticas de asistencia
        const asistencia = await calcularEstadisticasAsistencia(estudiante.id, estudiante.colegio);
        
        // Clasificar nivel de excelencia
        let nivelExcelencia = 'excelente'; // 96-97
        let reconocimiento = 'Estudiante Destacado';
        
        if (promedio.promedioTrimestral >= 98) {
          nivelExcelencia = 'sobresaliente'; // 98-99
          reconocimiento = 'Estudiante Sobresaliente';
        }
        if (promedio.promedioTrimestral === 100) {
          nivelExcelencia = 'perfecto'; // 100
          reconocimiento = 'Estudiante con Rendimiento Perfecto';
        }
        
        sobresalientes.push({
          estudianteId: estudiante.id,
          estudiante: `${estudiante.apellidos} ${estudiante.nombres}`,
          ci: estudiante.ci,
          nivel: estudiante.nivel || 'Secundaria',
          curso: estudiante.curso,
          paralelo: estudiante.paralelo || 'A',
          trimestre,
          promedio: promedio.promedioTrimestral,
          desglose: {
            ser: promedio.ser,
            saber: promedio.saber,
            hacer: promedio.hacer,
            autoevaluacion: promedio.autoevaluacion
          },
          estadoGeneral: promedio.estado,
          asistencia: {
            porcentaje: asistencia.porcentaje,
            asistencias: asistencia.A,
            faltas: asistencia.F
          },
          nivelExcelencia,
          reconocimiento,
          observaciones: `Promedio ${promedio.promedioTrimestral}/100 - ${reconocimiento}`,
          fechaIdentificacion: new Date().toISOString()
        });
      }
    }
    
    console.log(`🌟 ${sobresalientes.length} estudiantes sobresalientes identificados`);
    return sobresalientes;
    
  } catch (error) {
    console.error('Error al identificar estudiantes sobresalientes:', error);
    throw error;
  }
}

// ============================================
// GUARDAR RECONOCIMIENTOS EN FIRESTORE
// ============================================
export async function guardarReconocimientos(trimestre = 3) {
  try {
    const sobresalientes = await identificarEstudiantesSobresalientes(trimestre);
    
    for (const estudiante of sobresalientes) {
      const reconocimientoId = `${estudiante.estudianteId}_reconocimiento_T${trimestre}`;
      
      await setDoc(doc(db, 'reconocimientos', reconocimientoId), {
        ...estudiante,
        gestion: GESTION_ACTUAL,
        fechaCreacion: new Date().toISOString()
      });
    }
    
    console.log(`✅ ${sobresalientes.length} reconocimientos guardados`);
    return sobresalientes;
    
  } catch (error) {
    console.error('Error al guardar reconocimientos:', error);
    throw error;
  }
}

// ============================================
// OBTENER ESTADÍSTICAS DE ESTUDIANTES SOBRESALIENTES
// ============================================
export async function obtenerEstadisticasSobresalientes(trimestre = 3) {
  try {
    const sobresalientes = await identificarEstudiantesSobresalientes(trimestre);
    
    // Estadísticas por nivel de excelencia
    const porNivel = {
      perfecto: sobresalientes.filter(e => e.nivelExcelencia === 'perfecto').length,
      sobresaliente: sobresalientes.filter(e => e.nivelExcelencia === 'sobresaliente').length,
      excelente: sobresalientes.filter(e => e.nivelExcelencia === 'excelente').length
    };
    
    // Estadísticas por curso
    const porCurso = {};
    sobresalientes.forEach(e => {
      const curso = e.curso;
      if (!porCurso[curso]) porCurso[curso] = 0;
      porCurso[curso]++;
    });
    
    // Estadísticas por nivel educativo
    const porNivelEducativo = {};
    sobresalientes.forEach(e => {
      const nivel = e.nivel;
      if (!porNivelEducativo[nivel]) porNivelEducativo[nivel] = 0;
      porNivelEducativo[nivel]++;
    });
    
    // Promedio general de sobresalientes
    const promedioGeneral = sobresalientes.length > 0
      ? Math.round(sobresalientes.reduce((sum, e) => sum + e.promedio, 0) / sobresalientes.length)
      : 0;
    
    return {
      total: sobresalientes.length,
      porNivel,
      porCurso,
      porNivelEducativo,
      promedioGeneral,
      lista: sobresalientes.sort((a, b) => b.promedio - a.promedio) // Ordenar de mayor a menor
    };
    
  } catch (error) {
    console.error('Error al obtener estadísticas:', error);
    throw error;
  }
}

// ============================================
// EXPORTAR REPORTE DE ESTUDIANTES SOBRESALIENTES
// ============================================
export async function exportarReporteSobresalientes(filtros = {}) {
  try {
    const trimestre = filtros.trimestre || 3;
    const sobresalientes = await identificarEstudiantesSobresalientes(trimestre, filtros);
    
    // Formatear para Excel/PDF
    const reporte = sobresalientes.map(est => ({
      'Posición': sobresalientes.indexOf(est) + 1,
      'Apellidos y Nombres': est.estudiante,
      'CI': est.ci,
      'Nivel': est.nivel,
      'Curso': est.curso,
      'Paralelo': est.paralelo,
      'Promedio': est.promedio,
      'SER': est.desglose.ser,
      'SABER': est.desglose.saber,
      'HACER': est.desglose.hacer,
      'AUTO': est.desglose.autoevaluacion,
      'Asistencia %': `${est.asistencia.porcentaje}%`,
      'Faltas': est.asistencia.faltas,
      'Reconocimiento': est.reconocimiento,
      'Estado': est.estadoGeneral
    }));
    
    return reporte;
    
  } catch (error) {
    console.error('Error al exportar reporte de sobresalientes:', error);
    throw error;
  }
}

console.log('✅ Módulo de alertas académicas cargado');
