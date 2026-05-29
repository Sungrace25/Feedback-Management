import prisma from '../prisma';

export async function queueCommunication(
  feedbackId: string,
  type: string,
  body: string,
  channel: string,
  recipientRef?: string,
  subject?: string
): Promise<void> {
  await prisma.communication.create({
    data: {
      feedbackId,
      type,
      body,
      channel,
      recipientRef,
      subject,
      status: 'PENDING',
    },
  });
}

export async function flushPendingCommunications(): Promise<void> {
  await prisma.communication.updateMany({
    where: { status: 'PENDING', sentAt: null },
    data: { status: 'SENT', sentAt: new Date() },
  });
}
