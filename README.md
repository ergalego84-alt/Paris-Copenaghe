# Viaje a París y Copenhague · diciembre de 2026

## Publicación

La guía y el modo visita se publican en GitHub Pages. Firebase proporciona la sincronización compartida entre la guía clásica, la guía Norte y el modo visita.

## Activación segura de Firebase

La aplicación usa inicio de sesión con Google y el proyecto `viaje-paris-copenhague`. El archivo `firestore.rules` contiene las reglas limitadas por miembro y rol. Hasta publicar esas reglas, Firestore permanece cerrado.

En Firebase Console, completa esta configuración:

1. Authentication → Método de acceso: habilita Google y selecciona el correo de asistencia del proyecto.
2. Authentication → Configuración → Dominios autorizados: añade `ergalego84-alt.github.io`.
3. Firestore Database → Datos: crea la colección `config`, documento `bootstrap`, con el campo `adminEmail` y el correo Google del administrador en minúsculas. Este dato queda en Firebase y no en el repositorio público.
4. Firestore Database → Reglas: publica el contenido de `firestore.rules`.
5. Abre la web e inicia sesión con esa cuenta Google verificada. La aplicación crea su perfil de administrador al entrar por primera vez.
6. En la guía clásica, usa “Miembros autorizados” para invitar las cuatro cuentas Google restantes (cinco viajeros en total, contando al administrador).
7. Cada uno de los cinco viajeros debe abrir la web, entrar con la misma cuenta Google que ha sido autorizada y comprobar que el indicador muestre “Grupo sincronizado”.

Las reglas permiten que los miembros activos sincronicen checklist, gastos, propuestas, guía Norte y progreso del modo visita. Solo el administrador puede aprobar propuestas, cambiar nombres e invitar o desactivar miembros. El resto de las colecciones queda denegado.

## Datos y límites

La sincronización necesita conexión a Internet. Cada pantalla conserva una copia local para el uso sin conexión. La sesión de Firebase no convierte en privados los enlaces o archivos que alguien haya compartido públicamente; no guardes documentos de identidad, datos bancarios ni números de reserva en la web.

La previsión meteorológica se consulta en tiempo real al abrir la guía; es normal que solo cubra los días próximos al viaje.


## Importante para esta versión corregida

- La carpeta raíz del ZIP es la versión publicable. Incluye `index.html`, `firebase-shared.js`, `firestore.rules`, `sw.js` y la carpeta `visita/`. No publiques la antigua carpeta interior por separado.
- La sincronización está activada en el código, pero no puede quedar operativa hasta completar la configuración de Firebase indicada arriba y autorizar las cinco cuentas Google. No se ha podido comprobar desde este entorno el estado real de Authentication, las reglas publicadas ni los datos existentes en Firebase.
- Los estados de checklist, gastos, propuestas y nombres todavía usan algunos documentos compartidos completos. Si dos personas modifican el mismo bloque casi a la vez, puede prevalecer la última escritura. La solución completa requiere migrar a documentos por elemento/operaciones atómicas; no se ha hecho una migración automática para evitar perder datos existentes.
- Los vuelos de Marina, Irene y Juan Carlos están señalados como opción provisional pendiente de confirmación. No se han inventado ni seleccionado alternativas.
- En Copenhague no se recomienda ningún City Pass ni tarjeta de transporte: el plan es comprar billetes individuales de ida y vuelta para cada viajero entre el aeropuerto y København H.
