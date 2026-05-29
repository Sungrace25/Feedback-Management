import { Router, Request, Response, NextFunction } from 'express';
import prisma from '../prisma';
import { calculateNPS } from '../services/npsService';
import { getNPSTrend, getSentimentTrend, detectAnomalies } from '../services/trendService';

const router = Router();

router.get('/nps', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { clinicId } = req.query;
    const where: Record<string, unknown> = { npsScore: { not: null } };
    if (clinicId) where.clinicId = clinicId as string;

    const feedbacks = await prisma.feedback.findMany({ where, select: { npsScore: true, touchpoint: true } });
    const overall = calculateNPS(feedbacks.map(f => f.npsScore!));

    const byTouchpoint: Record<string, { scores: number[]; nps?: number }> = {};
    for (const f of feedbacks) {
      if (!byTouchpoint[f.touchpoint]) byTouchpoint[f.touchpoint] = { scores: [] };
      byTouchpoint[f.touchpoint].scores.push(f.npsScore!);
    }
    const touchpointBreakdown = Object.entries(byTouchpoint).map(([touchpoint, data]) => ({
      touchpoint,
      nps: calculateNPS(data.scores),
      count: data.scores.length,
    }));

    res.json({ overall, count: feedbacks.length, touchpointBreakdown });
  } catch (err) {
    next(err);
  }
});

router.get('/sentiment', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { clinicId } = req.query;
    const where: Record<string, unknown> = { sentimentLabel: { not: null } };
    if (clinicId) where.clinicId = clinicId as string;

    const feedbacks = await prisma.feedback.findMany({ where, select: { sentimentLabel: true } });
    const distribution: Record<string, number> = {
      VERY_POSITIVE: 0, POSITIVE: 0, NEUTRAL: 0, NEGATIVE: 0, VERY_NEGATIVE: 0,
    };
    for (const f of feedbacks) {
      if (f.sentimentLabel && distribution[f.sentimentLabel] !== undefined) {
        distribution[f.sentimentLabel]++;
      }
    }
    res.json(distribution);
  } catch (err) {
    next(err);
  }
});

router.get('/trends', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { clinicId, days } = req.query;
    const daysNum = parseInt(days as string) || 30;

    if (!clinicId) {
      // Use first clinic
      const clinic = await prisma.clinic.findFirst();
      if (!clinic) return res.json({ nps: [], sentiment: [] });
      const [nps, sentiment] = await Promise.all([
        getNPSTrend(clinic.id, daysNum),
        getSentimentTrend(clinic.id, daysNum),
      ]);
      return res.json({ nps, sentiment });
    }

    const [nps, sentiment] = await Promise.all([
      getNPSTrend(clinicId as string, daysNum),
      getSentimentTrend(clinicId as string, daysNum),
    ]);
    res.json({ nps, sentiment });
  } catch (err) {
    next(err);
  }
});

router.get('/anomalies', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { clinicId } = req.query;
    const where: Record<string, unknown> = { isResolved: false };
    if (clinicId) where.clinicId = clinicId as string;
    const alerts = await prisma.anomalyAlert.findMany({ where, orderBy: { detectedAt: 'desc' } });
    res.json(alerts);
  } catch (err) {
    next(err);
  }
});

router.get('/cohorts', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { clinicId } = req.query;
    const where: Record<string, unknown> = { npsScore: { not: null }, procedureTypeId: { not: null } };
    if (clinicId) where.clinicId = clinicId as string;

    const feedbacks = await prisma.feedback.findMany({
      where,
      select: { npsScore: true, receivedAt: true, procedureType: { select: { category: true } } },
    });

    const cohorts: Record<string, Record<string, number[]>> = {};
    for (const f of feedbacks) {
      if (!f.procedureType) continue;
      const cat = f.procedureType.category;
      const month = f.receivedAt.toISOString().slice(0, 7);
      if (!cohorts[cat]) cohorts[cat] = {};
      if (!cohorts[cat][month]) cohorts[cat][month] = [];
      cohorts[cat][month].push(f.npsScore!);
    }

    const result = Object.entries(cohorts).map(([category, months]) => ({
      category,
      months: Object.entries(months).map(([month, scores]) => ({
        month,
        nps: calculateNPS(scores),
        count: scores.length,
      })),
    }));

    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/categories', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { clinicId } = req.query;
    const where: Record<string, unknown> = {};
    if (clinicId) where.clinicId = clinicId as string;

    const feedbacks = await prisma.feedback.findMany({
      where,
      select: { categories: true, sentimentScore: true },
    });

    const catMap: Record<string, { count: number; sentiments: number[] }> = {};
    for (const f of feedbacks) {
      let cats: string[] = [];
      try { cats = JSON.parse(f.categories); } catch { cats = []; }
      for (const cat of cats) {
        if (!catMap[cat]) catMap[cat] = { count: 0, sentiments: [] };
        catMap[cat].count++;
        if (f.sentimentScore != null) catMap[cat].sentiments.push(f.sentimentScore);
      }
    }

    const result = Object.entries(catMap).map(([category, data]) => ({
      category,
      count: data.count,
      avgSentiment: data.sentiments.length > 0
        ? data.sentiments.reduce((a, b) => a + b, 0) / data.sentiments.length
        : null,
    }));

    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/sla', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { clinicId } = req.query;
    const where: Record<string, unknown> = { slaDeadline: { not: null } };
    if (clinicId) where.clinicId = clinicId as string;

    const total = await prisma.feedback.count({ where });
    const breached = await prisma.feedback.count({ where: { ...where, slaBreached: true } });
    const compliant = total - breached;
    const complianceRate = total > 0 ? Math.round((compliant / total) * 100) : 100;

    const bySeverity = await Promise.all(
      ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map(async severity => {
        const sevTotal = await prisma.feedback.count({ where: { ...where, severity } });
        const sevBreached = await prisma.feedback.count({ where: { ...where, severity, slaBreached: true } });
        return { severity, total: sevTotal, breached: sevBreached };
      })
    );

    res.json({ total, breached, compliant, complianceRate, bySeverity });
  } catch (err) {
    next(err);
  }
});

export default router;
