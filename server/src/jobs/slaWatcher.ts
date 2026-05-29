import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export function startSlaWatcher() {
  setInterval(async () => {
    try {
      const breached = await prisma.feedback.findMany({
        where: {
          slaDeadline: { lt: new Date() },
          slaBreached: false,
          status: { notIn: ['RESOLVED', 'CLOSED'] },
        },
      });
      for (const f of breached) {
        await prisma.feedback.update({
          where: { id: f.id },
          data: { slaBreached: true },
        });
        await prisma.workflowEvent.create({
          data: {
            feedbackId: f.id,
            eventType: 'SLA_BREACHED',
            performedBy: 'system',
            notes: 'SLA deadline passed without resolution',
          },
        });
      }
      await prisma.communication.updateMany({
        where: { status: 'PENDING', sentAt: null },
        data: { status: 'SENT', sentAt: new Date() },
      });
    } catch (err) {
      console.error('SLA watcher error:', err);
    }
  }, 60_000);
}
