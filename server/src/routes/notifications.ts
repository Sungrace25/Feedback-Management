import { Router, Request, Response, NextFunction } from 'express';
import prisma from '../prisma';
import { queueCommunication, flushPendingCommunications } from '../services/notificationService';

const router = Router();

router.get('/communications', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const communications = await prisma.communication.findMany({
      include: { feedback: true },
      orderBy: { sentAt: 'desc' },
    });
    res.json(communications);
  } catch (err) {
    next(err);
  }
});

router.post('/send', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { feedbackId, type, body, channel, recipientRef, subject } = req.body;
    await queueCommunication(feedbackId, type, body, channel, recipientRef, subject);
    await flushPendingCommunications();
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.post('/loyalty-reward/:patientId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { points = 100, feedbackId } = req.body;
    const patient = await prisma.patient.update({
      where: { id: req.params.patientId },
      data: { loyaltyPoints: { increment: points } },
    });

    if (feedbackId) {
      await queueCommunication(
        feedbackId,
        'LOYALTY_REWARD',
        `Congratulations! You have earned ${points} loyalty points. Your current balance is ${patient.loyaltyPoints} points. Thank you for being a valued client of Lumina Aesthetic Clinic.`,
        'EMAIL',
        req.params.patientId,
        'You earned loyalty points!'
      );
    }

    res.json({ patient, pointsAwarded: points });
  } catch (err) {
    next(err);
  }
});

export default router;
