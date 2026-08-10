import prisma from '../lib/prisma';

export async function createSystemAlert(data: {
  alert_type: string;
  severity?: string;
  source: string;
  message: string;
  status?: string;
}) {
  try {
    return await prisma.systemAlert.create({
      data: {
        alert_type: data.alert_type,
        severity: data.severity || 'INFO',
        source: data.source,
        message: data.message,
        status: data.status || 'PROCESSED',
      },
    });
  } catch (err) {
    console.warn('System alert create fallback (ignoring primary constraint or DB error):', (err as Error).message);
    return null;
  }
}
