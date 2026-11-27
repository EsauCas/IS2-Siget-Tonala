import dotenv from 'dotenv';
import { MongoClient } from 'mongodb';
import { hash } from 'bcryptjs';

dotenv.config({ path: '.env.local' });

const uri = process.env.MONGODB_URI;
if (!uri || uri.includes('USUARIO:CONTRASENA')) {
  console.error('Configura MONGODB_URI con tu cadena real de MongoDB Atlas en .env.local.');
  process.exit(1);
}

const dbName = process.env.MONGODB_DB || 'semaforo_pl';
const ahora = new Date();
const diasAtras = (dias) => new Date(ahora.getTime() - dias * 86_400_000).toISOString();

const usuarios = [
  {
    numeroEmpleado: 'EMP-001',
    nombre: 'María Elena Ruiz',
    rol: 'administrador',
    clave: 'Tonala26',
  },
  {
    numeroEmpleado: 'EMP-002',
    nombre: 'Jorge Alberto Paredes',
    rol: 'capturista',
    clave: 'Padrn026',
  },
];

const tramites = [
  ['SPL-2026-001', 'Ana María López', 'Licencia comercial', 'Padrón', 'En recepción', 1, ''],
  ['SPL-2026-002', 'Carlos Ramírez', 'Cambio de domicilio', 'Padrón', 'En revisión', 2, ''],
  ['SPL-2026-003', 'Lucía Fernández', 'Permiso de funcionamiento', 'Licencias', 'Observado', 3, 'Falta completar el teléfono de contacto.'],
  ['SPL-2026-004', 'Miguel Torres', 'Licencia comercial', 'Licencias', 'Aprobado', 5, ''],
  ['SPL-2026-005', 'Rosa Hernández', 'Actualización de giro', 'Padrón', 'En revisión', 7, ''],
  ['SPL-2026-006', 'Javier Ortega', 'Cambio de domicilio', 'Licencias', 'Rechazado', 9, 'Documentación incompleta; puede presentarse de nuevo.'],
];

const client = new MongoClient(uri);

try {
  await client.connect();
  const db = client.db(dbName);

  const coleccionUsuarios = db.collection('usuarios');
  await coleccionUsuarios.createIndex({ numeroEmpleado: 1 }, { unique: true });
  for (const usuario of usuarios) {
    const passwordHash = await hash(usuario.clave, 12);
    await coleccionUsuarios.updateOne(
      { numeroEmpleado: usuario.numeroEmpleado },
      {
        $set: {
          nombre: usuario.nombre,
          rol: usuario.rol,
          passwordHash,
          actualizadoEn: ahora.toISOString(),
        },
        $setOnInsert: { creadoEn: ahora.toISOString() },
      },
      { upsert: true },
    );
  }

  const coleccionTramites = db.collection('tramites');
  await coleccionTramites.createIndex({ folio: 1 }, { unique: true });
  let insertados = 0;
  if ((await coleccionTramites.countDocuments()) === 0) {
    const resultado = await coleccionTramites.insertMany(
      tramites.map(([folio, nombre, tipo, dependencia, estatus, dias, observaciones]) => ({
        folio,
        nombreSolicitante: nombre,
        tipoTramite: tipo,
        dependencia,
        estatus,
        observaciones,
        fechaRegistro: diasAtras(dias),
        ultimaActualizacion: diasAtras(Math.max(0, dias - 1)),
        creadoEn: ahora.toISOString(),
      })),
    );
    insertados = resultado.insertedCount;
  }

  const coleccionSolicitudes = db.collection('solicitudes');
  await coleccionSolicitudes.createIndex({ folio: 1 }, { unique: true });
  if ((await coleccionSolicitudes.countDocuments()) === 0) {
    const confianzasAltas = {
      folio: 96,
      nombreEstablecimiento: 91,
      giro: 88,
      domicilio: 92,
      propietario: 94,
    };
    await coleccionSolicitudes.insertMany([
      {
        folio: 'SOL-2026-101',
        nombreEstablecimiento: 'Panadería La Esperanza',
        giro: 'Panadería y pastelería',
        domicilio: 'Calle Hidalgo 45, Col. Centro',
        propietario: 'María Guadalupe Pérez',
        estado: 'Recibida',
        fuente: 'ocr',
        confianzas: { ...confianzasAltas, giro: 62 },
        documento: { nombre: 'solicitud-101.pdf', mime: 'application/pdf', tamano: 182004 },
        creadoEn: diasAtras(1),
        actualizadoEn: diasAtras(1),
      },
      {
        folio: 'SOL-2026-102',
        nombreEstablecimiento: 'Ferretería El Tornillo',
        giro: 'Venta de materiales',
        domicilio: 'Av. Reforma 890, Col. Reforma',
        propietario: 'Carlos Alberto Ruiz',
        estado: 'En revisión',
        fuente: 'manual',
        confianzas: { folio: 0, nombreEstablecimiento: 0, giro: 0, domicilio: 0, propietario: 0 },
        documento: { nombre: 'solicitud-102.png', mime: 'image/png', tamano: 241100 },
        creadoEn: diasAtras(3),
        actualizadoEn: diasAtras(2),
      },
    ]);
  }

  const dependencias = [
    { nombre: 'Ecología', siglas: 'ECO', correo: 'ecologia@tonala.gob.mx' },
    { nombre: 'Inspección y Reglamentos', siglas: 'INS', correo: 'inspeccion@tonala.gob.mx' },
    { nombre: 'Protección Civil', siglas: 'PC', correo: 'proteccion.civil@tonala.gob.mx' },
    { nombre: 'Bomberos', siglas: 'BOM', correo: 'bomberos@tonala.gob.mx' },
  ];
  const coleccionDependencias = db.collection('dependencias');
  await coleccionDependencias.createIndex({ siglas: 1 }, { unique: true });
  for (const dependencia of dependencias) {
    await coleccionDependencias.updateOne(
      { siglas: dependencia.siglas },
      {
        $set: { ...dependencia, actualizadoEn: ahora.toISOString() },
        $setOnInsert: { creadoEn: ahora.toISOString() },
      },
      { upsert: true },
    );
  }

  // $setOnInsert respeta los festivos que el personal haya editado desde la pantalla.
  await db.collection('configuracion').updateOne(
    { _id: 'festivos' },
    {
      $setOnInsert: {
        fechas: ['2026-01-01', '2026-05-01', '2026-09-15', '2026-11-02', '2026-12-25'],
      },
    },
    { upsert: true },
  );

  let oficiosInsertados = 0;
  const coleccionOficios = db.collection('oficios');
  if ((await coleccionOficios.countDocuments()) === 0) {
    const ejemplo = await coleccionSolicitudes
      .find({ folio: { $in: ['SOL-2026-101', 'SOL-2026-102'] } })
      .toArray();
    const porFolio = new Map(ejemplo.map((solicitud) => [solicitud.folio, solicitud]));
    const solicit101 = porFolio.get('SOL-2026-101');
    const solicit102 = porFolio.get('SOL-2026-102');

    const oficios = [];
    if (solicit101) {
      oficios.push({
        folio: 'ECO-2026-1',
        solicitudId: solicit101._id.toHexString(),
        solicitudFolio: solicit101.folio,
        dependenciaId: 'semilla-eco',
        dependenciaNombre: 'Ecología',
        siglas: 'ECO',
        destinatario: 'ecologia@tonala.gob.mx',
        asunto: 'Oficio ECO-2026-1 · Solicitud SOL-2026-101 — Panadería La Esperanza',
        cuerpo: '<div style="font-family:Georgia,serif;color:#2B1B12;"><h2>Oficio ECO-2026-1</h2><p>Se remite la solicitud SOL-2026-101 de Panadería La Esperanza para su revisión.</p></div>',
        estado: 'enviado',
        creadoEn: diasAtras(4),
        enviadoAt: diasAtras(3),
        respondidoEn: null,
        correoId: null,
        errorMotivo: '',
      });
    }
    if (solicit102) {
      oficios.push({
        folio: 'INS-2026-1',
        solicitudId: solicit102._id.toHexString(),
        solicitudFolio: solicit102.folio,
        dependenciaId: 'semilla-ins',
        dependenciaNombre: 'Inspección y Reglamentos',
        siglas: 'INS',
        destinatario: 'inspeccion@tonala.gob.mx',
        asunto: 'Oficio INS-2026-1 · Solicitud SOL-2026-102 — Ferretería El Tornillo',
        cuerpo: '<div style="font-family:Georgia,serif;color:#2B1B12;"><h2>Oficio INS-2026-1</h2><p>Se remite la solicitud SOL-2026-102 de Ferretería El Tornillo para su revisión.</p></div>',
        estado: 'enviado',
        creadoEn: diasAtras(30),
        enviadoAt: diasAtras(29),
        respondidoEn: null,
        correoId: null,
        errorMotivo: '',
      });
      oficios.push({
        folio: 'PC-2026-1',
        solicitudId: solicit102._id.toHexString(),
        solicitudFolio: solicit102.folio,
        dependenciaId: 'semilla-pc',
        dependenciaNombre: 'Protección Civil',
        siglas: 'PC',
        destinatario: 'proteccion.civil@tonala.gob.mx',
        asunto: 'Oficio PC-2026-1 · Solicitud SOL-2026-102 — Ferretería El Tornillo',
        cuerpo: '<div style="font-family:Georgia,serif;color:#2B1B12;"><h2>Oficio PC-2026-1</h2><p>Se remite la solicitud SOL-2026-102 de Ferretería El Tornillo para su revisión.</p></div>',
        estado: 'enviado',
        creadoEn: diasAtras(48),
        enviadoAt: diasAtras(47),
        respondidoEn: null,
        correoId: null,
        errorMotivo: '',
      });
    }

    if (oficios.length > 0) {
      const insertadosOficios = await coleccionOficios.insertMany(oficios);
      oficiosInsertados = insertadosOficios.insertedCount;

      const correos = insertadosOficios.insertedIds;
      await db.collection('correos').insertMany(
        oficios.map((oficio, indice) => {
          const id = correos[indice];
          return {
            oficioId: id.toHexString(),
            oficioFolio: oficio.folio,
            asunto: oficio.asunto,
            destinatario: oficio.destinatario,
            cuerpo: oficio.cuerpo,
            fecha: oficio.enviadoAt,
            estado: 'enviado',
            errorMotivo: '',
          };
        }),
      );
      for (const siglas of ['ECO', 'INS', 'PC']) {
        await db.collection('contadores').updateOne(
          { _id: `oficio:${siglas}:${ahora.getFullYear()}` },
          { $setOnInsert: { valor: 1, creadoEn: ahora.toISOString() } },
          { upsert: true },
        );
      }
    }
  }

  console.log(`Semilla lista en la base "${dbName}".`);
  console.log(`Usuarios: ${usuarios.map((u) => `${u.numeroEmpleado} / ${u.clave}`).join(' | ')}`);
  console.log(`Trámites de ejemplo insertados: ${insertados} (0 si la colección ya tenía datos).`);
  console.log('Solicitudes de ejemplo: 2 (solo si la colección estaba vacía).');
  console.log(`Dependencias de ejemplo: ${dependencias.length} (se actualizan al repetir la semilla).`);
  console.log(`Oficios y correos de ejemplo: ${oficiosInsertados} (solo si oficios estaba vacío).`);
} catch (error) {
  console.error('No se pudo completar la semilla:', error);
  process.exitCode = 1;
} finally {
  await client.close();
}
