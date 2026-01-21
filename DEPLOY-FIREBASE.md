# Despliegue rápido a Firebase Hosting

Pasos para desplegar el frontend y asegurar que los PDFs locales en `assets/avisos/` queden públicos.

1) Instalar Firebase CLI (si no está instalada):

```bash
npm install -g firebase-tools
```

2) Iniciar sesión y elegir proyecto (solo la primera vez):

```bash
firebase login
firebase init hosting
# cuando pregunte, seleccione su proyecto y ponga '.' como carpeta pública (o acepte la configuración ya creada en firebase.json)
```

3) Verificar que el PDF que quieres servir esté en el repo en `assets/avisos/` (por ejemplo `assets/avisos/organigrama-david.pdf`).

4) Desplegar:

```bash
firebase deploy --only hosting
```

5) URL resultante: `https://<tu-proyecto>.web.app/assets/avisos/organigrama-david.pdf`

6) Opcional: actualizar `documento.url` en Firestore para apuntar a la URL pública (Firebase Console → Firestore → colección `avisos` → editar documento).
