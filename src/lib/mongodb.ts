import { MongoClient, type Db } from 'mongodb';

declare global {
  // El nombre es exclusivo de este proyecto para no chocar con otras apps del mismo proceso.
  // eslint-disable-next-line no-var
  var __semaforoPlClientPromise: Promise<MongoClient> | undefined;
}

function cliente(): Promise<MongoClient> {
  if (!globalThis.__semaforoPlClientPromise) {
    const uri = process.env.MONGODB_URI;
    if (!uri || uri.includes('USUARIO:CONTRASENA')) {
      throw new Error('Configura MONGODB_URI con tu cadena de conexión real en .env.local.');
    }
    const client = new MongoClient(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 8000,
    });
    // En desarrollo Next recarga módulos: conservamos la promesa en globalThis.
    globalThis.__semaforoPlClientPromise = client.connect();
  }
  return globalThis.__semaforoPlClientPromise;
}

export async function getDb(): Promise<Db> {
  const nombre = process.env.MONGODB_DB || 'semaforo_pl';
  return (await cliente()).db(nombre);
}
