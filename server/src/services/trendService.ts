import prisma from '../prisma';
import { calculateNPS } from './npsService';

export async function getNPSTrend(
  clinicId: string,
  days: number
): Promise<Array<{ date: string; nps: number; count: number }>> {
  const since = new Date(Date.now() - days * 86400000);
  const feedbacks = await prisma.feedback.findMany({
    where: {
      clinicId,
      receivedAt: { gte: since },
      npsScore: { not: null },
    },
    select: { receivedAt: true, npsScore: true },
    orderBy: { receivedAt: 'asc' },
  });

  const grouped: Record<string, number[]> = {};
  for (const f of feedbacks) {
    const date = f.receivedAt.toISOString().slice(0, 10);
    if (!grouped[date]) grouped[date] = [];
    if (f.npsScore != null) grouped[date].push(f.npsScore);
  }

  return Object.entries(grouped).map(([date, scores]) => ({
    date,
    nps: calculateNPS(scores),
    count: scores.length,
  }));
}

export async function getSentimentTrend(
  clinicId: string,
  days: number
): Promise<Array<{ date: string; avg: number; label: string }>> {
  const since = new Date(Date.now() - days * 86400000);
  const feedbacks = await prisma.feedback.findMany({
    where: {
      clinicId,
      receivedAt: { gte: since },
      sentimentScore: { not: null },
    },
    select: { receivedAt: true, sentimentScore: true },
    orderBy: { receivedAt: 'asc' },
  });

  const grouped: Record<string, number[]> = {};
  for (const f of feedbacks) {
    const date = f.receivedAt.toISOString().slice(0, 10);
    if (!grouped[date]) grouped[date] = [];
    if (f.sentimentScore != null) grouped[date].push(f.sentimentScore);
  }

  return Object.entries(grouped).map(([date, scores]) => {
    const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
    let label: string;
    if (avg > 0.5) label = 'VERY_POSITIVE';
    else if (avg > 0.1) label = 'POSITIVE';
    else if (avg > -0.1) label = 'NEUTRAL';
    else if (avg > -0.5) label = 'NEGATIVE';
    else label = 'VERY_NEGATIVE';
    return { date, avg, label };
  });
}

export async function detectAnomalies(clinicId: string): Promise<void> {
  const now = new Date();
  const last7 = new Date(Date.now() - 7 * 86400000);
  const last90 = new Date(Date.now() - 90 * 86400000);

  const recent = await prisma.feedback.findMany({
    where: { clinicId, receivedAt: { gte: last7 }, npsScore: { not: null } },
    select: { npsScore: true },
  });
  const baseline = await prisma.feedback.findMany({
    where: { clinicId, receivedAt: { gte: last90, lt: last7 }, npsScore: { not: null } },
    select: { npsScore: true },
  });

  if (recent.length === 0 || baseline.length === 0) return;

  const recentNPS = calculateNPS(recent.map(f => f.npsScore!));
  const baselineNPS = calculateNPS(baseline.map(f => f.npsScore!));

  if (baselineNPS - recentNPS > 15) {
    await prisma.anomalyAlert.create({
      data: {
        clinicId,
        alertType: 'NPS_DROP',
        description: `NPS dropped by ${Math.round(baselineNPS - recentNPS)} points in the last 7 days vs 90-day baseline`,
        threshold: baselineNPS - 15,
        actual: recentNPS,
      },
    });
  }

  // Complaint rate spike
  const recentTotal = await prisma.feedback.count({ where: { clinicId, receivedAt: { gte: last7 } } });
  const recentComplaints = await prisma.feedback.count({
    where: { clinicId, receivedAt: { gte: last7 }, categories: { contains: 'COMPLAINT' } },
  });

  const weeklyRate = recentTotal > 0 ? recentComplaints / recentTotal : 0;

  // Build baseline complaint rates per 7-day buckets over last 83 days
  const bucketRates: number[] = [];
  for (let i = 1; i <= 11; i++) {
    const start = new Date(now.getTime() - (i + 1) * 7 * 86400000);
    const end = new Date(now.getTime() - i * 7 * 86400000);
    const total = await prisma.feedback.count({ where: { clinicId, receivedAt: { gte: start, lt: end } } });
    const complaints = await prisma.feedback.count({
      where: { clinicId, receivedAt: { gte: start, lt: end }, categories: { contains: 'COMPLAINT' } },
    });
    if (total > 0) bucketRates.push(complaints / total);
  }

  if (bucketRates.length > 2) {
    const mean = bucketRates.reduce((a, b) => a + b, 0) / bucketRates.length;
    const stdDev = Math.sqrt(bucketRates.map(r => Math.pow(r - mean, 2)).reduce((a, b) => a + b, 0) / bucketRates.length);
    if (weeklyRate > mean + 2 * stdDev) {
      await prisma.anomalyAlert.create({
        data: {
          clinicId,
          alertType: 'COMPLAINT_SPIKE',
          description: `Complaint rate spiked to ${Math.round(weeklyRate * 100)}% vs baseline ${Math.round(mean * 100)}%`,
          threshold: mean + 2 * stdDev,
          actual: weeklyRate,
        },
      });
    }
  }
}
