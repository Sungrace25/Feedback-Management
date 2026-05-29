import { Router, Request, Response, NextFunction } from 'express';
import prisma from '../prisma';
import { getDashboardKPIs, generateReport, getProviderScorecard } from '../services/reportService';

const router = Router();

router.get('/dashboard', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { clinicId } = req.query;
    let cId = clinicId as string;
    if (!cId) {
      const clinic = await prisma.clinic.findFirst();
      if (!clinic) return res.status(404).json({ error: 'No clinic found' });
      cId = clinic.id;
    }
    const kpis = await getDashboardKPIs(cId);
    res.json(kpis);
  } catch (err) {
    next(err);
  }
});

router.get('/weekly', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { clinicId } = req.query;
    const where: Record<string, unknown> = { period: 'WEEKLY' };
    if (clinicId) where.clinicId = clinicId as string;
    const snapshot = await prisma.reportSnapshot.findFirst({ where, orderBy: { generatedAt: 'desc' } });
    if (!snapshot) return res.status(404).json({ error: 'No weekly report found' });
    res.json({ ...snapshot, data: JSON.parse(snapshot.data) });
  } catch (err) {
    next(err);
  }
});

router.get('/monthly', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { clinicId } = req.query;
    const where: Record<string, unknown> = { period: 'MONTHLY' };
    if (clinicId) where.clinicId = clinicId as string;
    const snapshot = await prisma.reportSnapshot.findFirst({ where, orderBy: { generatedAt: 'desc' } });
    if (!snapshot) return res.status(404).json({ error: 'No monthly report found' });
    res.json({ ...snapshot, data: JSON.parse(snapshot.data) });
  } catch (err) {
    next(err);
  }
});

router.get('/provider-scorecard', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { clinicId } = req.query;
    let cId = clinicId as string;
    if (!cId) {
      const clinic = await prisma.clinic.findFirst();
      if (!clinic) return res.status(404).json({ error: 'No clinic found' });
      cId = clinic.id;
    }
    const scorecard = await getProviderScorecard(cId);
    res.json(scorecard);
  } catch (err) {
    next(err);
  }
});

router.get('/benchmarks', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { clinicId } = req.query;
    const where: Record<string, unknown> = {};
    if (clinicId) where.clinicId = clinicId as string;

    const snapshots = await prisma.reportSnapshot.findMany({
      where,
      orderBy: { generatedAt: 'desc' },
      take: 10,
    });

    const parsed = snapshots.map(s => ({ ...s, data: JSON.parse(s.data) }));
    res.json(parsed);
  } catch (err) {
    next(err);
  }
});

router.post('/generate', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { clinicId } = req.body;
    let cId = clinicId as string;
    if (!cId) {
      const clinic = await prisma.clinic.findFirst();
      if (!clinic) return res.status(404).json({ error: 'No clinic found' });
      cId = clinic.id;
    }
    const [weekly, monthly] = await Promise.all([
      generateReport(cId, 'WEEKLY'),
      generateReport(cId, 'MONTHLY'),
    ]);
    res.json({ weekly: { ...weekly, data: JSON.parse(weekly.data) }, monthly: { ...monthly, data: JSON.parse(monthly.data) } });
  } catch (err) {
    next(err);
  }
});

export default router;
