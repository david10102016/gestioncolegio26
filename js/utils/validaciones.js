// ============================================
// VALIDACIONES
// ============================================

// ============================================
// VALIDAR CI BOLIVIANO
// ============================================
export function validarCI(ci) {
  if (!ci) return false;
  
  // CI boliviano: 7-10 dígitos
  const regex = /^\d{7,10}$/;
  return regex.test(ci);
}

// ============================================
// VALIDAR RUDE
// ============================================
export function validarRUDE(rude) {
  if (!rude) return false;
  
  // RUDE: formato estándar boliviano
  const regex = /^\d{10,15}$/;
  return regex.test(rude);
}

// ============================================
// VALIDAR TELÉFONO BOLIVIANO
// ============================================
export function validarTelefono(telefono) {
  if (!telefono) return false;
  
  // Formato: +591 7XXXXXXX o 7XXXXXXX
  const regex = /^(\+591)?[67]\d{7}$/;
  return regex.test(telefono.replace(/\s/g, ''));
}

// ============================================
// VALIDAR EMAIL
// ============================================
export function validarEmail(email) {
  if (!email) return false;
  
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email);
}

// ============================================
// VALIDAR CONTRASEÑA
// ============================================
export function validarPassword(password) {
  if (!password) return { valido: false, mensaje: 'Contraseña requerida' };
  
  if (password.length < 6) {
    return { valido: false, mensaje: 'Mínimo 6 caracteres' };
  }
  
  return { valido: true };
}

// ============================================
// VALIDAR NOTA (0-MAX según dimensión)
// ============================================
export function validarNota(nota, max) {
  const num = parseFloat(nota);
  
  if (isNaN(num)) {
    return { valido: false, mensaje: 'Debe ser un número' };
  }
  
  if (num < 0) {
    return { valido: false, mensaje: 'No puede ser negativa' };
  }
  
  if (num > max) {
    return { valido: false, mensaje: `Máximo ${max} puntos` };
  }
  
  return { valido: true };
}

// ============================================
// VALIDAR FECHA
// ============================================
export function validarFecha(fecha) {
  if (!fecha) return { valido: false, mensaje: 'Fecha requerida' };
  
  const fechaObj = new Date(fecha);
  
  if (isNaN(fechaObj.getTime())) {
    return { valido: false, mensaje: 'Fecha inválida' };
  }
  
  // No permitir domingos
  if (fechaObj.getDay() === 0) {
    return { valido: false, mensaje: 'No se permiten domingos' };
  }
  
  return { valido: true };
}

// ============================================
// SANITIZAR TEXTO
// ============================================
export function sanitizarTexto(texto) {
  if (!texto) return '';
  
  return texto
    .trim()
    .replace(/\s+/g, ' ') // Múltiples espacios a uno
    .toUpperCase();
}

// ============================================
// VALIDAR CAMPOS OBLIGATORIOS
// ============================================
export function validarCamposObligatorios(datos, camposRequeridos) {
  const faltantes = [];
  
  camposRequeridos.forEach(campo => {
    if (!datos[campo] || datos[campo].toString().trim() === '') {
      faltantes.push(campo);
    }
  });
  
  if (faltantes.length > 0) {
    return {
      valido: false,
      mensaje: `Campos requeridos: ${faltantes.join(', ')}`
    };
  }
  
  return { valido: true };
}