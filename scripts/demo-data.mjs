/**
 * Carga solicitudes, oficios y correos de demostración con envíos separados por
 * 5, 25, 33 y 40 días hábiles, para ver los cuatro colores del semáforo a la vez.
 *
 * El cálculo de fechas replica la función pura `calcularDiasHabiles` de
 * src/lib/semaforo.ts (misma zona horaria y mismas reglas de exclusión).
 * Ejecutar después de `npm run seed`: npm run demo-data
 */
import dotenv from 'dotenv';
import { MongoClient } from 'mongodb';

dotenv.config({ path: '.env.local' });

const uri = process.env.MONGODB_URI;
if (!uri || uri.includes('USUARIO:CONTRASENA')) {
  console.error('Configura MONGODB_URI con tu cadena real de MongoDB Atlas en .env.local.');
  process.exit(1);
}

const dbName = process.env.MONGODB_DB || 'semaforo_pl';
const anio = new Date().getFullYear();
const ahora = new Date().toISOString();

const dependenciasBase = [
  { nombre: 'Ecología', siglas: 'ECO', correo: 'ecologia@tonala.gob.mx' },
  { nombre: 'Inspección y Reglamentos', siglas: 'INS', correo: 'inspeccion@tonala.gob.mx' },
  { nombre: 'Protección Civil', siglas: 'PC', correo: 'proteccion.civil@tonala.gob.mx' },
  { nombre: 'Bomberos', siglas: 'BOM', correo: 'bomberos@tonala.gob.mx' },
];

const festivosPorDefecto = ['2026-01-01', '2026-05-01', '2026-09-15', '2026-11-02', '2026-12-25'];

/** Clave YYYY-MM-DD en hora de Tonalá (America/Mexico_City). */
function claveDia(valor) {
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return '';
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Mexico_City',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
    .formatToParts(fecha)
    .filter((parte) => parte.type !== 'literal');
  const mapa = Object.fromEntries(partes.map((parte) => [parte.type, parte.value]));
  if (!mapa.year || !mapa.month || !mapa.day) return '';
  return `${mapa.year}-${mapa.month}-${mapa.day}`;
}

function esDiaHabil(clave, festivos) {
  const diaSemana = new Date(`${clave}T00:00:00Z`).getUTCDay();
  return diaSemana !== 0 && diaSemana !== 6 && !festivos.has(clave);
}

/** Devuelve el mediodía (UTC) del día que deja exactamente `dias` hábiles hasta hoy. */
function fechaHaceDiasHabiles(dias, festivos) {
  const hoy = claveDia(new Date());
  let actual = Date.parse(`${hoy}T00:00:00Z`);
  let contados = 0;

  while (contados < dias) {
    actual -= 86_400_000;
    const clave = new Date(actual).toISOString().slice(0, 10);
    if (esDiaHabil(clave, festivos)) contados += 1;
  }

  // Mediodía UTC = misma fecha civil en America/Mexico_City, sin cruces de día.
  return `${new Date(actual).toISOString().slice(0, 10)}T12:00:00.000Z`;
}

const escenarios = [
  {
    dias: 5,
    siglas: 'ECO',
    color: 'verde',
    etiqueta: 'En tiempo',
    establecimiento: 'Panadería La Esperanza',
    giro: 'Panadería y pastelería',
  },
  {
    dias: 25,
    siglas: 'INS',
    color: 'amarillo',
    etiqueta: 'Por vencer',
    establecimiento: 'Ferretería El Tornillo',
    giro: 'Venta de materiales',
  },
  {
    dias: 33,
    siglas: 'PC',
    color: 'rojo',
    etiqueta: 'Vencido',
    establecimiento: 'Taquería La Esquina',
    giro: 'Venta de alimentos',
  },
  {
    dias: 40,
    siglas: 'BOM',
    color: 'morado',
    etiqueta: 'Crítico',
    establecimiento: 'Papelería Las Rosas',
    giro: 'Venta de papelería',
  },
];

const client = new MongoClient(uri);

try {
  await client.connect();
  const db = client.db(dbName);

  const coleccionDependencias = db.collection('dependencias');
  await coleccionDependencias.createIndex({ siglas: 1 }, { unique: true });
  for (const dependencia of dependenciasBase) {
    await coleccionDependencias.updateOne(
      { siglas: dependencia.siglas },
      {
        $set: { ...dependencia, actualizadoEn: ahora },
        $setOnInsert: { creadoEn: ahora },
      },
      { upsert: true },
    );
  }

  await db.collection('configuracion').updateOne(
    { _id: 'festivos' },
    { $setOnInsert: { fechas: festivosPorDefecto } },
    { upsert: true },
  );
  const configuracion = await db.collection('configuracion').findOne({ _id: 'festivos' });
  const festivos = new Set(configuracion?.fechas ?? festivosPorDefecto);

  const coleccionSolicitudes = db.collection('solicitudes');
  await coleccionSolicitudes.createIndex({ folio: 1 }, { unique: true });
  const coleccionOficios = db.collection('oficios');
  const coleccionCorreos = db.collection('correos');
  const coleccionContadores = db.collection('contadores');
  const coleccionBitacora = db.collection('bitacora');

  // Repetible: primero se retiran solo los documentos generados por este script.
  await coleccionSolicitudes.deleteMany({ demo: true });
  await coleccionOficios.deleteMany({ demo: true });
  await coleccionCorreos.deleteMany({ demo: true });
  await coleccionBitacora.deleteMany({ demo: true });

  const confianzas = { folio: 96, nombreEstablecimiento: 92, giro: 88, domicilio: 91, propietario: 94 };
  const resumen = [];

  for (const escenario of escenarios) {
    const dependencia = await coleccionDependencias.findOne({ siglas: escenario.siglas });
    if (!dependencia) throw new Error(`Falta la dependencia ${escenario.siglas}.`);

    const folioSolicitud = `DEMO-${escenario.siglas}-${anio}`;
    const datosSolicitud = {
      folio: folioSolicitud,
      nombreEstablecimiento: escenario.establecimiento,
      giro: escenario.giro,
      domicilio: 'Av. Juárez 123, Col. Centro, Tonalá',
      propietario: 'Persona de demostración',
      fuente: 'manual',
      confianzas,
      documento: { nombre: `demo-${escenario.siglas}.pdf`, mime: 'application/pdf', tamano: 128000 },
      estado: 'Recibida',
      creadoEn: ahora,
      actualizadoEn: ahora,
      demo: true,
    };
    const solicitud = await coleccionSolicitudes.insertOne(datosSolicitud);

    const contador = await coleccionContadores.findOneAndUpdate(
      { _id: `oficio:${escenario.siglas}:${anio}` },
      { $inc: { valor: 1 }, $setOnInsert: { creadoEn: ahora } },
      { upsert: true, returnDocument: 'after' },
    );
    const folioOficio = `${escenario.siglas}-${anio}-${contador?.valor ?? 1}`;
    const enviadoAt = fechaHaceDiasHabiles(escenario.dias, festivos);
    const asunto = `Oficio ${folioOficio} · Solicitud ${folioSolicitud} — ${escenario.establecimiento}`;
    const cuerpo = `<div style="font-family:Georgia,serif;color:#2B1B12;font-size:16px;line-height:1.6;"><p style="color:#6E4029;font-weight:bold;">Dirección de Padrón y Licencias · Tonalá, Jalisco</p><h2>Oficio ${folioOficio}</h2><p>Estimado personal de <strong>${dependencia.nombre}</strong>:</p><p>Se remite para su revisión la solicitud <strong>${folioSolicitud}</strong> de <strong>${escenario.establecimiento}</strong>, giro ${escenario.giro}.</p><p>Atentamente,<br/><strong>Sistema Semáforo PL</strong></p></div>`;

    const oficio = await coleccionOficios.insertOne({
      folio: folioOficio,
      solicitudId: solicitud.insertedId.toHexString(),
      solicitudFolio: folioSolicitud,
      dependenciaId: dependencia._id.toHexString(),
      dependenciaNombre: dependencia.nombre,
      siglas: escenario.siglas,
      destinatario: dependencia.correo,
      asunto,
      cuerpo,
      estado: 'enviado',
      creadoEn: ahora,
      enviadoAt,
      respondidoEn: null,
      correoId: null,
      errorMotivo: '',
      demo: true,
    });

    await coleccionCorreos.insertOne({
      oficioId: oficio.insertedId.toHexString(),
      oficioFolio: folioOficio,
      asunto,
      destinatario: dependencia.correo,
      cuerpo,
      fecha: enviadoAt,
      estado: 'enviado',
      errorMotivo: '',
      demo: true,
    });

    resumen.push({ folio: folioOficio, dias: escenario.dias, color: escenario.color, etiqueta: escenario.etiqueta });
  }

  await coleccionBitacora.insertOne({
    actorId: 'demo',
    actorNombre: 'Datos de demostración',
    accion: 'Cargó datos de demostración',
    detalles: `4 oficios con ${resumen.map((item) => `${item.dias} días (${item.color})`).join(', ')}`,
    creadoEn: ahora,
    demo: true,
  });

  console.log(`Datos de demostración cargados en la base "${dbName}".`);
  console.log('Oficios listos para /seguimiento:');
  for (const item of resumen) {
    console.log(`  ${item.folio} · ${item.dias} días hábiles · ${item.color} (${item.etiqueta})`);
  }
  console.log('Los registros llevan el campo demo:true; al repetir el script se reemplazan, no se duplican.');
} catch (error) {
  console.error('No se pudieron cargar los datos de demostración:', error);
  process.exitCode = 1;
} finally {
  await client.close();
}
