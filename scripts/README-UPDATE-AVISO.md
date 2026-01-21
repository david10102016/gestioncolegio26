# Actualizar `documento.url` en Firestore

Este script ayuda a actualizar el campo `documento.url` en la colección `avisos` cuando quieras apuntar a una URL pública alternativa (por ejemplo el PDF servido desde Firebase Hosting).

Requisitos:
- Node.js
- Un service account JSON con permisos para Firestore (descargable desde Firebase Console → Project Settings → Service accounts).
- Instalar dependencia: `npm install firebase-admin` (en el repo o globalmente).

Uso (ejemplo):

```bash
# Desde la raíz del repositorio
npm install firebase-admin
export GOOGLE_APPLICATION_CREDENTIALS="C:/ruta/a/serviceAccountKey.json"
node scripts/update-aviso-url.js --publicId="avisos/gdnplab1ql45j57yqwhc.pdf" --newUrl="/assets/avisos/organigrama-david.pdf"
```

Opciones:
- `--publicId` : buscará avisos donde `documento.publicId` coincida y actualizará su `documento.url`.
- `--docId` : actualizar un documento por su ID de Firestore.
- `--newUrl` : la nueva URL a asignar (obligatorio).
- `--keyPath` : alternativa para pasar la ruta al service account si no usas `GOOGLE_APPLICATION_CREDENTIALS`.
- `--dry=true` : no escribe cambios, solo muestra lo que haría.

Ejemplo cambiando por la ruta dentro del hosting:

```bash
node scripts/update-aviso-url.js --publicId="avisos/gdnplab1ql45j57yqwhc.pdf" --newUrl="/assets/avisos/organigrama-david.pdf"
```
