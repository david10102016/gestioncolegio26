// ============================================
// EXPORTAR A EXCEL
// ============================================

import { listarEstudiantes } from '../admin/crud-estudiantes.js';
import { calcularPromedioTrimestral } from '../admin/calificaciones.js';
import { calcularEstadisticasAsistencia } from '../admin/asistencia.js';

// ============================================
// EXPORTAR PLANILLA COMPLETA
// ============================================
// EXPORTAR PLANILLA COMPLETA (OPTIMIZADO)
// ============================================
export async function exportarPlanillaExcel(filtros = {}) {
  try {
    const { colegio, nivel, curso, paralelo, trimestre = 3 } = filtros;
    console.time('exportarPlanillaCompleta'); // Medir velocidad
    
    const estudiantes = await listarEstudiantes(colegio);
    // Filtrar por nivel/curso/paralelo
    const estudiantesFiltrados = estudiantes.filter(est => 
      est.nivel === nivel && est.curso === curso && est.paralelo === paralelo
    );
    
    const datos = [];
    datos.push([
      'Nº',
      'APELLIDOS Y NOMBRES',
      'CI',
      'RUDE',
      'NIVEL',
      'CURSO',
      'PARALELO',
      'ESPECIALIDAD',
      'SER /10',
      'SABER /45',
      'HACER /40',
      'AUTOEVALUACIÓN /5',
      'PROMEDIO TRIMESTRAL',
      'ASISTENCIAS',
      'FALTAS',
      'RETRASOS',
      'LICENCIAS',
      '% ASISTENCIA'
    ]);

    // OPTIMIZACIÓN: Consultas paralelas para notas y asistencias
    const promesasDatos = estudiantesFiltrados.map(est => 
      Promise.allSettled([
        calcularPromedioTrimestral(est.id, {
          colegio: est.colegio,
          nivel: est.nivel,
          curso: est.curso,
          paralelo: est.paralelo,
          trimestre: trimestre
        }),
        calcularEstadisticasAsistencia(est.id, trimestre)
      ])
    );
    
    const resultados = await Promise.all(promesasDatos);

    // Procesar resultados
    estudiantesFiltrados.forEach((est, index) => {
      const [resultadoPromedio, resultadoAsistencia] = resultados[index];
      
      const promedio = resultadoPromedio.status === 'fulfilled' ? resultadoPromedio.value : {
        ser: 0, saber: 0, hacer: 0, autoevaluacion: 0, promedioTrimestral: 0
      };
      
      const asistencia = resultadoAsistencia.status === 'fulfilled' ? resultadoAsistencia.value : {
        A: 0, F: 0, R: 0, L: 0, total: 0, porcentaje: 0
      };

      datos.push([
        index + 1,
        `${est.apellidos} ${est.nombres}`,
        est.ci || '',
        est.rude || '',
        est.nivel || '',
        est.curso || '',
        est.paralelo || '',
        est.especialidad || '-',
        promedio.ser,
        promedio.saber,
        promedio.hacer,
        promedio.autoevaluacion,
        promedio.promedioTrimestral,
        asistencia.A,
        asistencia.F,
        asistencia.R,
        asistencia.L,
        `${asistencia.porcentaje}%`
      ]);
    });

    // Crear libro de Excel
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(datos);

    // Ajustar anchos de columna
    ws['!cols'] = [
      { wch: 5 },  // Nº
      { wch: 30 }, // Nombre
      { wch: 12 }, // CI
      { wch: 12 }, // RUDE
      { wch: 10 }, // NIVEL
      { wch: 12 }, // CURSO
      { wch: 10 }, // PARALELO
      { wch: 20 }, // ESPECIALIDAD
      { wch: 8 },  // SER
      { wch: 10 }, // SABER
      { wch: 10 }, // HACER
      { wch: 15 }, // AUTOEVALUACIÓN
      { wch: 18 }, // PROMEDIO
      { wch: 12 }, // ASISTENCIAS
      { wch: 8 },  // FALTAS
      { wch: 10 }, // RETRASOS
      { wch: 10 }, // LICENCIAS
      { wch: 12 }  // % ASISTENCIA
    ];

    XLSX.utils.book_append_sheet(wb, ws, `Trimestre ${trimestre}`);

    // Descargar archivo con nivel/curso/paralelo en nombre
    const { obtenerNombreCurso } = await import('../config/configuracion-educativa.js');
    const nombreNivel = nivel === 'primaria' ? 'Primaria' : 'Secundaria';
    const nombreCurso = obtenerNombreCurso(curso).replace(/ /g, '_');
    const nombreArchivo = `${colegio.replace(/ /g, '_')}_${nombreNivel}_${nombreCurso}_${paralelo}_T${trimestre}_${new Date().toISOString().split('T')[0]}.xlsx`;
    XLSX.writeFile(wb, nombreArchivo);

    console.timeEnd('exportarPlanillaCompleta');
    return { success: true, archivo: nombreArchivo };

  } catch (error) {
    console.error('Error al exportar Excel:', error);
    throw error;
  }
}

// ============================================
// EXPORTAR LISTA SIMPLE DE ESTUDIANTES
// ============================================
export async function exportarListaEstudiantes(colegio) {
  try {
    const estudiantes = await listarEstudiantes(colegio);
    
    const datos = [];
    datos.push(['Nº', 'APELLIDOS Y NOMBRES', 'CI', 'RUDE', 'TELÉFONO', 'NIVEL', 'CURSO', 'PARALELO', 'ESPECIALIDAD']);

    estudiantes.forEach((est, index) => {
      datos.push([
        index + 1,
        `${est.apellidos} ${est.nombres}`,
        est.ci || '',
        est.rude || '',
        est.telefono || '',
        est.nivel || '',
        est.curso || '',
        est.paralelo || '',
        est.especialidad || '-'
      ]);
    });

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(datos);

    ws['!cols'] = [
      { wch: 5 },  // Nº
      { wch: 30 }, // APELLIDOS Y NOMBRES
      { wch: 12 }, // CI
      { wch: 12 }, // RUDE
      { wch: 15 }, // TELÉFONO
      { wch: 10 }, // NIVEL
      { wch: 12 }, // CURSO
      { wch: 10 }, // PARALELO
      { wch: 20 }  // ESPECIALIDAD
    ];

    XLSX.utils.book_append_sheet(wb, ws, 'Estudiantes');

    const nombreArchivo = `Lista_${colegio.replace(/ /g, '_')}_${new Date().toISOString().split('T')[0]}.xlsx`;
    XLSX.writeFile(wb, nombreArchivo);

    return { success: true };

  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
}

// ============================================
// EXPORTAR REPORTE DE ASISTENCIA
// ============================================
// EXPORTAR REPORTE DE ASISTENCIA (OPTIMIZADO SEGURO)
// ============================================
export async function exportarReporteAsistencia(colegio, trimestre = 3) {
  try {
    console.time('exportarAsistencia'); // Para medir mejora
    
    const estudiantes = await listarEstudiantes(colegio);
    
    const datos = [];
    datos.push([
      'Nº',
      'APELLIDOS Y NOMBRES',
      'ASISTENCIAS',
      'FALTAS',
      'RETRASOS',
      'LICENCIAS',
      'TOTAL DÍAS',
      '% ASISTENCIA',
      'ESTADO'
    ]);

    // OPTIMIZACIÓN: Consultas paralelas en lugar de secuenciales
    const promesasAsistencias = estudiantes.map(est => 
      calcularEstadisticasAsistencia(est.id, trimestre)
    );
    
    const resultadosAsistencias = await Promise.all(promesasAsistencias);

    // Procesar resultados
    estudiantes.forEach((est, index) => {
      const asistencia = resultadosAsistencias[index];
      
      datos.push([
        index + 1,
        `${est.apellidos} ${est.nombres}`,
        asistencia.A,
        asistencia.F,
        asistencia.R,
        asistencia.L,
        asistencia.total,
        `${asistencia.porcentaje}%`,
        asistencia.nivel
      ]);
    });

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(datos);

    ws['!cols'] = [
      { wch: 5 }, { wch: 35 }, { wch: 12 }, { wch: 8 },
      { wch: 10 }, { wch: 10 }, { wch: 12 }, { wch: 15 }, { wch: 10 }
    ];

    XLSX.utils.book_append_sheet(wb, ws, 'Asistencia');
    const nombreArchivo = `Asistencia_${colegio.replace(/ /g, '_')}_T${trimestre}_${new Date().toISOString().split('T')[0]}.xlsx`;
    XLSX.writeFile(wb, nombreArchivo);

    console.timeEnd('exportarAsistencia');
    return { success: true };

  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
}