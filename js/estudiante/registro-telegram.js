// ============================================
// REGISTRO DE TELEGRAM
// ============================================

import { db } from '../config/firebase-config.js';
import { doc, updateDoc, getDoc } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

// ============================================
// ABRIR MODAL
// ============================================
export function abrirModalTelegram() {
  const modal = document.getElementById('modalTelegram');
  const estudianteId = localStorage.getItem('estudianteId');
  
  if (!estudianteId) {
    alert('Error: No se encontró la sesión del estudiante');
    return;
  }

  // Cargar datos del estudiante
  cargarDatosEstudiante(estudianteId);
  
  modal.style.display = 'flex';
}

// ============================================
// CERRAR MODAL
// ============================================
export function cerrarModalTelegram() {
  const modal = document.getElementById('modalTelegram');
  modal.style.display = 'none';
  
  // Limpiar formulario
  document.getElementById('chatIdInput').value = '';
  document.getElementById('mensajeEstado').textContent = '';
}

// ============================================
// CARGAR DATOS DEL ESTUDIANTE
// ============================================
async function cargarDatosEstudiante(estudianteId) {
  try {
    const docRef = doc(db, 'estudiantes', estudianteId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      const estudiante = docSnap.data();
      
      // Mostrar CI
      document.getElementById('ciEstudianteTelegram').textContent = estudiante.ci;
      
      // ✅ SISTEMA MULTI-USUARIO: Mostrar todos los Chat IDs registrados
      const chatIds = estudiante.telegramChatIds || [];
      
      // Migración automática del campo antiguo (si existe)
      if (estudiante.telegramChatId && chatIds.length === 0) {
        chatIds.push(estudiante.telegramChatId);
      }
      
      if (chatIds.length > 0) {
        document.getElementById('chatIdActual').style.display = 'block';
        document.getElementById('chatIdActualValor').innerHTML = chatIds.map((id, index) => 
          `<div class="bg-blue-50 px-3 py-2 rounded mb-2">
            <strong>Dispositivo ${index + 1}:</strong> ${id}
            ${index === 0 ? '<span class="text-xs text-gray-600">(Estudiante)</span>' : '<span class="text-xs text-gray-600">(Padre/Tutor)</span>'}
          </div>`
        ).join('');
      } else {
        document.getElementById('chatIdActual').style.display = 'none';
      }
    }
  } catch (error) {
    console.error('Error al cargar datos:', error);
    mostrarMensaje('Error al cargar datos del estudiante', 'error');
  }
}

// ============================================
// REGISTRAR CHAT ID
// ============================================
export async function registrarChatId() {
  const chatId = document.getElementById('chatIdInput').value.trim();
  const estudianteId = localStorage.getItem('estudianteId');
  const btnRegistrar = document.getElementById('btnRegistrar');

  // Validaciones
  if (!chatId) {
    mostrarMensaje('Por favor ingresa tu Chat ID', 'error');
    return;
  }

  if (!/^\d+$/.test(chatId)) {
    mostrarMensaje('El Chat ID debe contener solo números', 'error');
    return;
  }

  // Deshabilitar botón durante el proceso
  btnRegistrar.disabled = true;
  btnRegistrar.textContent = 'Registrando...';

  try {
    const docRef = doc(db, 'estudiantes', estudianteId);
    const docSnap = await getDoc(docRef);
    
    if (!docSnap.exists()) {
      throw new Error('Estudiante no encontrado');
    }
    
    const estudiante = docSnap.data();
    let chatIds = estudiante.telegramChatIds || [];
    
    // ✅ Migración automática del campo antiguo
    if (estudiante.telegramChatId && !chatIds.includes(estudiante.telegramChatId)) {
      chatIds.push(estudiante.telegramChatId);
    }
    
    // Verificar si el Chat ID ya está registrado
    if (chatIds.includes(chatId)) {
      mostrarMensaje('⚠️ Este Chat ID ya está registrado', 'error');
      btnRegistrar.disabled = false;
      btnRegistrar.textContent = 'Registrar';
      return;
    }
    
    // ✅ AGREGAR al array (no sobrescribir)
    chatIds.push(chatId);
    
    await updateDoc(docRef, {
      telegramChatIds: chatIds,
      fechaUltimaActualizacionTelegram: new Date().toISOString()
    });

    const dispositivo = chatIds.length === 1 ? 'principal' : `secundario (${chatIds.length} total)`;
    mostrarMensaje(`✅ ¡Chat ID registrado exitosamente como dispositivo ${dispositivo}!`, 'success');
    
    // Actualizar la vista
    setTimeout(() => {
      cargarDatosEstudiante(estudianteId);
      document.getElementById('chatIdInput').value = '';
    }, 1500);

  } catch (error) {
    console.error('Error al registrar Chat ID:', error);
    mostrarMensaje('Error al registrar. Intenta nuevamente', 'error');
  } finally {
    btnRegistrar.disabled = false;
    btnRegistrar.textContent = 'Registrar';
  }
}

// ============================================
// MOSTRAR MENSAJE
// ============================================
function mostrarMensaje(texto, tipo) {
  const mensajeDiv = document.getElementById('mensajeEstado');
  mensajeDiv.textContent = texto;
  mensajeDiv.className = `mensaje-estado ${tipo}`;
  mensajeDiv.style.display = 'block';

  if (tipo === 'success') {
    setTimeout(() => {
      mensajeDiv.style.display = 'none';
    }, 3000);
  }
}

// ============================================
// COPIAR CHAT ID EJEMPLO
// ============================================
export function copiarEjemplo() {
  const textoCopiar = '@userinfobot';
  navigator.clipboard.writeText(textoCopiar).then(() => {
    const btn = document.getElementById('btnCopiar');
    const textoOriginal = btn.textContent;
    btn.textContent = '✅ Copiado';
    setTimeout(() => {
      btn.textContent = textoOriginal;
    }, 2000);
  });
}