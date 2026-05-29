const SAFETY_KEYWORDS = ['infection', 'allergic reaction', 'nerve damage', 'scarring', 'botched'];

export interface TriageInput {
  npsScore?: number | null;
  sentimentScore?: number | null;
  rawText?: string | null;
  categories: string; // JSON string of Category[]
}

const SLA_HOURS: Record<string, number> = {
  CRITICAL: 2,
  HIGH: 24,
  MEDIUM: 72,
  LOW: 168,
};

export function triageFeedback(input: TriageInput): { severity: string; slaDeadline: Date } {
  const { npsScore, sentimentScore, rawText, categories } = input;
  let parsedCategories: string[] = [];
  try {
    parsedCategories = JSON.parse(categories);
  } catch {
    parsedCategories = [];
  }

  const text = (rawText || '').toLowerCase();
  const hasSafetyKeyword = SAFETY_KEYWORDS.some(kw => text.includes(kw));
  const hasComplaint = parsedCategories.includes('COMPLAINT');
  const hasStaffBehavior = parsedCategories.includes('STAFF_BEHAVIOR');
  const hasScheduling = parsedCategories.includes('SCHEDULING_WAIT_TIMES');

  let severity: string;

  if (
    (npsScore != null && npsScore <= 3 && sentimentScore != null && sentimentScore < -0.3) ||
    hasSafetyKeyword ||
    (hasComplaint && npsScore != null && npsScore <= 3)
  ) {
    severity = 'CRITICAL';
  } else if (
    (npsScore != null && npsScore <= 5) ||
    (sentimentScore != null && sentimentScore < -0.3 && hasStaffBehavior)
  ) {
    severity = 'HIGH';
  } else if (
    (npsScore != null && npsScore <= 7) ||
    hasScheduling
  ) {
    severity = 'MEDIUM';
  } else {
    severity = 'LOW';
  }

  const hours = SLA_HOURS[severity];
  const slaDeadline = new Date(Date.now() + hours * 3600 * 1000);

  return { severity, slaDeadline };
}
