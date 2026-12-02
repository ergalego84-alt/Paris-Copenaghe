# Revisión y cambios aplicados · París–Copenhague

Fecha de paquete: 30-11-2026

## Cambios realizados en esta entrega

- Se unificó la versión autenticada y colaborativa en la raíz publicable del proyecto. La raíz incluye `firebase-shared.js`, `firestore.rules`, la guía principal y el modo visita.
- Se eliminó del paquete la duplicación de la carpeta de proyecto anidada: al publicar, la raíz del ZIP es la carpeta que debe subirse a GitHub Pages.
- La guía principal mantiene `FIREBASE_CONFIGURED=true` y `FIREBASE_SYNC_ENABLED=true` y carga `firebase-shared.js`.
- Se conservó la autenticación Google, la lista de miembros autorizados y la separación de permisos de administrador/miembro. No se han abierto las reglas de Firestore.
- Se corrigió el aviso obsoleto que afirmaba que esta versión no autenticaba ni protegía las acciones de administración.
- Se actualizó el Service Worker para invalidar la caché antigua y mantener en la shell los archivos de sincronización y transporte.
- Se sustituyó el PDF de transportes: se eliminaron City Pass, pases de 24/48 horas y tarjetas de transporte para Copenhague. El plan indica billetes individuales de ida y vuelta aeropuerto ↔ København H, uno por trayecto y viajero (10 trayectos en total). No se inventan precios para Copenhague.
- Se mantuvieron Christianshavn y Christiania por la mañana.
- Se marcaron los vuelos SAS SK584 y SK587 de Marina, Irene y Juan Carlos como opciones provisionales pendientes de confirmación, sin seleccionar una alternativa ni modificar sus horarios como si estuvieran confirmados.

## Requisitos pendientes fuera del ZIP

1. En Firebase Authentication, habilitar Google.
2. Añadir `ergalego84-alt.github.io` a los dominios autorizados.
3. En Firestore, crear `config/bootstrap` con `adminEmail` igual al correo Google del administrador, en minúsculas.
4. Publicar las reglas de `firestore.rules` desde la raíz de este paquete.
5. Iniciar sesión con la cuenta administradora y, desde “Miembros autorizados”, invitar las otras cuatro cuentas Google. Cada viajero debe iniciar sesión con exactamente la cuenta invitada.
6. Verificar el indicador de sincronización desde los cinco dispositivos. No se puede verificar este paso desde el entorno de edición porque no hay acceso a Firebase Console ni a los cinco dispositivos.

## Limitación técnica conocida

Algunos estados compartidos (por ejemplo, gastos, checklist y propuestas) se escriben como documentos completos. Si dos personas editan el mismo estado casi simultáneamente, la última escritura puede prevalecer sobre la anterior. No se ha migrado automáticamente a documentos individuales/operaciones atómicas porque eso exige una migración de datos coordinada y podría sobrescribir el contenido ya existente.

## Seguridad y datos

Las claves de configuración web de Firebase se incluyen en el cliente, como es habitual en Firebase; la seguridad depende de Authentication y de las reglas de Firestore. No se han consultado ni modificado los datos alojados en Firebase. Tampoco se han revisado permisos de las carpetas enlazadas de Drive ni el historial público del repositorio.


## Corrección adicional de acceso Google · 02-12-2026

- Se añadió la recuperación del resultado OAuth de redirección mediante `getRedirectResult(auth)` antes de escuchar los cambios de sesión.
- Se configuró persistencia local del navegador con `browserLocalPersistence`.
- Se reforzó la selección del flujo móvil/escritorio y el fallback a redirección cuando el popup está bloqueado.
- Se incorporaron mensajes visibles para errores OAuth, dominios no autorizados, almacenamiento bloqueado y errores de permisos.
- Se actualizó el Service Worker a `paris-cph-v11` para invalidar la caché anterior.
- No se modificaron reglas de Firestore, documentos remotos ni datos locales del viaje.
- Pendiente de validación real en Android tras publicar el paquete.
