import { Request, Response, NextFunction } from 'express';

export function errorHandler(
  err: any,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  next: NextFunction
) {
  const isPrismaError =
    err?.name?.includes('PrismaClient') ||
    (typeof err?.code === 'string' && err.code.startsWith('P'));

  if (isPrismaError) {
    console.warn(`Database Operation Notice [${err?.code || err?.name || 'ORM'}]:`, err?.message || err);
    return res.status(err?.statusCode || 400).json({
      success: false,
      error: 'Database operation notice',
      details: err?.message || 'Prisma request exception handled',
      code: err?.code || 'DB_ERROR',
    });
  }

  console.error('Server Request Error:', err?.message || err);

  const statusCode = err?.statusCode || 500;
  const message = err?.message || 'Internal Server Error';

  res.status(statusCode).json({
    error: message,
    stack: process.env.NODE_ENV === 'development' ? err?.stack : undefined,
  });
}

