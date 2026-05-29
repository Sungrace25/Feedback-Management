import { Router, Request, Response, NextFunction } from 'express';
import prisma from '../prisma';
import { triageFeedback } from '../services/triageService';
import { queueCommunication } from '../services/notificationService';

const router = Router();

router.post('/triage', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { feedbackId } = req.body;
    const feedback = await prisma.feedback.findUniqueOrThrow({ where: { id: feedbackId } });
    const triage = triageFeedback({
      npsScore: feedback.npsScore,
      sentimentScore: feedback.sentimentScore,
      rawText: feedback.rawText,
      categories: feedback.categories,
    });
    const updated = await prisma.feedback.update({
      where: { id: feedbackId },
      data: { severity: triage.severity, slaDeadline: triage.slaDeadline },
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.get('/coaching-logs', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const logs = await prisma.coachingLog.findMany({
      include: { provider: true, feedback: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json(logs);
  } catch (err) {
    next(err);
  }
});

router.post('/coaching-logs/:id/acknowledge', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const log = await prisma.coachingLog.update({
      where: { id: req.params.id },
      data: { acknowledgedByProvider: true },
    });
    res.json(log);
  } catch (err) {
    next(err);
  }
});

router.get('/service-recovery', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const feedbacks = await prisma.feedback.findMany({
      where: { status: 'ESCALATED' },
      include: { provider: true, patient: true, procedureType: true },
      orderBy: { receivedAt: 'desc' },
    });
    res.json(feedbacks);
  } catch (err) {
    next(err);
  }
});

router.post('/service-recovery/:feedbackId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { notes } = req.body;
    const feedback = await prisma.feedback.findUniqueOrThrow({ where: { id: req.params.feedbackId } });

    await prisma.workflowEvent.create({
      data: {
        feedbackId: feedback.id,
        eventType: 'SERVICE_RECOVERY_INITIATED',
        fromStatus: feedback.status,
        toStatus: feedback.status,
        performedBy: 'admin',
        notes,
      },
    });

    await queueCommunication(
      feedback.id,
      'RESOLUTION_NOTICE',
      `We sincerely apologize for your experience. Our team is taking immediate action: ${notes}. A senior manager will contact you within 24 hours.`,
      'EMAIL',
      feedback.patientId || undefined,
      'Personal follow-up from Lumina Aesthetic Clinic'
    );

    res.json({ success: true, feedbackId: feedback.id });
  } catch (err) {
    next(err);
  }
});

export default router;
