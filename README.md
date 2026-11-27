# Semáforo PL

Sistema web interno para la Dirección de Padrón y Licencias del Gobierno Municipal de Tonalá, Jalisco. Permite iniciar sesión con número de empleado y clave, capturar solicitudes con apoyo de OCR en el navegador, turnar oficios a dependencias por correo y dar seguimiento con un semáforo de días hábiles.

> Proyecto creado en la carpeta `semaforo-pl/` dentro de `ISW26`, sin modificar el proyecto `siget-tonala`. Todos los nombres, correos y datos son **ficticios y de demostración**; no representan requisitos oficiales.

## Stack y costos

- Next.js 15 (App Router), React 19, TypeScript estricto, Tailwind CSS 3.4.
- MongoDB Atlas plan **M0 (gratuito)** con el driver oficial `mongodb`, cliente cacheado en `globalThis`.
- `bcryptjs` para contraseñas; `jose` (JWT HS256) en cookie `httpOnly`; `zod` para validación.
- `tesseract.js` v5 en el **navegador** (español), con archivos locales en `/public/tesseract` generados por `npm run setup:ocr`. Sin CDN.
- `pdf-lib` para validar PDF de una página; `nodemailer` para Gmail SMTP; `lucide-react` para iconos.
- `vitest` para pruebas unitarias (OCR y semáforo). Sin servicios de pago.

## Configuración

1. Crea un cluster **M0 gratuito** en [MongoDB Atlas](https://www.mongodb.com/atlas/database), un usuario con rol `Read and write to any database` y agrega tu IP en *Network Access*. Copia la cadena `mongodb+srv://…`.
2. Copia `.env.example` a `.env.local` y completa:

   | Variable | Uso |
   | --- | --- |
   | `MONGODB_URI` | Cadena de conexión de Atlas (obligatoria). |
   | `MONGODB_DB` | Base de datos; por defecto `semaforo_pl`. |
   | `SESSION_SECRET` | Secreto HS256, mínimo 32 caracteres. |
   | `GMAIL_USER` | Cuenta de Gmail desde la que salen los oficios. |
   | `GMAIL_APP_PASSWORD` | Contraseña de aplicación de 16 caracteres de Google (no la contraseña normal). |

   Para obtener la contraseña de aplicación: activa la **verificación en dos pasos** en tu cuenta de Google, entra en *Seguridad → Contraseñas de aplicación*, genera una nueva y pégala en `GMAIL_APP_PASSWORD`.

   Si Gmail no está configurado o falla, el oficio se guarda igual con estado `error` y la aplicación sigue funcionando.

3. Instala, prepara el OCR y siembra la base:

   ```powershell
   npm install
   npm run setup:ocr
   npm run seed
   npm run dev
   ```

   Abre <http://localhost:3000>. El middleware redirige a `/login`.

## Usuarios de prueba (`npm run seed`)

| Número de empleado | Clave | Rol |
| --- | --- | --- |
| `EMP-001` | `Tonala26` | administrador |
| `EMP-002` | `Padrn026` | capturista |

La semilla es idempotente: actualiza usuarios y dependencias, respeta los festivos ya editados y solo inserta trámites, solicitudes, oficios y correos de ejemplo si esas colecciones están vacías.

## Datos de demostración del semáforo

Para ver los cuatro colores a la vez sin esperar semanas, ejecuta:

```powershell
npm run demo-data
```

Carga cuatro solicitudes y cuatro oficios (`DEMO-…` en el folio de solicitud) enviados exactamente **5, 25, 33 y 40 días hábiles atrás**, con sus correos registrados y una entrada en la bitácora:

| Días hábiles | Oficio | Color |
| --- | --- | --- |
| 5 | Ecología | verde |
| 25 | Inspección y Reglamentos | amarillo |
| 33 | Protección Civil | rojo |
| 40 | Bomberos | morado |

El script calcula las fechas hacia atrás con la misma regla que `calcularDiasHabiles` (zona `America/Mexico_City`, sin sábados, domingos ni festivos configurados) y usa `$inc` atómico para los folios, igual que el flujo real. Es repetible: al volver a ejecutarlo reemplaza sus propios registros (`demo: true`) en vez de duplicarlos. Después abre `/seguimiento` para ver las cuatro leyendas y la tabla con los cuatro colores.

## Nueva solicitud (4 pasos)

1. **Documento:** arrastrar y soltar, o seleccionar JPG/PNG/WEBP o PDF de una página (máximo 5 MB), con vista previa.
2. **Lectura OCR:** `tesseract.js` en el navegador, idioma `spa`, con progreso real del worker. Nunca se ejecuta en el servidor.
3. **Revisión editable:** folio, establecimiento, giro, domicilio y propietario. Los campos con confianza < 80 % o no detectados llevan la marca «Requiere validación».
4. **Confirmación y envío:** dentro de este paso hay dos sub-pantallas:
   - **Selección:** confirmar los datos y elegir una o varias dependencias destinatarias. Al generar, se crea la solicitud (estado `Recibida`) y **un oficio por dependencia** con folio consecutivo (`ECO-2026-1`, `INS-2026-1`, `PC-2026-1`, `BOM-2026-1`).
   - **Revisión final:** se muestran los folios, destinatarios y el HTML exacto de cada oficio. Nada se envía hasta presionar «Enviar oficios». Después se muestra el resultado por oficio.

Si el OCR falla, «Capturar a mano» lleva al mismo formulario sin bloquear el flujo. Los folios consecutivos usan un `$inc` atómico en `contadores` con clave `oficio:<SIGLAS>:<AÑO>`. Volver a revisar reutiliza los folios pendientes, sin dejar huecos.

## Dependencias

`/dependencias` lista y permite crear/editar (solo administrador) nombre, siglas y correo de cada dependencia. Las siglas generan el prefijo del folio. Las cuatro iniciales son Ecología (ECO), Inspección y Reglamentos (INS), Protección Civil (PC) y Bomberos (BOM).

## Correos enviados

Cada envío se guarda en `correos` con `asunto`, `destinatario`, `cuerpo` (HTML del oficio), `fecha` y `estado` (`enviado` o `error`), más el motivo del error si lo hubo. `/correos` muestra el registro con vista previa desplegable del oficio en un `iframe`. Un fallo de SMTP **nunca** rompe la app: se persiste el error y se muestra en la pantalla y en la bitácora.

## Seguimiento (semáforo)

`/seguimiento` calcula días hábiles desde `enviadoAt` (o desde `creadoEn` si el envío falló o está pendiente) hasta hoy, excluyendo sábados, domingos y la lista editable de festivos de la misma pantalla (solo administrador puede editarla).

| Color | Etiqueta | Días hábiles |
| --- | --- | --- |
| Verde | En tiempo | hasta 20 |
| Amarillo | Por vencer | 21 a 29 |
| Rojo | Vencido | 30 a 37 |
| Morado | Crítico | 38 o más |

Las leyendas con sus cuatro colores aparecen arriba de la tabla. El estado nunca depende solo del color: también se muestra la etiqueta y el número de días. Las funciones puras `calcularDiasHabiles` y `colorSemaforo` viven en `src/lib/semaforo.ts` y sus pruebas cubren los límites 20/21, 29/30, 37/38, fines de semana y festivos.

El botón **Simular respuesta** marca el oficio como `respondido` y lo saca del semáforo. La acción queda en la bitácora.

## Bitácora

`/bitacora` muestra quién hizo qué y cuándo: creación/edición de dependencias, altas y bajas de festivos, generación de oficios, envíos (con cuántos salieron) y respuestas simuladas. Se guarda en la colección `bitacora` con `actorId`, `actorNombre`, `accion`, `detalles` y `creadoEn`.

## Rutas

- Públicas: `/login`, `/api/auth/login`, `/api/auth/logout`.
- Protegidas: `/`, `/solicitudes`, `/solicitudes/nueva`, `/dependencias`, `/seguimiento`, `/correos`, `/bitacora`, `/tramites`, `/ayuda`.
- API protegidas: `/api/dependencias` (admin), `/api/festivos` (admin), `/api/oficios/generar`, `/api/oficios/enviar`, `/api/oficios/responder`, `/api/solicitudes`.

Todas validan sesión en servidor; las dos de configuración además exigen rol `administrador`. La cookie expira a las 8 horas, es `httpOnly`, `SameSite=Lax` y `Secure` en producción.

## Verificación

```powershell
npm run lint
npm run typecheck
npm test
npm run build
```

## Limitaciones conocidas

- El archivo del documento no se almacena: en MongoDB solo se guardan nombre, MIME y tamaño.
- La confianza del OCR es heurística (basada en las palabras que informa Tesseract), por eso la confirmación humana es obligatoria.
- No ejecuté el OCR de extremo a extremo en un navegador real; verifiqué compilación y que los recursos locales se sirvan sin autenticación.
- El envío SMTP real depende de una contraseña de aplicación de Gmail; sin ella los envíos se registran como `error`. No pude probar un envío real porque `.env.local` no tiene credenciales de Gmail en este entorno.
- Los correos de ejemplo de la semilla son datos ficticios, no envíos reales.
- No hay límite de intentos de acceso ni notificaciones automáticas programadas; el semáforo se calcula al abrir la pantalla.
- `npm audit` reporta 2 avisos (1 moderado en Next 15 y 1 alto en `postcss` transitivo). La corrección propuesta exige migrar a Next 16, fuera de la versión solicitada.
- La paleta y la composición son propias de este proyecto.
