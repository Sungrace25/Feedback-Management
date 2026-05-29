import prisma from '../prisma';
import { calculateNPS } from './npsService';

export interface DashboardKPIs {
  totalFeedbackThisWeek: number;
  npsScore: number;
  avgResolutionHours: number;
  slaComplianceRate: number;
  openCriticalCount: number;
  sentimentBreakdown: Record<string, number>;
}

export interface ProviderScore {
  providerId: string;
  providerName: string;
  role: string;
  department: string;
  npsAvg: number;
  sentimentAvg: number;
  feedbackCount: number;
  slaBreachCount: number;
  coachingCount: number;
}

export async function getDashboardKPIs(clinicId: string): Promise<DashboardKPIs> {
  const weekAgo = new Date(Date.now() - 7 * 86400000);

  const [totalFeedbackThisWeek, openCriticalCount, allFeedback, resolvedFeedback, slaCounts, sentimentCounts] = await Promise.all([
    prisma.feedback.count({ where: { clinicId, receivedAt: { gte: weekAgo } } }),
    prisma.feedback.count({ where: { clinicId, severity: 'CRITICAL', status: { notIn: ['RESOLVED', 'CLOSED'] } } }),
    prisma.feedback.findMany({ where: { clinicId, npsScore: { not: null } }, select: { npsScore: true } }),
    prisma.feedback.findMany({
      where: { clinicId, resolvedAt: { not: null }, receivedAt: { not: null } },
      select: { receivedAt: true, resolvedAt: true },
    }),
    prisma.feedback.aggregate({
      where: { clinicId, slaDeadline: { not: null } },
      _count: { id: true },
    }),
    prisma.feedback.findMany({ where: { clinicId, sentimentLabel: { not: null } }, select: { sentimentLabel: true } }),
  ]);

  const npsScore = calculateNPS(allFeedback.map(f => f.npsScore!));

  let avgResolutionHours = 0;
  if (resolvedFeedback.length > 0) {
    const totalHours = resolvedFeedback.reduce((sum, f) => {
      const diff = f.resolvedAt!.getTime() - f.receivedAt.getTime();
      return sum + diff / 3600000;
    }, 0);
    avgResolutionHours = Math.round(totalHours / resolvedFeedback.length);
  }

  const totalWithSLA = slaCounts._count.id;
  const breachedCount = await prisma.feedback.count({ where: { clinicId, slaBreached: true } });
  const slaComplianceRate = totalWithSLA > 0 ? Math.round(((totalWithSLA - breachedCount) / totalWithSLA) * 100) : 100;

  const sentimentBreakdown: Record<string, number> = {
    VERY_POSITIVE: 0, POSITIVE: 0, NEUTRAL: 0, NEGATIVE: 0, VERY_NEGATIVE: 0,
  };
  for (const f of sentimentCounts) {
    if (f.sentimentLabel && sentimentBreakdown[f.sentimentLabel] !== undefined) {
      sentimentBreakdown[f.sentimentLabel]++;
    }
  }

  return { totalFeedbackThisWeek, npsScore, avgResolutionHours, slaComplianceRate, openCriticalCount, sentimentBreakdown };
}

export async function generateReport(clinicId: string, period: 'WEEKLY' | 'MONTHLY') {
  const now = new Date();
  const days = period === 'WEEKLY' ? 7 : 30;
  const startDate = new Date(Date.now() - days * 86400000);

  const feedbacks = await prisma.feedback.findMany({
    where: { clinicId, receivedAt: { gte: startDate } },
    select: {
      npsScore: true, sentimentLabel: true, sentimentScore: true,
      severity: true, status: true, categories: true, slaBreached: true,
    },
  });

  const npsScores = feedbacks.filter(f => f.npsScore != null).map(f => f.npsScore!);
  const nps = calculateNPS(npsScores);

  const sentimentBreakdown: Record<string, number> = {};
  const categoryCount: Record<string, number> = {};
  const statusCount: Record<string, number> = {};
  const severityCount: Record<string, number> = {};

  for (const f of feedbacks) {
    if (f.sentimentLabel) sentimentBreakdown[f.sentimentLabel] = (sentimentBreakdown[f.sentimentLabel] || 0) + 1;
    statusCount[f.status] = (statusCount[f.status] || 0) + 1;
    severityCount[f.severity] = (severityCount[f.severity] || 0) + 1;
    let cats: string[] = [];
    try { cats = JSON.parse(f.categories); } catch { cats = []; }
    for (const cat of cats) categoryCount[cat] = (categoryCount[cat] || 0) + 1;
  }

  const slaBreachedCount = feedbacks.filter(f => f.slaBreached).length;
  const slaComplianceRate = feedbacks.length > 0 ? Math.round(((feedbacks.length - slaBreachedCount) / feedbacks.length) * 100) : 100;

  const data = {
    totalFeedback: feedbacks.length,
    nps,
    sentimentBreakdown,
    categoryCount,
    statusCount,
    severityCount,
    slaComplianceRate,
    slaBreachedCount,
  };

  const existing = await prisma.reportSnapshot.findFirst({
    where: { clinicId, period },
    orderBy: { generatedAt: 'desc' },
  });

  if (existing && existing.startDate.toDateString() === startDate.toDateString()) {
    return prisma.reportSnapshot.update({
      where: { id: existing.id },
      data: { data: JSON.stringify(data), generatedAt: now },
    });
  }

  return prisma.reportSnapshot.create({
    data: { clinicId, period, startDate, endDate: now, data: JSON.stringify(data) },
  });
}

export async function getProviderScorecard(clinicId: string): Promise<ProviderScore[]> {
  const providers = await prisma.provider.findMany({ where: { clinicId } });

  const scores = await Promise.all(providers.map(async provider => {
    const feedbacks = await prisma.feedback.findMany({
      where: { clinicId, providerId: provider.id },
      select: { npsScore: true, sentimentScore: true, slaBreached: true },
    });
    const coachingCount = await prisma.coachingLog.count({ where: { providerId: provider.id } });

    const npsScores = feedbacks.filter(f => f.npsScore != null).map(f => f.npsScore!);
    const sentimentScores = feedbacks.filter(f => f.sentimentScore != null).map(f => f.sentimentScore!);

    return {
      providerId: provider.id,
      providerName: provider.name,
      role: provider.role,
      department: provider.department,
      npsAvg: calculateNPS(npsScores),
      sentimentAvg: sentimentScores.length > 0 ? sentimentScores.reduce((a, b) => a + b, 0) / sentimentScores.length : 0,
      feedbackCount: feedbacks.length,
      slaBreachCount: feedbacks.filter(f => f.slaBreached).length,
      coachingCount,
    };
  }));

  return scores;
}
