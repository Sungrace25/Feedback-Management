import { Router, Request, Response, NextFunction } from 'express';
import prisma from '../prisma';
import { adminAuth } from '../middleware/adminAuth';
import { analyzeSentiment } from '../services/sentimentService';
import { triageFeedback } from '../services/triageService';
import { routeFeedback } from '../services/routingService';
import { queueCommunication } from '../services/notificationService';

const router = Router();

router.get('/templates', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { touchpoint, channel } = req.query;
    const where: Record<string, unknown> = {};
    if (touchpoint) where.touchpoint = touchpoint as string;
    if (channel) where.channel = channel as string;
    const templates = await prisma.surveyTemplate.findMany({ where, orderBy: { createdAt: 'desc' } });
    res.json(templates);
  } catch (err) {
    next(err);
  }
});

router.get('/templates/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const template = await prisma.surveyTemplate.findUniqueOrThrow({ where: { id: req.params.id } });
    res.json(template);
  } catch (err) {
    next(err);
  }
});

router.post('/templates', adminAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { clinicId, name, touchpoint, channel, questions, isActive } = req.body;
    const template = await prisma.surveyTemplate.create({
      data: {
        clinicId,
        name,
        touchpoint,
        channel,
        questions: typeof questions === 'string' ? questions : JSON.stringify(questions),
        isActive: isActive !== false,
      },
    });
    res.status(201).json(template);
  } catch (err) {
    next(err);
  }
});

router.post('/respond', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { templateId, patientId, answers, submittedVia, ipAddress } = req.body;

    const template = await prisma.surveyTemplate.findUniqueOrThrow({ where: { id: templateId } });

    // Parse answers
    const parsedAnswers = typeof answers === 'string' ? JSON.parse(answers) : answers;
    let npsScore: number | undefined;
    let overallRating: number | undefined;
    let rawText: string | undefined;
    let categories: string[] = [];

    for (const [key, value] of Object.entries(parsedAnswers)) {
      if (key === 'nps' || key.toLowerCase().includes('nps')) {
        npsScore = Number(value);
      } else if (key === 'rating' || key.toLowerCase().includes('rating')) {
        overallRating = Number(value);
      } else if (key === 'text' || key === 'comments' || key.toLowerCase().includes('comment')) {
        rawText = String(value);
      } else if (key === 'categories') {
        categories = Array.isArray(value) ? value as string[] : [];
      }
    }

    if (categories.length === 0) {
      categories = ['GENERAL_EXPERIENCE'];
    }

    const sentiment = rawText ? analyzeSentiment(rawText) : { score: null, label: null };
    const categoriesStr = JSON.stringify(categories);
    const triage = triageFeedback({ npsScore, sentimentScore: sentiment.score, rawText, categories: categoriesStr });
    const assignedDept = routeFeedback(categories);

    // Find clinic from template
    const clinicId = template.clinicId;

    const surveyResponse = await prisma.surveyResponse.create({
      data: {
        templateId,
        patientId,
        answers: JSON.stringify(parsedAnswers),
        submittedVia: submittedVia || template.channel,
        ipAddress,
      },
    });

    const feedback = await prisma.feedback.create({
      data: {
        clinicId,
        patientId,
        surveyResponseId: surveyResponse.id,
        touchpoint: template.touchpoint,
        channel: template.channel,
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
    });

    await queueCommunication(
      feedback.id,
      'ACKNOWLEDGEMENT',
      'Thank you for completing our survey. Your feedback is invaluable to us.',
      'EMAIL',
      patientId,
      'Thank you for your feedback'
    );

    res.status(201).json({ surveyResponse, feedback });
  } catch (err) {
    next(err);
  }
});

router.get('/respond/:token', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const surveyToken = await prisma.surveyToken.findFirst({
      where: { id: req.params.token, usedAt: null, expiresAt: { gt: new Date() } },
      include: { template: true },
    });
    if (!surveyToken) {
      return res.status(404).json({ error: 'Token not found or expired' });
    }
    res.json(surveyToken);
  } catch (err) {
    next(err);
  }
});

router.get('/responses', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const responses = await prisma.surveyResponse.findMany({
      include: { template: true, patient: true },
      orderBy: { submittedAt: 'desc' },
    });
    res.json(responses);
  } catch (err) {
    next(err);
  }
});

export default router;
