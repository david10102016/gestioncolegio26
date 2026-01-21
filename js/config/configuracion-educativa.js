/**
 * CONFIGURACIÓN EDUCATIVA BOLIVIA 2026
 * Estructura de niveles, cursos y materias del sistema educativo boliviano
 */

// ============================================
// ESTRUCTURA DE NIVELES Y CURSOS
// ============================================

export const NIVELES_EDUCATIVOS = {
  primaria: {
    nombre: 'Primaria Comunitaria Vocacional',
    cursos: [
      { id: '1ro_primaria', nombre: '1ro de Primaria', orden: 1 },
      { id: '2do_primaria', nombre: '2do de Primaria', orden: 2 },
      { id: '3ro_primaria', nombre: '3ro de Primaria', orden: 3 },
      { id: '4to_primaria', nombre: '4to de Primaria', orden: 4 },
      { id: '5to_primaria', nombre: '5to de Primaria', orden: 5 },
      { id: '6to_primaria', nombre: '6to de Primaria', orden: 6 }
    ]
  },
  secundaria: {
    nombre: 'Secundaria Comunitaria Productiva',
    cursos: [
      { id: '1ro_secundaria', nombre: '1ro de Secundaria', orden: 1 },
      { id: '2do_secundaria', nombre: '2do de Secundaria', orden: 2 },
      { id: '3ro_secundaria', nombre: '3ro de Secundaria', orden: 3 },
      { id: '4to_secundaria', nombre: '4to de Secundaria', orden: 4 },
      { id: '5to_secundaria', nombre: '5to de Secundaria', orden: 5 },
      { id: '6to_secundaria', nombre: '6to de Secundaria', orden: 6 }
    ]
  }
};

// Paralelos disponibles
export const PARALELOS = ['A', 'B', 'C', 'D'];

// ============================================
// MATERIAS (SISTEMA DINÁMICO)
// ============================================
// ⚠️ LAS MATERIAS YA NO ESTÁN HARDCODEADAS
// Se gestionan en Firestore en la colección "materias"
// Cada colegio puede agregar las materias que necesite (10, 15, 20+)

// MATERIAS BASE REFERENCIALES (solo para guía, NO LIMITANTES)
export const MATERIAS_BASE_PRIMARIA = [
  'Comunicación y Lenguajes',
  'Lengua Extranjera',
  'Ciencias Sociales',
  'Educación Física y Deportes',
  'Educación Musical',
  'Artes Plásticas y Visuales',
  'Matemática',
  'Ciencias Naturales',
  'Técnica Tecnológica',
  'Cosmovisiones, Filosofía y Psicología'
];

// ✅ MATERIAS OFICIALES DEL MINISTERIO (Secundaria - 12 materias base)
export const MATERIAS_BASE_SECUNDARIA = [
  // COMUNIDAD Y SOCIEDAD (6 materias)
  'Comunicación y Lenguajes: Lengua Castellana y Originaria',
  'Lengua Extranjera',
  'Ciencias Sociales',
  'Educación Física y Deportes',
  'Educación Musical',
  'Artes Plásticas y Visuales',
  
  // CIENCIA TECNOLOGÍA Y PRODUCCIÓN (2 materias)
  'Matemática',
  'Técnica Tecnológica General/Especializada',
  
  // VIDA TIERRA TERRITORIO (3 materias)
  'Ciencias Naturales: Biología-Geografía',
  'Ciencias Naturales: Física',
  'Ciencias Naturales: Química',
  
  // COSMOS Y PENSAMIENTO (1 materia)
  'Cosmovisiones, Filosofía y Sicología'
];

// ⚠️ NOTA: El sistema permite agregar ILIMITADAS materias adicionales
// Ejemplos: Sistemas Informáticos, Contabilidad, Electrónica, etc.

// ============================================
// FUNCIONES DE UTILIDAD
// ============================================

/**
 * Obtener cursos de un nivel
 */
export function obtenerCursosPorNivel(nivel) {
  return NIVELES_EDUCATIVOS[nivel]?.cursos || [];
}

/**
 * Obtener nombre completo del curso
 */
export function obtenerNombreCurso(cursoId) {
  for (const nivel in NIVELES_EDUCATIVOS) {
    const curso = NIVELES_EDUCATIVOS[nivel].cursos.find(c => c.id === cursoId);
    if (curso) return curso.nombre;
  }
  return cursoId;
}

/**
 * Generar identificador único para curso-paralelo
 */
export function generarIdCursoParalelo(nivel, cursoId, paralelo) {
  return `${nivel}_${cursoId}_${paralelo}`;
}

/**
 * Parsear identificador de curso-paralelo
 */
export function parsearIdCursoParalelo(id) {
  const [nivel, cursoId, paralelo] = id.split('_');
  return { nivel, cursoId, paralelo };
}

// ============================================
// VALIDACIONES
// ============================================

/**
 * Validar que nivel existe
 */
export function validarNivel(nivel) {
  return Object.keys(NIVELES_EDUCATIVOS).includes(nivel);
}

/**
 * Validar que curso existe en el nivel
 */
export function validarCurso(nivel, cursoId) {
  const cursos = obtenerCursosPorNivel(nivel);
  return cursos.some(c => c.id === cursoId);
}

/**
 * Validar que paralelo es válido
 */
export function validarParalelo(paralelo) {
  return PARALELOS.includes(paralelo.toUpperCase());
}
