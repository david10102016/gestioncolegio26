// ============================================
// NOTIFICACIONES TELEGRAM (FUTURO)
// ============================================

// Token del bot (lo obtendrás de @BotFather)
const TELEGRAM_BOT_TOKEN = '8333274962:AAFT0i2xEAMAyps2j-IXYzTQKqoGtD6t7Tg';

// ============================================
// ENVIAR NOTIFICACIÓN
// ============================================
export async function enviarNotificacionTelegram(chatId, mensaje) {
  try {
    const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
    
    const respuesta = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        chat_id: chatId,
        text: mensaje,
        parse_mode: 'HTML'
      })
    });

    const data = await respuesta.json();
    
    if (!data.ok) {
      throw new Error('Error al enviar mensaje');
    }

    return { success: true };

  } catch (error) {
    console.error('Error en Telegram:', error);
    throw error;
  }
}

/**
 * ✅ ENVIAR NOTIFICACIÓN A MÚLTIPLES DISPOSITIVOS
 * (Estudiante + Padres/Tutores)
 */
export async function enviarNotificacionMultiple(estudiante, mensaje) {
  // Obtener todos los chatIds (array)
  const chatIds = estudiante.telegramChatIds || [];
  
  // Migración automática del campo antiguo
  if (estudiante.telegramChatId && !chatIds.includes(estudiante.telegramChatId)) {
    chatIds.push(estudiante.telegramChatId);
  }
  
  if (chatIds.length === 0) {
    console.warn('⚠️ Estudiante sin Chat IDs registrados:', estudiante.nombres);
    return { success: false, enviados: 0 };
  }
  
  // Enviar a TODOS los dispositivos
  const promesas = chatIds.map(chatId => 
    enviarNotificacionTelegram(chatId, mensaje).catch(error => {
      console.error(`Error al enviar a chatId ${chatId}:`, error);
      return { success: false };
    })
  );
  
  const resultados = await Promise.all(promesas);
  const exitosos = resultados.filter(r => r.success).length;
  
  console.log(`📲 Notificación enviada a ${exitosos}/${chatIds.length} dispositivos`);
  
  return { success: exitosos > 0, enviados: exitosos, total: chatIds.length };
}

// ============================================
// NOTIFICAR FALTA
// ============================================
export async function notificarFalta(estudiante, fecha) {
  const mensaje = `
🔴 <b>ALERTA - FALTA</b>

Estudiante: ${estudiante.nombres} ${estudiante.apellidos}
Fecha: ${fecha}
Colegio: ${estudiante.colegio}

---
Prof. Juan David Uscamayta Ramos
  `;

  return await enviarNotificacionMultiple(estudiante, mensaje);
}

// ============================================
// NOTIFICAR TAREA NO ENTREGADA
// ============================================
export async function notificarTareaNoEntregada(estudiante, actividad) {
  const mensaje = `
⚠️ <b>TAREA NO ENTREGADA</b>

Estudiante: ${estudiante.nombres} ${estudiante.apellidos}
Tarea: "${actividad.titulo}"
Venció: ${actividad.fecha}

---
Prof. Juan David Uscamayta ramos
  `;

  return await enviarNotificacionMultiple(estudiante, mensaje);
}

// ============================================
// NOTIFICAR NOTA BAJA
// ============================================
export async function notificarNotaBaja(estudiante, promedio) {
  const mensaje = `
🔴 <b>ALERTA - NOTA BAJA</b>

Estudiante: ${estudiante.nombres} ${estudiante.apellidos}
Promedio actual: ${promedio}/100

El estudiante necesita mejorar su rendimiento.

---
Prof. Juan David Uscamayta Ramos
  `;

  return await enviarNotificacionMultiple(estudiante, mensaje);
}