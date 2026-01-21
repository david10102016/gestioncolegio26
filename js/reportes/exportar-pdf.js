// ============================================
// EXPORTAR A PDF
// ============================================

import { listarEstudiantes } from '../admin/crud-estudiantes.js';
import { calcularPromedioTrimestral } from '../admin/calificaciones.js';
import { calcularEstadisticasAsistencia } from '../admin/asistencia.js';

// ============================================
// GENERAR BOLETÍN INDIVIDUAL
// ============================================
export async function generarBoletinPDF(estudianteId, trimestre = 3) {
  try {
    const { obtenerEstudiante } = await import('../admin/crud-estudiantes.js');
    const estudiante = await obtenerEstudiante(estudianteId);
    const promedio = await calcularPromedioTrimestral(estudianteId, {
      colegio: estudiante.colegio,
      nivel: estudiante.nivel,
      curso: estudiante.curso,
      paralelo: estudiante.paralelo,
      trimestre: trimestre
    });
    const asistencia = await calcularEstadisticasAsistencia(estudianteId, trimestre); // ← AGREGADO trimestre

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    // Encabezado
    doc.setFontSize(18);
    doc.setFont(undefined, 'bold');
    doc.text('BOLETÍN DE CALIFICACIONES', 105, 20, { align: 'center' });

    doc.setFontSize(14);
    doc.text(`TRIMESTRE ${trimestre}`, 105, 30, { align: 'center' });

    // Información del estudiante
    doc.setFontSize(11);
    doc.setFont(undefined, 'normal');
    doc.text(`Estudiante: ${estudiante.nombres} ${estudiante.apellidos}`, 20, 45);
    doc.text(`CI: ${estudiante.ci || 'N/A'}`, 20, 52);
    doc.text(`RUDE: ${estudiante.rude || 'N/A'}`, 20, 59);
    doc.text(`Colegio: ${estudiante.colegio}`, 20, 66);
    
    // ✅ Mostrar Nivel - Curso - Paralelo
    const { obtenerNombreCurso } = await import('../config/configuracion-educativa.js');
    const nombreNivel = estudiante.nivel === 'primaria' ? 'Primaria' : 'Secundaria';
    const nombreCurso = obtenerNombreCurso(estudiante.curso);
    doc.text(`Curso: ${nombreNivel} - ${nombreCurso} - Paralelo ${estudiante.paralelo}`, 20, 73);
    
    // ✅ Mostrar Especialidad si existe
    if (estudiante.especialidad) {
      doc.text(`Especialidad: ${estudiante.especialidad}`, 20, 80);
      doc.line(20, 85, 190, 85);
      var yInicio = 93;
    } else {
      doc.line(20, 78, 190, 78);
      var yInicio = 86;
    }

    // Calificaciones
    doc.setFontSize(12);
    doc.setFont(undefined, 'bold');
    doc.text('CALIFICACIONES:', 20, yInicio);

    doc.setFont(undefined, 'normal');
    let y = yInicio + 10;

    doc.text(`SER (Valores y actitudes):`, 25, y);
    doc.text(`${promedio.ser} / 10`, 150, y);
    y += 10;

    doc.text(`SABER (Conocimiento teórico):`, 25, y);
    doc.text(`${promedio.saber} / 45`, 150, y);
    y += 10;

    doc.text(`HACER (Práctica):`, 25, y);
    doc.text(`${promedio.hacer} / 40`, 150, y);
    y += 10;

    doc.text(`AUTOEVALUACIÓN:`, 25, y);
    doc.text(`${promedio.autoevaluacion} / 5`, 150, y);
    y += 15;

    // Promedio final
    doc.setFontSize(14);
    doc.setFont(undefined, 'bold');
    doc.text(`PROMEDIO TRIMESTRAL:`, 25, y);
    doc.text(`${promedio.promedioTrimestral} / 100`, 150, y);
    
    doc.text(`ESTADO: ${promedio.estado}`, 25, y + 10);

    // Asistencia
    y += 25;
    doc.line(20, y, 190, y);
    y += 10;

    doc.setFontSize(12);
    doc.text('ASISTENCIA:', 20, y);
    y += 10;

    doc.setFont(undefined, 'normal');
    doc.text(`Asistencias: ${asistencia.A}`, 25, y);
    doc.text(`Faltas: ${asistencia.F}`, 80, y);
    doc.text(`Retrasos: ${asistencia.R}`, 130, y);
    y += 7;
    doc.text(`Licencias: ${asistencia.L}`, 25, y);
    doc.text(`Porcentaje: ${asistencia.porcentaje}%`, 80, y);

    // Pie de página
    doc.setFontSize(10);
    doc.text(`Generado: ${new Date().toLocaleDateString('es-BO')}`, 20, 280);
    doc.text('Profesor: JOEL ENRIQUE LICERAS PANIAGUA', 20, 287);

    // Descargar
    const nombreArchivo = `Boletin_${estudiante.apellidos}_${estudiante.nombres}_T${trimestre}.pdf`;
    doc.save(nombreArchivo);

    return { success: true };

  } catch (error) {
    console.error('Error al generar PDF:', error);
    throw error;
  }
}

// ============================================
// GENERAR ACTA CONSOLIDADA
// ============================================

// ============================================
// GENERAR ACTA CONSOLIDADA (OPTIMIZADO)
// ============================================
export async function generarActaPDF(filtros = {}) {
  try {
    const { colegio, nivel, curso, paralelo, trimestre = 3 } = filtros;
    console.time('generarActaPDF'); // Medir velocidad
    
    const estudiantes = await listarEstudiantes(colegio);
    // Filtrar por nivel/curso/paralelo
    const estudiantesFiltrados = estudiantes.filter(est => 
      est.nivel === nivel && est.curso === curso && est.paralelo === paralelo
    );

    // OPTIMIZACIÓN: Consultas paralelas para todos los promedios
    const promesasPromedios = estudiantesFiltrados.map(est => 
      calcularPromedioTrimestral(est.id, {
        colegio: est.colegio,
        nivel: est.nivel,
        curso: est.curso,
        paralelo: est.paralelo,
        trimestre: trimestre
      }).catch(error => ({
          ser: 0, saber: 0, hacer: 0, autoevaluacion: 0, 
          promedioTrimestral: 0, estado: 'Sin notas'
        }))
    );
    
    const promedios = await Promise.all(promesasPromedios);

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF('landscape'); // Formato horizontal

    // Encabezado
    doc.setFontSize(16);
    doc.setFont(undefined, 'bold');
    doc.text('ACTA DE CALIFICACIONES', 148, 15, { align: 'center' });
    
    doc.setFontSize(12);
    doc.text(`${colegio} - TRIMESTRE ${trimestre}`, 148, 23, { align: 'center' });

    // ✅ Mostrar Nivel - Curso - Paralelo
    const { obtenerNombreCurso } = await import('../config/configuracion-educativa.js');
    const nombreNivel = nivel === 'primaria' ? 'Primaria' : 'Secundaria';
    const nombreCurso = obtenerNombreCurso(curso);
    doc.setFontSize(10);
    doc.setFont(undefined, 'normal');
    doc.text(`${nombreNivel} - ${nombreCurso} - Paralelo ${paralelo}`, 148, 30, { align: 'center' });

    // Tabla de calificaciones
    let y = 40;
    const lineHeight = 7;

    // Encabezados de tabla
    doc.setFont(undefined, 'bold');
    doc.setFontSize(8);
    doc.text('Nº', 10, y);
    doc.text('APELLIDOS Y NOMBRES', 20, y);
    doc.text('SER', 110, y);
    doc.text('SABER', 125, y);
    doc.text('HACER', 145, y);
    doc.text('AUTO', 165, y);
    doc.text('PROM', 180, y);
    doc.text('ESTADO', 200, y);

    y += lineHeight;
    doc.line(10, y - 2, 280, y - 2);

    // Datos (PROCESAMIENTO EN MEMORIA - RÁPIDO)
    doc.setFont(undefined, 'normal');

    estudiantesFiltrados.forEach((est, index) => {
      if (y > 190) { // Nueva página si se llena
        doc.addPage('landscape');
        y = 20;
      }

      const promedio = promedios[index];

      doc.text((index + 1).toString(), 10, y);
      doc.text(`${est.apellidos} ${est.nombres}`.substring(0, 35), 20, y);
      doc.text(promedio.ser.toString(), 112, y);
      doc.text(promedio.saber.toString(), 127, y);
      doc.text(promedio.hacer.toString(), 147, y);
      doc.text(promedio.autoevaluacion.toString(), 167, y);
      doc.text(promedio.promedioTrimestral.toString(), 182, y);
      doc.text(promedio.estado, 202, y);

      y += lineHeight;
    });

    // Firmas
    y += 20;
    if (y > 180) {
      doc.addPage('landscape');
      y = 20;
    }

    doc.line(40, y, 100, y);
    doc.line(200, y, 260, y);
    
    doc.text('Profesor', 55, y + 5);
    doc.text('Director', 215, y + 5);

    // Descargar con nivel/curso/paralelo en nombre
    const nombreArchivo = `Acta_${colegio.replace(/ /g, '_')}_${nombreNivel}_${nombreCurso.replace(/ /g, '_')}_${paralelo}_T${trimestre}.pdf`;
    doc.save(nombreArchivo);

    console.timeEnd('generarActaPDF');
    return { success: true };

  } catch (error) {
    console.error('Error al generar acta:', error);
    throw error;
  }
}

// ============================================
// GENERAR PDF DE SEGUIMIENTO PEDAGÓGICO
// ============================================
export async function generarSeguimientoPDF(estudianteId, diasRecientes = 30) {
  try {
    const { obtenerEstudiante } = await import('../admin/crud-estudiantes.js');
    const { obtenerHistorialEstudiante, calcularPromediosIndicadores, INDICADORES } = await import('../admin/seguimiento-pedagogico.js');
    const { obtenerNombreCurso } = await import('../config/configuracion-educativa.js');
    
    // Obtener datos
    const estudiante = await obtenerEstudiante(estudianteId);
    const historial = await obtenerHistorialEstudiante(estudianteId, { dias: diasRecientes });
    const promedios = await calcularPromediosIndicadores(estudianteId, diasRecientes);
    
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    let yPos = 20;
    
    // ENCABEZADO
    doc.setFillColor(37, 99, 235);
    doc.rect(0, 0, 210, 15, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.setFont(undefined, 'bold');
    doc.text('SEGUIMIENTO PEDAGÓGICO', 105, 10, { align: 'center' });
    
    yPos = 25;
    
    // INFORMACIÓN DEL ESTUDIANTE
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(15, yPos, 180, 35, 2, 2, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(15, yPos, 180, 35, 2, 2, 'S');
    
    doc.setTextColor(37, 99, 235);
    doc.setFontSize(14);
    doc.setFont(undefined, 'bold');
    doc.text('Información del Estudiante', 20, yPos + 7);
    
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(10);
    doc.setFont(undefined, 'normal');
    
    const nombreCompleto = `${estudiante.apellidos} ${estudiante.nombres}`;
    const nombreNivel = estudiante.nivel === 'primaria' ? 'Primaria' : 'Secundaria';
    const nombreCurso = obtenerNombreCurso(estudiante.curso);
    
    doc.text(`Estudiante: ${nombreCompleto}`, 20, yPos + 15);
    doc.text(`CI: ${estudiante.ci || 'N/A'}`, 20, yPos + 22);
    doc.text(`Curso: ${nombreNivel} - ${nombreCurso} - Paralelo ${estudiante.paralelo}`, 20, yPos + 29);
    
    doc.text(`Colegio: ${estudiante.colegio}`, 110, yPos + 15);
    doc.text(`Período: Últimos ${diasRecientes} días`, 110, yPos + 22);
    doc.text(`Fecha: ${new Date().toLocaleDateString('es-BO')}`, 110, yPos + 29);
    
    yPos += 45;
    
    // ESTADÍSTICAS GENERALES
    doc.setFontSize(12);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(37, 99, 235);
    doc.text('Estadísticas Generales', 15, yPos);
    doc.setDrawColor(226, 232, 240);
    doc.line(15, yPos + 2, 195, yPos + 2);
    
    yPos += 10;
    
    const totalRegistros = historial.length;
    const incidentes = historial.filter(r => r.evento === 'incidente').length;
    const logros = historial.filter(r => r.evento === 'logro_destacado').length;
    
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(15, yPos, 55, 25, 2, 2, 'F');
    doc.roundedRect(75, yPos, 55, 25, 2, 2, 'F');
    doc.roundedRect(135, yPos, 55, 25, 2, 2, 'F');
    
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(15, yPos, 55, 25, 2, 2, 'S');
    doc.roundedRect(75, yPos, 55, 25, 2, 2, 'S');
    doc.roundedRect(135, yPos, 55, 25, 2, 2, 'S');
    
    doc.setFontSize(20);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(37, 99, 235);
    doc.text(String(totalRegistros), 42.5, yPos + 13, { align: 'center' });
    doc.text(String(logros), 102.5, yPos + 13, { align: 'center' });
    doc.text(String(incidentes), 162.5, yPos + 13, { align: 'center' });
    
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.setFont(undefined, 'normal');
    doc.text('TOTAL REGISTROS', 42.5, yPos + 20, { align: 'center' });
    doc.text('LOGROS DESTACADOS', 102.5, yPos + 20, { align: 'center' });
    doc.text('INCIDENTES', 162.5, yPos + 20, { align: 'center' });
    
    yPos += 35;
    
    // PROMEDIOS DE INDICADORES
    doc.setFontSize(12);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(37, 99, 235);
    doc.text('Promedio de Indicadores', 15, yPos);
    doc.setDrawColor(226, 232, 240);
    doc.line(15, yPos + 2, 195, yPos + 2);
    
    yPos += 8;
    
    let col = 0;
    let row = 0;
    const colWidth = 90;
    const rowHeight = 20;
    
    Object.keys(INDICADORES).forEach((key, index) => {
      const indicador = INDICADORES[key];
      const promedio = promedios[key] || 0;
      
      const xPos = 15 + (col * colWidth);
      const yPosIndicador = yPos + (row * rowHeight);
      
      let nivelTexto = 'Sin datos';
      let colorFondo = [226, 232, 240];
      let colorTexto = [100, 116, 139];
      
      if (promedio > 0) {
        if (promedio >= 3.5) {
          nivelTexto = 'Destacado';
          colorFondo = [219, 234, 254];
          colorTexto = [37, 99, 235];
        } else if (promedio >= 2.5) {
          nivelTexto = 'Esperado';
          colorFondo = [209, 250, 229];
          colorTexto = [5, 150, 105];
        } else if (promedio >= 1.5) {
          nivelTexto = 'En desarrollo';
          colorFondo = [254, 243, 199];
          colorTexto = [217, 119, 6];
        } else {
          nivelTexto = 'Emergente';
          colorFondo = [254, 226, 226];
          colorTexto = [239, 68, 68];
        }
      }
      
      doc.setFillColor(...colorFondo);
      doc.roundedRect(xPos, yPosIndicador, colWidth - 5, 15, 2, 2, 'F');
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(xPos, yPosIndicador, colWidth - 5, 15, 2, 2, 'S');
      
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      doc.setFont(undefined, 'normal');
      doc.text(`${indicador.emoji} ${indicador.nombre}`, xPos + 3, yPosIndicador + 6);
      
      doc.setFontSize(12);
      doc.setFont(undefined, 'bold');
      doc.setTextColor(...colorTexto);
      const valorTexto = promedio > 0 ? promedio.toFixed(1) : '-';
      doc.text(valorTexto, xPos + colWidth - 25, yPosIndicador + 10, { align: 'center' });
      
      col++;
      if (col >= 2) {
        col = 0;
        row++;
      }
    });
    
    yPos += (Math.ceil(Object.keys(INDICADORES).length / 2) * rowHeight) + 10;
    
    // HISTORIAL
    if (yPos > 240) {
      doc.addPage();
      yPos = 20;
    }
    
    doc.setFontSize(12);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(37, 99, 235);
    doc.text('Historial de Observaciones', 15, yPos);
    doc.setDrawColor(226, 232, 240);
    doc.line(15, yPos + 2, 195, yPos + 2);
    
    yPos += 10;
    
    if (historial.length === 0) {
      doc.setFontSize(10);
      doc.setTextColor(100, 116, 139);
      doc.setFont(undefined, 'italic');
      doc.text('No hay registros de seguimiento en el período seleccionado.', 15, yPos);
    } else {
      doc.setFontSize(9);
      doc.setFont(undefined, 'bold');
      doc.setTextColor(255, 255, 255);
      doc.setFillColor(37, 99, 235);
      
      doc.rect(15, yPos, 25, 8, 'F');
      doc.rect(40, yPos, 40, 8, 'F');
      doc.rect(80, yPos, 115, 8, 'F');
      
      doc.text('FECHA', 27.5, yPos + 5.5, { align: 'center' });
      doc.text('EVENTO', 60, yPos + 5.5, { align: 'center' });
      doc.text('OBSERVACIÓN', 137.5, yPos + 5.5, { align: 'center' });
      
      yPos += 8;
      
      const registrosLimitados = historial.slice(0, 10);
      
      registrosLimitados.forEach((registro, index) => {
        if (yPos > 270) {
          doc.addPage();
          yPos = 20;
          
          doc.setFontSize(9);
          doc.setFont(undefined, 'bold');
          doc.setTextColor(255, 255, 255);
          doc.setFillColor(37, 99, 235);
          
          doc.rect(15, yPos, 25, 8, 'F');
          doc.rect(40, yPos, 40, 8, 'F');
          doc.rect(80, yPos, 115, 8, 'F');
          
          doc.text('FECHA', 27.5, yPos + 5.5, { align: 'center' });
          doc.text('EVENTO', 60, yPos + 5.5, { align: 'center' });
          doc.text('OBSERVACIÓN', 137.5, yPos + 5.5, { align: 'center' });
          
          yPos += 8;
        }
        
        const alturaFila = Math.max(8, Math.ceil(registro.observacion.length / 80) * 4 + 4);
        
        if (index % 2 === 0) {
          doc.setFillColor(248, 250, 252);
          doc.rect(15, yPos, 180, alturaFila, 'F');
        }
        
        doc.setDrawColor(226, 232, 240);
        doc.rect(15, yPos, 25, alturaFila, 'S');
        doc.rect(40, yPos, 40, alturaFila, 'S');
        doc.rect(80, yPos, 115, alturaFila, 'S');
        
        doc.setFont(undefined, 'normal');
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(8);
        
        doc.text(new Date(registro.fecha).toLocaleDateString('es-BO'), 27.5, yPos + 5, { align: 'center' });
        
        let eventoTexto = registro.evento.replace(/_/g, ' ').toUpperCase();
        let eventoColor = [100, 116, 139];
        
        switch(registro.evento) {
          case 'clase_regular': eventoColor = [3, 105, 161]; break;
          case 'incidente': eventoColor = [220, 38, 38]; break;
          case 'logro_destacado': eventoColor = [5, 150, 105]; break;
          case 'alerta': eventoColor = [217, 119, 6]; break;
        }
        
        doc.setTextColor(...eventoColor);
        doc.setFont(undefined, 'bold');
        doc.text(eventoTexto, 60, yPos + 5, { align: 'center' });
        
        doc.setTextColor(0, 0, 0);
        doc.setFont(undefined, 'normal');
        const observacionLineas = doc.splitTextToSize(registro.observacion, 110);
        doc.text(observacionLineas, 82, yPos + 4);
        
        yPos += alturaFila;
      });
      
      if (historial.length > 10) {
        yPos += 5;
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.setFont(undefined, 'italic');
        doc.text(`* Mostrando los 10 registros más recientes de ${historial.length} totales.`, 15, yPos);
      }
    }
    
    // PIE DE PÁGINA
    const numPages = doc.internal.getNumberOfPages();
    for (let i = 1; i <= numPages; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.setFont(undefined, 'normal');
      doc.text(
        `Reporte generado: ${new Date().toLocaleString('es-BO')} | Página ${i} de ${numPages}`,
        105,
        290,
        { align: 'center' }
      );
    }
    
    const nombreArchivo = `Seguimiento_${estudiante.apellidos}_${estudiante.nombres}_${new Date().toISOString().split('T')[0]}.pdf`;
    doc.save(nombreArchivo);
    
    return { success: true };
    
  } catch (error) {
    console.error('Error al generar PDF de seguimiento:', error);
    throw error;
  }
}