import { Router, Request, Response, NextFunction } from 'express';
import prisma from '../prisma';
import { analyzeSentiment } from '../services/sentimentService';
import { triageFeedback } from '../services/triageService';
import { routeFeedback } from '../services/routingService';
import {
  acknowledgeFeedback,
  assignFeedback,
  escalateFeedback,
  resolveFeedback,
  closeFeedback,
} from '../services/workflowService';

const router = Router();

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { status, severity, channel, touchpoint, dateFrom, dateTo } = req.query;
    const where: Record<string, unknown> = {};
    if (status) where.status = status as string;
    if (severity) where.severity = severity as string;
    if (channel) where.channel = channel as string;
    if (touchpoint) where.touchpoint = touchpoint as string;
    if (dateFrom || dateTo) {
      where.receivedAt = {};
      if (dateFrom) (where.receivedAt as Record<string, unknown>).gte = new Date(dateFrom as string);
      if (dateTo) (where.receivedAt as Record<string, unknown>).lte = new Date(dateTo as string);
    }

    const feedbacks = await prisma.feedback.findMany({
      where,
      include: {
        provider: true,
        procedureType: true,
        patient: true,
      },
      orderBy: { receivedAt: 'desc' },
    });
    res.json(feedbacks);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const feedback = await prisma.feedback.findUniqueOrThrow({
      where: { id: req.params.id },
      include: {
        provider: true,
        procedureType: true,
        patient: true,
        surveyResponse: true,
        workflowEvents: { orderBy: { createdAt: 'asc' } },
        communications: { orderBy: { sentAt: 'asc' } },
        coachingLogs: { include: { provider: true } },
      },
    });
    res.json(feedback);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const {
      clinicId,
      patientId,
      providerId,
      procedureTypeId,
      touchpoint,
      channel,
      categories,
      npsScore,
      overallRating,
      rawText,
    } = req.body;

    const sentiment = rawText ? analyzeSentiment(rawText) : { score: null, label: null };
    const categoriesStr = JSON.stringify(Array.isArray(categories) ? categories : []);
    const triage = triageFeedback({
      npsScore,
      sentimentScore: sentiment.score,
      rawText,
      categories: categoriesStr,
    });

    let parsedCategories: string[] = [];
    try { parsedCategories = JSON.parse(categoriesStr); } catch { parsedCategories = []; }
    const assignedDept = routeFeedback(parsedCategories);

    const feedback = await prisma.feedback.create({
      data: {
        clinicId,
        patientId,
        providerId,
        procedureTypeId,
        touchpoint,
        channel,
        categories: categoriesStr,
        npsScore,
        overallRating,
        rawText,
        sentimentScore: sentiment.score,
        sentimentLabel: sentiment.label,
        severity: triage.severity,
        slaDeadline: triage.slaDeadline,
        assignedDept,
        status: 'NEW',
      },
      include: { provider: true, procedureType: true, patient: true },
    });

    res.status(201).json(feedback);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/status', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { status, notes, performedBy } = req.body;
    if (status === 'ACKNOWLEDGED') {
      await acknowledgeFeedback(req.params.id, performedBy || 'admin');
    } else if (status === 'RESOLVED') {
      await resolveFeedback(req.params.id, notes || '', performedBy || 'admin');
    } else if (status === 'CLOSED') {
      await closeFeedback(req.params.id, performedBy || 'admin');
    } else if (status === 'ESCALATED') {
      await escalateFeedback(req.params.id, notes || '', performedBy || 'admin');
    } else if (status === 'IN_PROGRESS') {
      await assignFeedback(req.params.id, req.body.dept || '', req.body.assignedTo, notes || '');
    } else {
      return res.status(400).json({ error: `Invalid or unsupported status transition: ${status}` });
    }
    const feedback = await prisma.feedback.findUniqueOrThrow({ where: { id: req.params.id } });
    res.json(feedback);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/assign', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { dept, assignedTo, notes } = req.body;
    await assignFeedback(req.params.id, dept, assignedTo, notes || '');
    const feedback = await prisma.feedback.findUniqueOrThrow({ where: { id: req.params.id } });
    res.json(feedback);
  } catch (err) {
    next(err);
  }
});

router.post('/:id/escalate', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { notes, performedBy } = req.body;
    await escalateFeedback(req.params.id, notes || '', performedBy || 'admin');
    const feedback = await prisma.feedback.findUniqueOrThrow({ where: { id: req.params.id } });
    res.json(feedback);
  } catch (err) {
    next(err);
  }
});

router.post('/:id/resolve', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { notes, performedBy } = req.body;
    await resolveFeedback(req.params.id, notes || '', performedBy || 'admin');
    const feedback = await prisma.feedback.findUniqueOrThrow({ where: { id: req.params.id } });
    res.json(feedback);
  } catch (err) {
    next(err);
  }
});

router.get('/:id/timeline', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const events = await prisma.workflowEvent.findMany({
      where: { feedbackId: req.params.id },
      orderBy: { createdAt: 'asc' },
    });
    res.json(events);
  } catch (err) {
    next(err);
  }
});

export default router;
