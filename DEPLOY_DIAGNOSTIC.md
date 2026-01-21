Diagnóstico de despliegue - proyecto gestioncolegio-325df

Resumen rápido:
- Varias operaciones de `firebase deploy` completaron correctamente (versiones finalizadas y releases), pero todas las URL públicas devuelven la página genérica "Site Not Found" (HTTP 404).
- Se intentó subir:
  - Deploy normal con `firebase.json` (hosting.public = ".")
  - Deploy de prueba desde `public-test` (archivo `firebase-test.json`)
  - Creación de nuevo sitio `gestioncolegio-325df-alt` y despliegue ahí
  - Despliegue a un canal de preview `test-channel`
- Todas las operaciones reportaron `release complete` en la API, pero las URLs públicas siguen mostrando 404.

Pasos y logs clave (fechas/timestamps incluidos en la salida del CLI):
- Versiones generadas y finalizadas (ejemplos):
  - projects/496490044930/sites/gestioncolegio-325df/versions/650481c1850423e9 (live)
  - projects/496490044930/sites/gestioncolegio-325df/versions/650481c1850423e9 (public-test)
  - projects/496490044930/sites/gestioncolegio-325df-alt/versions/4c24f7555f70be90 (alt site)
  - Canal test-channel -> https://gestioncolegio-325df--test-channel-1vc1hsm8.web.app

Comprobaciones realizadas:
- `firebase hosting:sites:list` mostró el sitio `gestioncolegio-325df`.
- `firebase deploy` para varios targets devolvió `release complete`.
- `curl -I` a las URLs retornó HTTP/1.1 404 Not Found con la página "Site Not Found".

Posibles causas (más probables):
- Problema en la capa de entrega de Firebase Hosting para el proyecto (CDN/routing), a pesar de que la versión existe.
- Política de organización o estado del proyecto (suspensión, restricciones de dominio, bloqueo de entrega pública).
- Problema de caché o configuración DNS (menos probable, dado que web.app/firbaseapp se usan).

Siguientes pasos recomendados (ordenados):
1) Revisar la consola Firebase (Hosting → Releases) y confirmar que la última release aparece en el canal `live` y contiene archivos válidos.
2) Revisar la consola de Google Cloud (Billing & Project) para confirmar que el proyecto no está suspendido por facturación o por políticas organizacionales.
3) Si todo parece correcto en consola y la web sigue 404: abrir un ticket con Firebase Support adjuntando este archivo y las salidas del `firebase deploy --debug` (incluye timestamps y version names). Adjuntar también el Project ID: `gestioncolegio-325df` y Project Number: `496490044930`.

Comandos útiles para soporte (copiar/pegar):
```bash
firebase deploy --only hosting --project gestioncolegio-325df --debug > firebase-deploy-debug.log 2>&1
curl -i https://gestioncolegio-325df.web.app/ > curl-webapp-response.txt
curl -i https://gestioncolegio-325df.firebaseapp.com/ > curl-firebaseapp-response.txt
```

Alternativas si quieres publicar ya (rápido):
- Habilitar Billing (Blaze) y desplegar un servidor en Cloud Run (preparé `server/Dockerfile`), luego configurar el dominio o reescribir.
- Usar un host alternativo (Netlify, Vercel, Surge) — requiere cuentas y configuración de CI/CD.

Si quieres, preparo ahora mismo:
- Un paquete para desplegar en Cloud Run (Dockerfile + `gcloud run deploy` commands). Necesitarás habilitar facturación/API.
- Un ZIP listo para subir a Netlify/Surge o instrucciones detalladas para publicar en otro host.
- Un resumen listo para adjuntar a un ticket a Firebase Support (texto y pasos).

---
Generado automáticamente por el asistente; incluye timestamps de los despliegues y la salida CLI en los logs del terminal.
