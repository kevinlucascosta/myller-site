import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';
import { env } from '../config/env.js';

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

export function getPrisma(): PrismaClient {
  if (globalForPrisma.prisma) return globalForPrisma.prisma;

  const connectionString = env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      'DATABASE_URL não configurada. O Prisma Client ficará disponível após configurar o PostgreSQL (etapa autorizada).',
    );
  }

  // Adapter PostgreSQL (Prisma 7). Não conecta no boot; conexão ocorre sob demanda.
  const adapter = new PrismaPg({ connectionString });
  const client = new PrismaClient({
    adapter,
    log: env.isProduction ? ['error'] : ['warn', 'error'],
  });

  if (!env.isProduction) {
    globalForPrisma.prisma = client;
  }

  return client;
}

// Proxy lazy: não instancia Prisma/adapter no import/boot (health funciona sem DB).
export const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = getPrisma() as unknown as Record<PropertyKey, unknown>;
    const value = client[prop];
    return typeof value === 'function' ? (value as Function).bind(client) : value;
  },
});
