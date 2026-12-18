import 'dotenv/config';
import { defineConfig } from 'prisma/config';

// Neon/Vercel: prefira URL direta (sem pooler) para CLI/migrations.
// O app em runtime usa DATABASE_URL (pooler) via backend/src/config/env.ts.
const databaseUrl =
  process.env.DATABASE_URL_UNPOOLED ??
  process.env.DIRECT_URL ??
  process.env.DATABASE_URL ??
  '';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  // Sem banco conectado, URL pode ficar vazia: `prisma generate` funciona.
  // Comandos que exigem conexão real (migrate/db push/studio) exigirão URL válida.
  datasource: {
    url: databaseUrl,
  },
});
