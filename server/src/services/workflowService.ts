import prisma from '../prisma';
import { queueCommunication } from './notificationService';

export async function acknowledgeFeedback(feedbackId: string, performedBy: string): Promise<void> {
  const feedback = await prisma.feedback.findUniqueOrThrow({ where: { id: feedbackId } });
  if (feedback.status !== 'NEW') throw new Error(`Cannot acknowledge feedback in status: ${feedback.status}`);
  await prisma.feedback.update({
    where: { id: feedbackId },
    data: { status: 'ACKNOWLEDGED', acknowledgedAt: new Date() },
  });
  await prisma.workflowEvent.create({
    data: {
      feedbackId,
      eventType: 'ACKNOWLEDGED',
      fromStatus: feedback.status,
      toStatus: 'ACKNOWLEDGED',
      performedBy,
    },
  });
  await queueCommunication(
    feedbackId,
    'ACKNOWLEDGEMENT',
    'Thank you for your feedback. We have received your message and will be in touch shortly.',
    'EMAIL',
    feedback.patientId || undefined,
    'We received your feedback'
  );
}

export async function assignFeedback(
  feedbackId: string,
  dept: string,
  assignedTo: string | undefined,
  notes: string
): Promise<void> {
  const feedback = await prisma.feedback.findUniqueOrThrow({ where: { id: feedbackId } });
  if (!['ACKNOWLEDGED', 'ESCALATED'].includes(feedback.status)) throw new Error(`Cannot assign feedback in status: ${feedback.status}`);
  await prisma.feedback.update({
    where: { id: feedbackId },
    data: { status: 'IN_PROGRESS', assignedDept: dept, assignedTo },
  });
  await prisma.workflowEvent.create({
    data: {
      feedbackId,
      eventType: 'ASSIGNED',
      fromStatus: feedback.status,
      toStatus: 'IN_PROGRESS',
      performedBy: assignedTo,
      notes,
    },
  });
}

export async function escalateFeedback(
  feedbackId: string,
  notes: string,
  performedBy: string
): Promise<void> {
  const feedback = await prisma.feedback.findUniqueOrThrow({ where: { id: feedbackId } });
  if (!['ACKNOWLEDGED', 'IN_PROGRESS'].includes(feedback.status)) throw new Error(`Cannot escalate feedback in status: ${feedback.status}`);
  await prisma.feedback.update({
    where: { id: feedbackId },
    data: { status: 'ESCALATED' },
  });
  await prisma.workflowEvent.create({
    data: {
      feedbackId,
      eventType: 'ESCALATED',
      fromStatus: feedback.status,
      toStatus: 'ESCALATED',
      performedBy,
      notes,
    },
  });
  await queueCommunication(
    feedbackId,
    'ESCALATION_NOTICE',
    'Your feedback has been escalated to our management team for immediate attention.',
    'EMAIL',
    feedback.patientId || undefined,
    'Your concern has been escalated'
  );

  // Create coaching log if STAFF_BEHAVIOR
  let categories: string[] = [];
  try { categories = JSON.parse(feedback.categories); } catch { categories = []; }
  if (categories.includes('STAFF_BEHAVIOR') && feedback.providerId) {
    await prisma.coachingLog.create({
      data: {
        feedbackId,
        providerId: feedback.providerId,
        triggeredBy: performedBy,
        notes,
      },
    });
  }
}

export async function resolveFeedback(
  feedbackId: string,
  notes: string,
  performedBy: string
): Promise<void> {
  const feedback = await prisma.feedback.findUniqueOrThrow({ where: { id: feedbackId } });
  if (!['IN_PROGRESS', 'ESCALATED'].includes(feedback.status)) throw new Error(`Cannot resolve feedback in status: ${feedback.status}`);
  await prisma.feedback.update({
    where: { id: feedbackId },
    data: { status: 'RESOLVED', resolvedAt: new Date() },
  });
  await prisma.workflowEvent.create({
    data: {
      feedbackId,
      eventType: 'RESOLVED',
      fromStatus: feedback.status,
      toStatus: 'RESOLVED',
      performedBy,
      notes,
    },
  });
  await queueCommunication(
    feedbackId,
    'RESOLUTION_NOTICE',
    'We are pleased to inform you that your feedback has been resolved. Thank you for helping us improve.',
    'EMAIL',
    feedback.patientId || undefined,
    'Your feedback has been resolved'
  );

  // Award loyalty points
  if (feedback.patientId) {
    await prisma.patient.update({
      where: { id: feedback.patientId },
      data: { loyaltyPoints: { increment: 50 } },
    });
  }
}

export async function closeFeedback(feedbackId: string, performedBy: string): Promise<void> {
  const feedback = await prisma.feedback.findUniqueOrThrow({ where: { id: feedbackId } });
  if (feedback.status !== 'RESOLVED') throw new Error(`Cannot close feedback in status: ${feedback.status}`);
  await prisma.feedback.update({
    where: { id: feedbackId },
    data: { status: 'CLOSED' },
  });
  await prisma.workflowEvent.create({
    data: {
      feedbackId,
      eventType: 'CLOSED',
      fromStatus: feedback.status,
      toStatus: 'CLOSED',
      performedBy,
    },
  });
}
