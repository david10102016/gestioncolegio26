// ============================================
// BOLETÍN OFICIAL DEL MINISTERIO DE EDUCACIÓN
// Adaptado a 3 trimestres (sistema boliviano actual)
// ============================================

import { jsPDF } from 'https://cdn.jsdelivr.net/npm/jspdf@2.5.1/+esm';
import { db, GESTION_ACTUAL } from '../config/firebase-config.js';
import { 
  collection, 
  getDocs, 
  query, 
  where 
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { calcularPromedioTrimestral } from '../admin/calificaciones.js';
import { obtenerEstado } from '../utils/calculos.js';

// ============================================
// MAPEO DE MATERIAS A CAMPOS DE SABERES
// ============================================
const CAMPOS_DE_SABERES = {
  'COMUNIDAD Y SOCIEDAD': [
    'COMUNICACIÓN Y LENGUAJES',
    'LENGUA CASTELLANA Y ORIGINARIA',
    'LENGUA EXTRANJERA',
    'CIENCIAS SOCIALES',
    'EDUCACIÓN FÍSICA Y DEPORTES',
    'EDUCACIÓN MUSICAL',
    'ARTES PLÁSTICAS Y VISUALES'
  ],
  'CIENCIA TECNOLOGÍA Y PRODUCCIÓN': [
    'MATEMÁTICA',
    'TÉCNICA TECNOLÓGICA GENERAL',
    'TÉCNICA TECNOLÓGICA ESPECIALIZADA',
    'TÉCNICA TECNOLÓGICA PRODUCTIVA',
    'SISTEMAS INFORMÁTICOS',
    'CONTABILIDAD',
    'ELECTRÓNICA',
    'TURISMO'
  ],
  'VIDA TIERRA TERRITORIO': [
    'CIENCIAS NATURALES',
    'BIOLOGÍA',
    'GEOGRAFÍA',
    'BIOLOGÍA-GEOGRAFÍA',
    'FÍSICA',
    'QUÍMICA'
  ],
  'COSMOS Y PENSAMIENTO': [
    'COSMOVISIONES',
    'FILOSOFÍA',
    'SICOLOGÍA',
    'PSICOLOGÍA',
    'VALORES',
    'ESPIRITUALIDAD',
    'RELIGIONES'
  ]
};

/**
 * Determinar a qué campo pertenece una materia
 */
function obtenerCampoDeSaber(nombreMateria) {
  const nombreNormalizado = nombreMateria.toUpperCase().trim();
  
  for (const [campo, materias] of Object.entries(CAMPOS_DE_SABERES)) {
    if (materias.some(m => nombreNormalizado.includes(m) || m.includes(nombreNormalizado))) {
      return campo;
    }
  }
  
  // Por defecto, Comunidad y Sociedad
  return 'COMUNIDAD Y SOCIEDAD';
}

/**
 * Determinar nombre de Técnica Tecnológica según curso y especialidad
 */
function obtenerNombreTecnicaTecnologica(estudiante) {
  const curso = estudiante.curso || '';
  const especialidad = estudiante.especialidad || null;
  
  // 1ro, 2do, 3ro → Siempre GENERAL
  if (['1ro', '2do', '3ro'].includes(curso)) {
    return 'TÉCNICA TECNOLÓGICA GENERAL/ESPECIALIZADA';
  }
  
  // 4to, 5to, 6to
  if (['4to', '5to', '6to'].includes(curso)) {
    if (especialidad && especialidad.trim() !== '') {
      // Formato corto para el boletín
      return `TÉCNICA TECNOLÓGICA GENERAL/ESPECIALIZADA: ${especialidad.toUpperCase()}`;
    } else {
      return 'TÉCNICA TECNOLÓGICA GENERAL/ESPECIALIZADA';
    }
  }
  
  // Por defecto
  return 'TÉCNICA TECNOLÓGICA GENERAL/ESPECIALIZADA';
}

// ============================================
// GENERAR BOLETÍN OFICIAL
// ============================================
export async function generarBoletinOficial(estudiante) {
  try {
    console.log('📄 Generando boletín oficial para:', estudiante.apellidos, estudiante.nombres);
    
    // Obtener calificaciones de los 3 trimestres
    const calificacionesQ1 = await obtenerCalificacionesTrimestre(estudiante.id, 1);
    const calificacionesQ2 = await obtenerCalificacionesTrimestre(estudiante.id, 2);
    const calificacionesQ3 = await obtenerCalificacionesTrimestre(estudiante.id, 3);
    
    // Obtener todas las materias del estudiante
    const materias = await obtenerMateriasEstudiante(estudiante);
    
    // Organizar materias por Campo de Saber
    const materiasPorCampo = organizarMateriasPorCampo(materias, estudiante);
    
    // Calcular promedios
    const promedioQ1 = calcularPromedioGeneral(calificacionesQ1);
    const promedioQ2 = calcularPromedioGeneral(calificacionesQ2);
    const promedioQ3 = calcularPromedioGeneral(calificacionesQ3);
    const promedioAnual = Math.round((promedioQ1 + promedioQ2 + promedioQ3) / 3);
    
    // Crear PDF
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'letter'
    });
    
    // Dibujar boletín
    dibujarEncabezado(doc, estudiante);
    dibujarDatosEstudiante(doc, estudiante);
    dibujarRangosValoracion(doc);
    dibujarTablaCalificaciones(doc, materiasPorCampo, calificacionesQ1, calificacionesQ2, calificacionesQ3);
    dibujarPromedios(doc, promedioQ1, promedioQ2, promedioQ3, promedioAnual);
    dibujarInformePromocion(doc);
    dibujarFirmas(doc);
    
    // Descargar
    const nombreArchivo = `Boletin_Oficial_${estudiante.apellidos}_${estudiante.nombres}_${GESTION_ACTUAL}.pdf`;
    doc.save(nombreArchivo);
    
    console.log('✅ Boletín oficial generado correctamente');
    return { success: true };
    
  } catch (error) {
    console.error('Error al generar boletín oficial:', error);
    throw error;
  }
}

// ============================================
// OBTENER CALIFICACIONES DE UN TRIMESTRE
// ============================================
async function obtenerCalificacionesTrimestre(estudianteId, trimestre) {
  const q = query(
    collection(db, 'calificaciones'),
    where('estudianteId', '==', estudianteId),
    where('trimestre', '==', trimestre)
  );
  
  const snapshot = await getDocs(q);
  const calificaciones = {};
  
  snapshot.forEach(doc => {
    const data = doc.data();
    const materiaId = data.materiaId || 'sin_materia';
    
    if (!calificaciones[materiaId]) {
      calificaciones[materiaId] = [];
    }
    
    calificaciones[materiaId].push(data);
  });
  
  return calificaciones;
}

// ============================================
// OBTENER MATERIAS DEL ESTUDIANTE
// ============================================
async function obtenerMateriasEstudiante(estudiante) {
  const q = query(
    collection(db, 'materias'),
    where('nivel', '==', estudiante.nivel),
    where('gestion', '==', GESTION_ACTUAL),
    where('activa', '==', true)
  );
  
  const snapshot = await getDocs(q);
  const materias = [];
  
  snapshot.forEach(doc => {
    const materia = { id: doc.id, ...doc.data() };
    
    // Filtrar por curso si la materia es específica
    if (!materia.curso || materia.curso === estudiante.curso) {
      materias.push(materia);
    }
  });
  
  return materias;
}

// ============================================
// ORGANIZAR MATERIAS POR CAMPO DE SABER
// ============================================
function organizarMateriasPorCampo(materias, estudiante) {
  const resultado = {
    'COMUNIDAD Y SOCIEDAD': [],
    'CIENCIA TECNOLOGÍA Y PRODUCCIÓN': [],
    'VIDA TIERRA TERRITORIO': [],
    'COSMOS Y PENSAMIENTO': []
  };
  
  materias.forEach(materia => {
    let nombreMateria = materia.nombre;
    
    // Reemplazar "Técnica Tecnológica" según curso y especialidad
    if (nombreMateria.toUpperCase().includes('TÉCNICA TECNOLÓGICA')) {
      nombreMateria = obtenerNombreTecnicaTecnologica(estudiante);
    }
    
    const campo = obtenerCampoDeSaber(nombreMateria);
    
    resultado[campo].push({
      id: materia.id,
      nombre: nombreMateria,
      nombreOriginal: materia.nombre
    });
  });
  
  return resultado;
}

// ============================================
// CALCULAR PROMEDIO GENERAL DE UN TRIMESTRE
// ============================================
function calcularPromedioGeneral(calificaciones) {
  const materias = Object.keys(calificaciones);
  if (materias.length === 0) return 0;
  
  let suma = 0;
  materias.forEach(materiaId => {
    const notasMateria = calificaciones[materiaId];
    const sumaMateria = notasMateria.reduce((acc, cal) => acc + (cal.nota || 0), 0);
    suma += sumaMateria;
  });
  
  return Math.round(suma / materias.length);
}

// ============================================
// DIBUJAR ENCABEZADO
// ============================================
function dibujarEncabezado(doc, estudiante) {
  // Título principal
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Libreta Escolar Electrónica', 105, 15, { align: 'center' });
  doc.text('Educación Secundaria Comunitaria Productiva', 105, 21, { align: 'center' });
  
  // Línea separadora
  doc.setLineWidth(0.5);
  doc.line(20, 25, 195, 25);
  
  // Datos institucionales
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text('Unidad Educativa: Colegio 1', 20, 32);
  doc.text('Departamento:', 110, 32);
  doc.text('Dependencia:', 110, 37);
  doc.text('Turno:', 20, 37);
}

// ============================================
// DIBUJAR DATOS DEL ESTUDIANTE
// ============================================
function dibujarDatosEstudiante(doc, estudiante) {
  const y = 45;
  
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  
  // Primera fila
  doc.text(`Código Rude: ${estudiante.rude || 'N/A'}`, 20, y);
  doc.text(`Apellidos y Nombres: ${estudiante.apellidos} ${estudiante.nombres}`, 80, y);
  doc.text(`C.I.: ${estudiante.ci || 'N/A'}`, 170, y);
  
  // Segunda fila
  doc.text(`Año de Escolaridad: ${estudiante.curso || 'N/A'}`, 20, y + 5);
  doc.text(`Gestión: ${GESTION_ACTUAL}`, 80, y + 5);
  
  // Línea separadora
  doc.line(20, y + 10, 195, y + 10);
}

// ============================================
// DIBUJAR RANGOS DE VALORACIÓN
// ============================================
function dibujarRangosValoracion(doc) {
  const x = 155;
  const y = 32;
  
  doc.setFontSize(7);
  doc.setFont('helvetica', 'bold');
  doc.text('Rangos de Valoración', x, y);
  
  doc.setFont('helvetica', 'normal');
  doc.text('En Desarrollo: ED = 51 - 68', x, y + 4);
  doc.text('Desarrollo Aceptable: DA = 69 - 85', x, y + 8);
  doc.text('Desarrollo Óptimo: DO = 86 - 92', x, y + 12);
  doc.text('Desarrollo Pleno: DP = 93 - 100', x, y + 16);
}

// ============================================
// DIBUJAR TABLA DE CALIFICACIONES
// ============================================
function dibujarTablaCalificaciones(doc, materiasPorCampo, calQ1, calQ2, calQ3) {
  let y = 62;
  
  doc.setFontSize(8);
  
  // Encabezado de tabla
  doc.setFont('helvetica', 'bold');
  doc.text('Campos de Saberes y', 25, y);
  doc.text('Conocimientos', 25, y + 3);
  doc.text('Áreas Curriculares', 80, y + 1.5);
  doc.text('Valoración Cuantitativa', 130, y);
  doc.text('Promedio', 175, y);
  doc.text('Anual', 177, y + 3);
  
  doc.text('1er Trimestre', 133, y + 4);
  doc.text('2do Trimestre', 150, y + 4);
  doc.text('3er Trimestre', 167, y + 4);
  
  // Línea de encabezado
  doc.line(20, y + 6, 195, y + 6);
  
  y += 10;
  
  // Recorrer cada campo de saberes
  doc.setFont('helvetica', 'normal');
  
  Object.keys(materiasPorCampo).forEach(campo => {
    const materias = materiasPorCampo[campo];
    
    if (materias.length === 0) return;
    
    // Nombre del campo (vertical)
    doc.setFont('helvetica', 'bold');
    doc.text(campo, 25, y, { angle: 90 });
    
    doc.setFont('helvetica', 'normal');
    
    // Materias del campo
    materias.forEach(materia => {
      // Obtener notas
      const notasQ1 = calQ1[materia.id] || [];
      const notasQ2 = calQ2[materia.id] || [];
      const notasQ3 = calQ3[materia.id] || [];
      
      const promedioQ1 = notasQ1.reduce((sum, c) => sum + (c.nota || 0), 0);
      const promedioQ2 = notasQ2.reduce((sum, c) => sum + (c.nota || 0), 0);
      const promedioQ3 = notasQ3.reduce((sum, c) => sum + (c.nota || 0), 0);
      const promedioAnual = Math.round((promedioQ1 + promedioQ2 + promedioQ3) / 3);
      
      // Nombre de materia (puede ser largo, ajustar)
      const nombreCorto = materia.nombre.length > 40 
        ? materia.nombre.substring(0, 37) + '...'
        : materia.nombre;
      
      doc.setFontSize(7);
      doc.text(nombreCorto, 45, y);
      
      // Notas
      doc.text(promedioQ1 > 0 ? promedioQ1.toString() : '-', 138, y, { align: 'center' });
      doc.text(promedioQ2 > 0 ? promedioQ2.toString() : '-', 155, y, { align: 'center' });
      doc.text(promedioQ3 > 0 ? promedioQ3.toString() : '-', 172, y, { align: 'center' });
      doc.text(promedioAnual > 0 ? promedioAnual.toString() : '-', 180, y, { align: 'center' });
      
      y += 5;
      
      // Control de página
      if (y > 240) {
        doc.addPage();
        y = 20;
      }
    });
    
    y += 3; // Espacio entre campos
  });
  
  return y;
}

// ============================================
// DIBUJAR PROMEDIOS
// ============================================
function dibujarPromedios(doc, promedioQ1, promedioQ2, promedioQ3, promedioAnual) {
  const y = 220;
  
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('Promedio General por Trimestre y Anual', 25, y);
  
  doc.setFont('helvetica', 'normal');
  doc.text(promedioQ1.toString(), 138, y, { align: 'center' });
  doc.text(promedioQ2.toString(), 155, y, { align: 'center' });
  doc.text(promedioQ3.toString(), 172, y, { align: 'center' });
  
  doc.setFont('helvetica', 'bold');
  doc.text(promedioAnual.toString(), 180, y, { align: 'center' });
  
  // Línea
  doc.line(20, y + 3, 195, y + 3);
}

// ============================================
// DIBUJAR INFORME DE PROMOCIÓN
// ============================================
function dibujarInformePromocion(doc) {
  const y = 230;
  
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('Informe de Promoción:', 20, y);
  
  doc.setFont('helvetica', 'normal');
  doc.text('_____________________________________________________________', 60, y);
}

// ============================================
// DIBUJAR FIRMAS
// ============================================
function dibujarFirmas(doc) {
  const y = 250;
  
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  
  // Código de barras (simulado)
  doc.text('Código de Barras', 20, y);
  
  // Firmas
  doc.text('Firma Maestra/Maestro', 70, y);
  doc.line(70, y + 2, 110, y + 2);
  
  doc.text('Firma Directora/Director', 120, y);
  doc.line(120, y + 2, 160, y + 2);
  
  doc.text('Sello Unidad Educativa', 170, y);
}
