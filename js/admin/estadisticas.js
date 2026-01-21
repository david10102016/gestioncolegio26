// ============================================
// ESTADÍSTICAS Y DASHBOARD
// ============================================

import { db } from '../config/firebase-config.js';
import { listarEstudiantes } from './crud-estudiantes.js';
import { calcularPromedioTrimestral } from './calificaciones.js';
import { calcularEstadisticasAsistencia } from './asistencia.js';
import { obtenerEstado } from '../utils/calculos.js';

// ============================================
// OBTENER ESTADÍSTICAS GENERALES (✅ CORREGIDO)
// ============================================
export async function obtenerEstadisticasGenerales(colegio = null, trimestre = 3) {
  try {
    const estudiantes = await listarEstudiantes(colegio);

    const stats = {
      totalEstudiantes: estudiantes.length,
      estudiantesCompletos: 0,
      estudiantesIncompletos: 0,
      promedioGeneral: 0,
      aprobados: 0,
      reprobados: 0,
      conProblemasAsistencia: 0
    };

    let sumaPromedios = 0;
    let estudiantesConNota = 0;

    for (const est of estudiantes) {
      // Verificar datos completos
      if (est.ci && est.rude && est.telefono) {
        stats.estudiantesCompletos++;
      } else {
        stats.estudiantesIncompletos++;
      }

      // Calcular promedio DEL TRIMESTRE ESPECÍFICO
      if (est.colegio) {
        try {
          const promedio = await calcularPromedioTrimestral(est.id, {
            colegio: est.colegio,
            nivel: est.nivel,
            curso: est.curso,
            paralelo: est.paralelo,
            trimestre: trimestre
          });
          
          if (promedio.promedioTrimestral > 0) {
            sumaPromedios += promedio.promedioTrimestral;
            estudiantesConNota++;

            const estado = obtenerEstado(promedio.promedioTrimestral);
            if (estado.texto.includes('Promovido')) {
              stats.aprobados++;
            } else {
              stats.reprobados++;
            }
          }
        } catch (error) {
          console.log(`Sin notas para ${est.nombres}`);
        }
      }

      // Verificar asistencia (SIN filtro de trimestre - es acumulativa)
      try {
        const asistencia = await calcularEstadisticasAsistencia(est.id);
        if (asistencia.F >= 3) {
          stats.conProblemasAsistencia++;
        }
      } catch (error) {
        console.log(`Sin asistencia para ${est.nombres}`);
      }
    }

    stats.promedioGeneral = estudiantesConNota > 0 
      ? Math.round(sumaPromedios / estudiantesConNota) 
      : 0;

    return stats;

  } catch (error) {
    console.error('Error al obtener estadísticas:', error);
    throw error;
  }
}

// ============================================
// OBTENER TOP ESTUDIANTES (✅ CORREGIDO)
// ============================================
export async function obtenerTopEstudiantes(colegio, trimestre = 3, limite = 10) {
  try {
    const estudiantes = await listarEstudiantes(colegio);
    const estudiantesConPromedio = [];

    for (const est of estudiantes) {
      try {
        const promedio = await calcularPromedioTrimestral(est.id, {
          colegio: est.colegio,
          nivel: est.nivel,
          curso: est.curso,
          paralelo: est.paralelo,
          trimestre: trimestre
        });
        
        if (promedio.promedioTrimestral > 0) {
          estudiantesConPromedio.push({
            ...est,
            promedio: promedio.promedioTrimestral,
            rango: promedio.rango
          });
        }
      } catch (error) {
        console.log(`Sin notas: ${est.nombres}`);
      }
    }

    // Ordenar por promedio descendente
    estudiantesConPromedio.sort((a, b) => b.promedio - a.promedio);

    return estudiantesConPromedio.slice(0, limite);

  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
}

// ============================================
// OBTENER ESTUDIANTES EN RIESGO (✅ CORREGIDO)
// ============================================
export async function obtenerEstudiantesEnRiesgo(colegio, trimestre = 3) {
  try {
    const estudiantes = await listarEstudiantes(colegio);
    const enRiesgo = [];

    for (const est of estudiantes) {
      try {
        const promedio = await calcularPromedioTrimestral(est.id, {
          colegio: est.colegio,
          nivel: est.nivel,
          curso: est.curso,
          paralelo: est.paralelo,
          trimestre: trimestre
        });
        const asistencia = await calcularEstadisticasAsistencia(est.id);

        let motivo = '';
        if (promedio.promedioTrimestral < 51) {
          motivo = 'Bajo rendimiento';
        } else if (asistencia.F >= 3) {
          motivo = 'Muchas faltas';
        } else if (promedio.autoevaluacion < 3) {
          motivo = 'Autoevaluación baja';
        }

        // En riesgo si: promedio < 51 O más de 3 faltas O auto <3
        if (promedio.promedioTrimestral < 51 || asistencia.F >= 3 || promedio.autoevaluacion < 3) {
          enRiesgo.push({
            ...est,
            promedio: promedio.promedioTrimestral,
            faltas: asistencia.F,
            auto: promedio.autoevaluacion,
            motivo
          });
        }
      } catch (error) {
        console.log(`Sin datos: ${est.nombres}`);
      }
    }

    return enRiesgo;

  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
}

// ============================================
// COMPARAR COLEGIOS (✅ CORREGIDO)
// ============================================
export async function compararColegios(trimestre = 3) {
  try {
    const colegios = [
      'Colegio 1',
    ];

    const comparacion = [];

    for (const col of colegios) {
      const stats = await obtenerEstadisticasGenerales(col, trimestre);
      comparacion.push({
        colegio: col,
        ...stats
      });
    }

    return comparacion;

  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
}