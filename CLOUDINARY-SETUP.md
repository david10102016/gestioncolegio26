# 📁 CONFIGURACIÓN DE CLOUDINARY - GUÍA PASO A PASO

## ¿Qué es Cloudinary?

Cloudinary es un servicio gratuito que permite almacenar archivos (imágenes, PDFs, documentos) en la nube. Lo usaremos para que los profesores puedan adjuntar consignas de tareas.

---

## 📝 PASO 1: Crear Cuenta Gratuita

1. Ve a: **https://cloudinary.com/users/register/free**

2. Completa el formulario:
   - Nombre
   - Email
   - Contraseña
   - Acepta términos y condiciones

3. Recibirás un email de confirmación - haz click en el enlace

4. **Plan gratuito incluye:**
   - ✅ 25 GB de almacenamiento
   - ✅ 25 GB de transferencia mensual
   - ✅ Optimización automática de imágenes
   - ✅ Sin tarjeta de crédito requerida

---

## 🔑 PASO 2: Obtener Credenciales

1. Una vez confirmada tu cuenta, inicia sesión en: **https://console.cloudinary.com/**

2. En el **Dashboard principal** verás:
   ```
   Cloud Name: dxxxxxxxxx
   API Key: 123456789012345
   API Secret: ************************
   ```

3. **COPIA EL CLOUD NAME** (ejemplo: `dxxxxxxxxx`)
   - Es público y seguro usarlo en el frontend

---

## ⚙️ PASO 3: Crear Upload Preset (IMPORTANTE)

Un "Upload Preset" permite subir archivos sin exponer tu API Secret.

### 3.1 Ir a configuración:
- Click en el ⚙️ (Settings) arriba a la derecha
- En el menú lateral, busca: **Upload**
- Scroll hasta **Upload presets**

### 3.2 Crear nuevo preset:
1. Click en **"Add upload preset"**

2. Configurar:
   ```
   Preset name: colegio_actividades
   Signing Mode: Unsigned  ⚠️ MUY IMPORTANTE
   Folder: actividades
   ```

3. **Configuración opcional (Optimización automática):**
   - Pestaña "Edit" → "Eager transformations"
   - Click "Add eager transformation"
   - Configurar:
     ```
     Width: 1920
     Quality: auto:good
     Format: auto
     ```
   - Esto reducirá automáticamente imágenes pesadas

4. Click **"Save"**

---

## 💻 PASO 4: Configurar el Sistema

1. Abre el archivo: `js/config/cloudinary-config.js`

2. Busca estas líneas:
   ```javascript
   export const CLOUDINARY_CONFIG = {
     cloudName: 'TU_CLOUD_NAME_AQUI',  // ⬅️ CAMBIAR
     uploadPreset: 'colegio_actividades',
     uploadUrl: 'https://api.cloudinary.com/v1_1/TU_CLOUD_NAME_AQUI/upload', // ⬅️ CAMBIAR
     ...
   ```

3. Reemplaza `TU_CLOUD_NAME_AQUI` con tu Cloud Name real:
   ```javascript
   cloudName: 'dxxxxxxxxx',  // ⬅️ Tu Cloud Name
   uploadUrl: 'https://api.cloudinary.com/v1_1/dxxxxxxxxx/upload',
   ```

4. **Guarda el archivo**

---

## ✅ PASO 5: Verificar Funcionamiento

1. Abre el sistema en el navegador

2. Ve al Dashboard Administrativo

3. Intenta crear una actividad nueva

4. Click en **"📎 Adjuntar Consigna"**

5. Sube una imagen o PDF de prueba

6. Si aparece "✅ Archivo subido correctamente" → **¡LISTO!**

7. Si aparece error de configuración:
   - Verifica que copiaste bien el Cloud Name
   - Verifica que el Upload Preset se llame exactamente: `colegio_actividades`
   - Verifica que el Signing Mode sea: `Unsigned`

---

## 📊 Monitorear Uso

1. Ve al Dashboard de Cloudinary: https://console.cloudinary.com/

2. Verás:
   - **Media**: Archivos subidos
   - **Usage**: Espacio usado (de 25 GB)
   - **Bandwidth**: Transferencia usada (de 25 GB/mes)

---

## ⚠️ Límites del Plan Gratuito

| Recurso | Límite |
|---------|--------|
| Almacenamiento | 25 GB |
| Ancho de banda | 25 GB/mes |
| Transformaciones | 25,000/mes |
| Archivos | Ilimitados |

**Estimación:** Con optimización automática, 25 GB alcanza para ~15,000-20,000 archivos de consignas (imágenes + PDFs).

---

## 🆘 Problemas Comunes

### Error: "Cloudinary no está configurado"
- Solución: Verifica que hayas reemplazado `TU_CLOUD_NAME_AQUI` con tu Cloud Name real

### Error: "Upload preset not found"
- Solución: Ve a Cloudinary → Settings → Upload → Verifica que el preset se llame exactamente `colegio_actividades`

### Error: "Invalid signature"
- Solución: Verifica que el Signing Mode del preset sea `Unsigned`

### No se optimizan las imágenes
- Solución: Agrega las transformaciones en el Upload Preset (Paso 3.2)

---

## 📞 Soporte

Si tienes problemas:
1. Revisa la consola del navegador (F12) para ver errores
2. Verifica que tu cuenta de Cloudinary esté activa
3. Contacta al equipo de desarrollo

---

**Última actualización:** 10 de enero de 2026
