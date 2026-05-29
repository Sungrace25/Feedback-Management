export type Severity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
export type FeedbackStatus = 'NEW' | 'ACKNOWLEDGED' | 'IN_PROGRESS' | 'ESCALATED' | 'RESOLVED' | 'CLOSED';
export type Touchpoint = 'PRE_CONSULTATION' | 'POST_CONSULTATION' | 'POST_PROCEDURE_24H' | 'POST_PROCEDURE_7D' | 'POST_PROCEDURE_30D' | 'LOYALTY' | 'COMPLAINT_ESCALATION';
export type Channel = 'KIOSK' | 'TABLET' | 'SMS' | 'EMAIL' | 'QR_CODE' | 'WEB_PORTAL' | 'PHONE' | 'SOCIAL_MEDIA' | 'MANUAL';
export type Category = 'CLINICAL_OUTCOMES' | 'STAFF_BEHAVIOR' | 'FACILITY_ENVIRONMENT' | 'SCHEDULING_WAIT_TIMES' | 'PRICING_TRANSPARENCY' | 'POST_CARE_SUPPORT' | 'GENERAL_EXPERIENCE' | 'COMPLAINT';
export type SentimentLabel = 'VERY_POSITIVE' | 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE' | 'VERY_NEGATIVE';

export interface Clinic {
  id: string;
  name: string;
  address: string;
  phone: string;
  createdAt: string;
}

export interface Provider {
  id: string;
  clinicId: string;
  name: string;
  role: string;
  department: string;
  email: string;
  createdAt: string;
}

export interface Patient {
  id: string;
  clinicId: string;
  externalRef?: string;
  email?: string;
  phone?: string;
  loyaltyPoints: number;
  createdAt: string;
}

export interface ProcedureType {
  id: string;
  name: string;
  category: string;
}

export interface SurveyTemplate {
  id: string;
  clinicId: string;
  name: string;
  touchpoint: string;
  channel: string;
  questions: string;
  isActive: boolean;
  createdAt: string;
}

export interface SurveyResponse {
  id: string;
  templateId: string;
  template?: SurveyTemplate;
  patientId?: string;
  patient?: Patient;
  answers: string;
  submittedVia: string;
  submittedAt: string;
  ipAddress?: string;
}

export interface WorkflowEvent {
  id: string;
  feedbackId: string;
  eventType: string;
  fromStatus?: string;
  toStatus?: string;
  performedBy?: string;
  notes?: string;
  metadata?: string;
  createdAt: string;
}

export interface Communication {
  id: string;
  feedbackId: string;
  channel: string;
  type: string;
  recipientRef?: string;
  subject?: string;
  body: string;
  sentAt?: string;
  status: string;
}

export interface CoachingLog {
  id: string;
  feedbackId: string;
  providerId: string;
  provider?: Provider;
  triggeredBy: string;
  notes?: string;
  acknowledgedByProvider: boolean;
  createdAt: string;
}

export interface AnomalyAlert {
  id: string;
  clinicId: string;
  alertType: string;
  description: string;
  threshold: number;
  actual: number;
  isResolved: boolean;
  detectedAt: string;
  resolvedAt?: string;
}

export interface ReportSnapshot {
  id: string;
  clinicId: string;
  period: string;
  startDate: string;
  endDate: string;
  data: Record<string, unknown>;
  generatedAt: string;
}

export interface Feedback {
  id: string;
  clinicId: string;
  patientId?: string;
  patient?: Patient;
  surveyResponseId?: string;
  surveyResponse?: SurveyResponse;
  providerId?: string;
  provider?: Provider;
  procedureTypeId?: string;
  procedureType?: ProcedureType;
  touchpoint: string;
  channel: string;
  categories: string;
  severity: Severity;
  status: FeedbackStatus;
  npsScore?: number;
  overallRating?: number;
  rawText?: string;
  sentimentScore?: number;
  sentimentLabel?: SentimentLabel;
  assignedDept?: string;
  assignedTo?: string;
  slaDeadline?: string;
  slaBreached: boolean;
  receivedAt: string;
  acknowledgedAt?: string;
  resolvedAt?: string;
  workflowEvents?: WorkflowEvent[];
  communications?: Communication[];
  coachingLogs?: CoachingLog[];
}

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

export interface NPSTrend {
  date: string;
  nps: number;
  count: number;
}

export interface SentimentTrend {
  date: string;
  avg: number;
  label: string;
}

export interface CohortData {
  category: string;
  months: Array<{ month: string; nps: number; count: number }>;
}
