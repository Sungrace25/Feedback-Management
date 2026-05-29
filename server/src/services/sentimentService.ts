const POSITIVE_WORDS = [
  'amazing', 'excellent', 'love', 'perfect', 'wonderful', 'beautiful', 'natural',
  'satisfied', 'happy', 'great', 'fantastic', 'professional', 'skilled', 'caring',
  'gentle', 'recommend', 'impressed', 'comfortable', 'clean', 'friendly', 'helpful',
  'painless', 'quick', 'efficient', 'results', 'transformed'
];

const NEGATIVE_WORDS = [
  'terrible', 'awful', 'rude', 'unprofessional', 'painful', 'infection', 'allergic',
  'bruising', 'swelling', 'disappointed', 'waited', 'long wait', 'overpriced',
  'expensive', 'botched', 'mistake', 'wrong', 'complaint', 'bad', 'poor', 'unhappy',
  'disgusted', 'never', 'worst', 'horrible', 'dissatisfied', 'nerve damage',
  'scarring', 'incompetent'
];

export function analyzeSentiment(text: string): { score: number; label: string } {
  const lower = text.toLowerCase();
  const words = lower.split(/\s+/);
  const totalWords = words.length;

  let positiveHits = 0;
  let negativeHits = 0;

  for (const pos of POSITIVE_WORDS) {
    if (pos.includes(' ')) {
      // Multi-word phrase
      if (lower.includes(pos)) positiveHits++;
    } else {
      if (words.includes(pos)) positiveHits++;
    }
  }

  for (const neg of NEGATIVE_WORDS) {
    if (neg.includes(' ')) {
      if (lower.includes(neg)) negativeHits++;
    } else {
      if (words.includes(neg)) negativeHits++;
    }
  }

  const rawScore = (positiveHits - negativeHits) / Math.max(totalWords * 0.1, 1);
  const score = Math.max(-1, Math.min(1, rawScore));

  let label: string;
  if (score > 0.5) label = 'VERY_POSITIVE';
  else if (score > 0.1) label = 'POSITIVE';
  else if (score > -0.1) label = 'NEUTRAL';
  else if (score > -0.5) label = 'NEGATIVE';
  else label = 'VERY_NEGATIVE';

  return { score, label };
}
