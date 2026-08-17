import { PrismaClient } from '@prisma/client';

const NEW_DATABASE_URL = 'mysql://u619498811_live_survey:*1VQ%7CzqP@62.72.28.32:3306/u619498811_live_survey';

function getValidDatabaseUrl(): string {
  const envUrl = process.env.DATABASE_URL;
  if (envUrl && typeof envUrl === 'string' && envUrl.trim().startsWith('mysql://')) {
    if (envUrl.includes('103.25.128.136') || envUrl.includes('136.25.128.136') || envUrl.includes('salvage')) {
      return NEW_DATABASE_URL;
    }
    return envUrl.trim();
  }
  return NEW_DATABASE_URL;
}

const dbUrl = getValidDatabaseUrl();
process.env.DATABASE_URL = dbUrl;

let prisma: PrismaClient;

if (process.env.NODE_ENV === 'production') {
  prisma = new PrismaClient({
    datasources: {
      db: {
        url: dbUrl,
      },
    },
  });
} else {
  // Prevent multiple instances of Prisma Client in dev mode during hot-reloads
  const globalWithPrisma = global as typeof globalThis & {
    prisma?: PrismaClient;
  };
  if (!globalWithPrisma.prisma) {
    globalWithPrisma.prisma = new PrismaClient({
      datasources: {
        db: {
          url: dbUrl,
        },
      },
    });
  }
  prisma = globalWithPrisma.prisma;
}

export default prisma;
