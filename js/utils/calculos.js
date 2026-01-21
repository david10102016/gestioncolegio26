// ============================================
// CONFIGURACIÓN DE FIREBASE
// ============================================

// Límites bolivianos 2026
// CAMBIO REGLAMENTO: SER absorbe DECIDIR (10 pts), DECIDIR eliminado
export const LIMITES_CALIFICACION = {
  ser: 10,
  saber: 45,
  hacer: 40,
  autoevaluacion: 5,
  total: 100
};

// ============================================
// CALCULAR PROMEDIO
// ============================================
// 2026: SER(10) + SABER(45) + HACER(40) + AUTO(5) = 100
export function calcularPromedio(ser, saber, hacer, autoevaluacion = 0) {
  const total = parseFloat(ser) + parseFloat(saber) + parseFloat(hacer) + parseFloat(autoevaluacion);
  const rango = obtenerRangoMESCP(total);
  return { total, rango };
}

// ============================================
// OBTENER RANGO MESCP
// ============================================
export function obtenerRangoMESCP(promedio) {
  if (promedio <= 50) return 'ED (Retenido)';
  if (promedio <= 68) return 'DA (Promovido)';
  if (promedio <= 84) return 'DO (Promovido)';
  return 'DP (Promovido)';
}

// ============================================
// OBTENER ESTADO SEGÚN PROMEDIO
// ============================================
export function obtenerEstado(promedio) {
  if (promedio <= 50) return { texto: 'ED (Retenido)', color: 'red' };
  if (promedio <= 68) return { texto: 'DA (Promovido)', color: 'yellow' };
  if (promedio <= 84) return { texto: 'DO (Promovido)', color: 'blue' };
  return { texto: 'DP (Promovido)', color: 'green' };
}

// ============================================
// OBTENER COLOR SEGÚN FALTAS
// ============================================
export function obtenerColorFaltas(faltas) {
  if (faltas === 0) return 'green';
  if (faltas <= 2) return 'yellow';
  return 'red';
}

// ============================================
// FORMATEAR FECHA
// ============================================
export function formatearFecha(fecha) {
  const opciones = { year: 'numeric', month: '2-digit', day: '2-digit' };
  return new Date(fecha).toLocaleDateString('es-BO', opciones);
}

// ============================================
// CALCULAR PORCENTAJE
// ============================================
export function calcularPorcentaje(valor, total) {
  if (total === 0) return 0;
  return Math.round((valor / total) * 100);
}

// ============================================
// GENERAR INICIALES
// ============================================
export function generarIniciales(nombres, apellidos) {
  const inicial1 = apellidos.charAt(0).toUpperCase();
  const inicial2 = nombres.charAt(0).toUpperCase();
  return `${inicial1}${inicial2}`;
}

// ============================================
// GENERAR CONTRASEÑA INICIAL
// ============================================
export function generarPasswordInicial(nombres, apellidos) {
  const inicial1 = apellidos.charAt(0).toUpperCase();
  const inicial2 = nombres.charAt(0).toUpperCase();
  const año = new Date().getFullYear();
  return `${inicial1}${inicial2}${año}`;
}