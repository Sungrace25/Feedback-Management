import { PrismaClient } from '@prisma/client';
import { analyzeSentiment } from '../src/services/sentimentService';
import { triageFeedback } from '../src/services/triageService';
import { routeFeedback } from '../src/services/routingService';
import { calculateNPS } from '../src/services/npsService';

const prisma = new PrismaClient();

const TOUCHPOINTS = [
  'PRE_CONSULTATION',
  'POST_CONSULTATION',
  'POST_PROCEDURE_24H',
  'POST_PROCEDURE_7D',
  'POST_PROCEDURE_30D',
  'LOYALTY',
  'COMPLAINT_ESCALATION',
];

const CHANNELS = ['KIOSK', 'TABLET', 'SMS', 'EMAIL', 'QR_CODE', 'WEB_PORTAL', 'PHONE', 'SOCIAL_MEDIA', 'MANUAL'];

const CATEGORIES_LIST = [
  ['CLINICAL_OUTCOMES'],
  ['STAFF_BEHAVIOR'],
  ['FACILITY_ENVIRONMENT'],
  ['SCHEDULING_WAIT_TIMES'],
  ['PRICING_TRANSPARENCY'],
  ['POST_CARE_SUPPORT'],
  ['GENERAL_EXPERIENCE'],
  ['COMPLAINT'],
  ['CLINICAL_OUTCOMES', 'POST_CARE_SUPPORT'],
  ['STAFF_BEHAVIOR', 'SCHEDULING_WAIT_TIMES'],
  ['GENERAL_EXPERIENCE', 'FACILITY_ENVIRONMENT'],
];

const POSITIVE_TEXTS = [
  "Dr. Chen was absolutely amazing! My rhinoplasty results exceeded all my expectations. The entire team was professional, skilled, and caring throughout the process. I feel so natural and beautiful. Would highly recommend to anyone!",
  "Fantastic experience from start to finish. The staff was incredibly friendly and the facility was immaculate and clean. My Botox results are perfect and painless. I'm so happy and impressed with the results.",
  "I had the most wonderful experience at Lumina. Dr. Martinez is so skilled and gentle. The results of my filler treatment are transformed my confidence. Quick and efficient procedure, very comfortable throughout.",
  "Excellent consultation. The team was professional and helpful in explaining all my options. Great results after my laser treatment. The clinic is beautiful and clean. Highly recommend this clinic.",
  "Amazing staff and wonderful results. I love how natural my lip fillers look. Dr. Park was caring and made me feel so comfortable. The whole process was smooth and efficient. I'm so satisfied!",
  "The best aesthetic clinic I've ever visited. Professional team, beautiful and clean facility. My skin has been transformed after the facial treatment. Fantastic results and friendly staff throughout.",
  "I was so impressed with my consultation. The doctor was skilled and professional, explaining everything clearly. My Botox looked amazing and natural. Very comfortable experience. Will definitely recommend!",
  "Wonderful experience! The staff made me feel so at ease. Beautiful clean facility, excellent results. My rhinoplasty looks so natural, I'm absolutely happy and satisfied. Recommend to everyone!",
];

const NEUTRAL_TEXTS = [
  "The procedure went fine. Wait time was a bit long but staff was professional. Results are okay so far. Would probably return for future treatments.",
  "Average experience overall. The clinic was clean and the staff was polite. My treatment results seem normal. Nothing exceptional but nothing bad either.",
  "Decent service. Had to wait about 20 minutes past appointment. The doctor was professional and explained the procedure well. Results are developing.",
  "The consultation was informative. Pricing was higher than expected but the facility is nice. Staff was friendly enough. Will see how results progress.",
  "Standard experience. The reception area was clean. Procedure was completed as expected. Follow-up instructions were clear. Neutral on whether I'd return.",
];

const NEGATIVE_TEXTS = [
  "I waited over 45 minutes past my appointment time. The staff was rude when I asked about the delay. Very disappointed with the experience. The front desk was unprofessional.",
  "Overpriced for what I received. The results are not what was promised during consultation. Felt rushed during the procedure. Dissatisfied with the outcome.",
  "Poor experience overall. The nurse was unhappy and short with me during the procedure. Long wait times and disorganized scheduling. Unhappy with the service.",
  "I'm dissatisfied with my results. The doctor seemed incompetent and rushed. Wrong aftercare instructions were given. I had unexpected bruising and swelling. Complaint registered.",
  "Worst experience at an aesthetic clinic. Rude receptionist, terrible wait times, and bad results. Will never return. Highly disappointed and dissatisfied.",
  "The staff was unprofessional and dismissive of my concerns. I had painful bruising after the procedure that wasn't mentioned. Felt like I was just another transaction. Complaint submitted.",
];

const CRITICAL_TEXTS = [
  "I think I'm having an allergic reaction to the filler. Very concerned about swelling around the injection site. Please advise urgently.",
  "I believe there may be an infection at the treatment site. The area is red, warm and increasingly painful. This needs immediate attention.",
  "Serious concern - I may have nerve damage after the procedure. My face has been numb for 3 days. This is not normal. Urgent response needed.",
  "Allergic reaction developing - significant swelling and redness. What appears to be an infection is forming. I need medical advice immediately.",
  "I'm experiencing what looks like scarring at the botched injection site. Very unhappy and concerned about permanent damage. Need to speak with management.",
];

async function main() {
  console.log('Seeding database...');

  // Clean up
  await prisma.anomalyAlert.deleteMany();
  await prisma.reportSnapshot.deleteMany();
  await prisma.coachingLog.deleteMany();
  await prisma.communication.deleteMany();
  await prisma.workflowEvent.deleteMany();
  await prisma.feedback.deleteMany();
  await prisma.surveyResponse.deleteMany();
  await prisma.surveyToken.deleteMany();
  await prisma.surveyTemplate.deleteMany();
  await prisma.patient.deleteMany();
  await prisma.procedureType.deleteMany();
  await prisma.provider.deleteMany();
  await prisma.clinic.deleteMany();

  // 1. Create Clinic
  const clinic = await prisma.clinic.create({
    data: {
      name: 'Lumina Aesthetic Clinic',
      address: '9400 Brighton Way, Beverly Hills, CA 90210',
      phone: '+1 (310) 555-0100',
    },
  });
  console.log('Created clinic:', clinic.name);

  // 2. Create 8 Providers
  const providers = await Promise.all([
    prisma.provider.create({
      data: {
        clinicId: clinic.id,
        name: 'Dr. Sarah Chen',
        role: 'DOCTOR',
        department: 'PLASTIC_SURGERY',
        email: 'sarah.chen@lumina.clinic',
      },
    }),
    prisma.provider.create({
      data: {
        clinicId: clinic.id,
        name: 'Dr. Carlos Martinez',
        role: 'DOCTOR',
        department: 'DERMATOLOGY',
        email: 'carlos.martinez@lumina.clinic',
      },
    }),
    prisma.provider.create({
      data: {
        clinicId: clinic.id,
        name: 'Dr. Aisha Park',
        role: 'DOCTOR',
        department: 'COSMETIC',
        email: 'aisha.park@lumina.clinic',
      },
    }),
    prisma.provider.create({
      data: {
        clinicId: clinic.id,
        name: 'Nurse Jessica Wong',
        role: 'NURSE',
        department: 'DERMATOLOGY',
        email: 'jessica.wong@lumina.clinic',
      },
    }),
    prisma.provider.create({
      data: {
        clinicId: clinic.id,
        name: 'Esthetician Maria Lopez',
        role: 'ESTHETICIAN',
        department: 'COSMETIC',
        email: 'maria.lopez@lumina.clinic',
      },
    }),
    prisma.provider.create({
      data: {
        clinicId: clinic.id,
        name: 'Coordinator Ben Taylor',
        role: 'COORDINATOR',
        department: 'ADMIN',
        email: 'ben.taylor@lumina.clinic',
      },
    }),
    prisma.provider.create({
      data: {
        clinicId: clinic.id,
        name: 'Receptionist Amy Johnson',
        role: 'RECEPTIONIST',
        department: 'ADMIN',
        email: 'amy.johnson@lumina.clinic',
      },
    }),
    prisma.provider.create({
      data: {
        clinicId: clinic.id,
        name: 'Dr. David Kim',
        role: 'DOCTOR',
        department: 'PLASTIC_SURGERY',
        email: 'david.kim@lumina.clinic',
      },
    }),
  ]);
  console.log(`Created ${providers.length} providers`);

  // 3. Create 12 Procedure Types
  const procedureTypes = await Promise.all([
    prisma.procedureType.create({ data: { name: 'Botulinum Toxin (Botox)', category: 'INJECTABLE' } }),
    prisma.procedureType.create({ data: { name: 'Dermal Fillers', category: 'INJECTABLE' } }),
    prisma.procedureType.create({ data: { name: 'Rhinoplasty', category: 'SURGICAL' } }),
    prisma.procedureType.create({ data: { name: 'Facelift', category: 'SURGICAL' } }),
    prisma.procedureType.create({ data: { name: 'Laser Skin Resurfacing', category: 'LASER' } }),
    prisma.procedureType.create({ data: { name: 'IPL Photofacial', category: 'LASER' } }),
    prisma.procedureType.create({ data: { name: 'HydraFacial', category: 'FACIAL' } }),
    prisma.procedureType.create({ data: { name: 'Chemical Peel', category: 'FACIAL' } }),
    prisma.procedureType.create({ data: { name: 'CoolSculpting', category: 'BODY_CONTOURING' } }),
    prisma.procedureType.create({ data: { name: 'Liposuction', category: 'SURGICAL' } }),
    prisma.procedureType.create({ data: { name: 'Microneedling', category: 'SKIN_CARE' } }),
    prisma.procedureType.create({ data: { name: 'PRP Therapy', category: 'SKIN_CARE' } }),
  ]);
  console.log(`Created ${procedureTypes.length} procedure types`);

  // 4. Create 50 Patients
  const patients = await Promise.all(
    Array.from({ length: 50 }, (_, i) =>
      prisma.patient.create({
        data: {
          clinicId: clinic.id,
          externalRef: `PAT-${String(i + 1).padStart(4, '0')}`,
          email: `patient${i + 1}@example.com`,
          phone: `+1 (310) 555-${String(1000 + i).padStart(4, '0')}`,
          loyaltyPoints: Math.floor(Math.random() * 500),
        },
      })
    )
  );
  console.log(`Created ${patients.length} patients`);

  // 5. Create 7 Survey Templates
  const questionSets: Record<string, object[]> = {
    PRE_CONSULTATION: [
      { id: 'q1', type: 'text', text: 'What are your main aesthetic concerns today?', required: true },
      { id: 'q2', type: 'rating', text: 'How did you hear about Lumina Aesthetic Clinic?', options: ['Referral', 'Social Media', 'Google', 'Advertisement', 'Other'], required: true },
      { id: 'q3', type: 'rating', text: 'How would you rate your experience booking your appointment? (1-5)', min: 1, max: 5, required: true },
      { id: 'q4', type: 'text', text: 'Do you have any allergies or medical conditions we should know about?', required: false },
      { id: 'q5', type: 'nps', text: 'How likely are you to recommend Lumina to a friend or colleague? (0-10)', min: 0, max: 10, required: true },
    ],
    POST_CONSULTATION: [
      { id: 'q1', type: 'nps', text: 'How likely are you to recommend us after your consultation? (0-10)', min: 0, max: 10, required: true },
      { id: 'q2', type: 'rating', text: 'How would you rate your doctor\'s communication? (1-5)', min: 1, max: 5, required: true },
      { id: 'q3', type: 'rating', text: 'Did the consultation meet your expectations? (1-5)', min: 1, max: 5, required: true },
      { id: 'q4', type: 'text', text: 'What did you think of the treatment plan proposed?', required: false },
      { id: 'q5', type: 'text', text: 'Any additional comments about your consultation experience?', required: false },
    ],
    POST_PROCEDURE_24H: [
      { id: 'q1', type: 'nps', text: 'How was your overall procedure experience? (0-10)', min: 0, max: 10, required: true },
      { id: 'q2', type: 'rating', text: 'How would you rate your comfort during the procedure? (1-5)', min: 1, max: 5, required: true },
      { id: 'q3', type: 'text', text: 'Are you experiencing any unexpected discomfort or concerns?', required: false },
      { id: 'q4', type: 'rating', text: 'Were the aftercare instructions clear? (1-5)', min: 1, max: 5, required: true },
    ],
    POST_PROCEDURE_7D: [
      { id: 'q1', type: 'nps', text: 'How satisfied are you with your results so far? (0-10)', min: 0, max: 10, required: true },
      { id: 'q2', type: 'rating', text: 'How would you rate the recovery process? (1-5)', min: 1, max: 5, required: true },
      { id: 'q3', type: 'text', text: 'Describe your results and recovery so far.', required: true },
      { id: 'q4', type: 'rating', text: 'Did the results meet your expectations at this stage? (1-5)', min: 1, max: 5, required: true },
      { id: 'q5', type: 'text', text: 'Any concerns or questions about your recovery?', required: false },
    ],
    POST_PROCEDURE_30D: [
      { id: 'q1', type: 'nps', text: 'How satisfied are you with your final results? (0-10)', min: 0, max: 10, required: true },
      { id: 'q2', type: 'rating', text: 'Overall satisfaction with your treatment experience? (1-5)', min: 1, max: 5, required: true },
      { id: 'q3', type: 'text', text: 'Please describe your overall experience and results.', required: true },
      { id: 'q4', type: 'text', text: 'Would you consider additional treatments? Why or why not?', required: false },
      { id: 'q5', type: 'rating', text: 'Likelihood to return for future treatments? (1-5)', min: 1, max: 5, required: true },
    ],
    LOYALTY: [
      { id: 'q1', type: 'nps', text: 'As a returning client, how likely are you to recommend Lumina? (0-10)', min: 0, max: 10, required: true },
      { id: 'q2', type: 'rating', text: 'How has your experience evolved since becoming a member? (1-5)', min: 1, max: 5, required: true },
      { id: 'q3', type: 'text', text: 'What do you love most about being a Lumina member?', required: false },
      { id: 'q4', type: 'text', text: 'What additional services would you like us to offer?', required: false },
    ],
    COMPLAINT_ESCALATION: [
      { id: 'q1', type: 'nps', text: 'On a scale of 0-10, how satisfied are you with how your complaint was handled?', min: 0, max: 10, required: true },
      { id: 'q2', type: 'rating', text: 'Was your concern addressed promptly? (1-5)', min: 1, max: 5, required: true },
      { id: 'q3', type: 'text', text: 'Please describe your complaint in detail.', required: true },
      { id: 'q4', type: 'text', text: 'What resolution would you like to see?', required: true },
      { id: 'q5', type: 'rating', text: 'Has this issue affected your trust in our clinic? (1-5)', min: 1, max: 5, required: true },
    ],
  };

  const surveyTemplates = await Promise.all(
    TOUCHPOINTS.map(touchpoint =>
      prisma.surveyTemplate.create({
        data: {
          clinicId: clinic.id,
          name: `${touchpoint.replace(/_/g, ' ')} Survey`,
          touchpoint,
          channel: touchpoint === 'PRE_CONSULTATION' ? 'TABLET' :
            touchpoint === 'COMPLAINT_ESCALATION' ? 'EMAIL' :
              touchpoint === 'LOYALTY' ? 'EMAIL' : 'QR_CODE',
          questions: JSON.stringify(questionSets[touchpoint]),
          isActive: true,
        },
      })
    )
  );
  console.log(`Created ${surveyTemplates.length} survey templates`);

  // 6. Create 200 Feedback Records over last 90 days
  const feedbacks = [];
  const statuses = ['NEW', 'ACKNOWLEDGED', 'IN_PROGRESS', 'ESCALATED', 'RESOLVED', 'CLOSED'];

  for (let i = 0; i < 200; i++) {
    const daysAgo = Math.floor(Math.random() * 90);
    const receivedAt = new Date(Date.now() - daysAgo * 86400000);

    // Intentional NPS dip 50-60 days ago
    const inDipPeriod = daysAgo >= 50 && daysAgo <= 60;

    // ~15% negative, ~5% critical, rest positive/neutral
    let rawText: string;
    let npsScore: number;
    const rand = Math.random();
    const criticalRand = Math.random() < 0.04; // 4% critical

    if (criticalRand) {
      rawText = CRITICAL_TEXTS[Math.floor(Math.random() * CRITICAL_TEXTS.length)];
      npsScore = Math.floor(Math.random() * 4); // 0-3
    } else if (inDipPeriod || rand < 0.15) {
      rawText = NEGATIVE_TEXTS[Math.floor(Math.random() * NEGATIVE_TEXTS.length)];
      npsScore = inDipPeriod
        ? Math.floor(Math.random() * 5) // 0-4 during dip
        : Math.floor(Math.random() * 6); // 0-5 normal negative
    } else if (rand < 0.30) {
      rawText = NEUTRAL_TEXTS[Math.floor(Math.random() * NEUTRAL_TEXTS.length)];
      npsScore = 6 + Math.floor(Math.random() * 3); // 6-8
    } else {
      rawText = POSITIVE_TEXTS[Math.floor(Math.random() * POSITIVE_TEXTS.length)];
      npsScore = 8 + Math.floor(Math.random() * 3); // 8-10
    }

    const overallRating = Math.max(1, Math.min(5, Math.round(npsScore / 2)));
    const sentiment = analyzeSentiment(rawText);
    const categories = CATEGORIES_LIST[Math.floor(Math.random() * CATEGORIES_LIST.length)];
    const categoriesStr = JSON.stringify(categories);
    const patient = patients[Math.floor(Math.random() * patients.length)];
    const provider = providers[Math.floor(Math.random() * providers.length)];
    const procedureType = procedureTypes[Math.floor(Math.random() * procedureTypes.length)];
    const touchpoint = TOUCHPOINTS[Math.floor(Math.random() * TOUCHPOINTS.length)];
    const channel = CHANNELS[Math.floor(Math.random() * CHANNELS.length)];

    const triage = triageFeedback({
      npsScore,
      sentimentScore: sentiment.score,
      rawText,
      categories: categoriesStr,
    });
    const assignedDept = routeFeedback(categories);

    // Determine status based on age
    let status: string;
    if (daysAgo < 1) status = 'NEW';
    else if (daysAgo < 3) status = statuses[Math.floor(Math.random() * 3)];
    else if (daysAgo < 7) status = statuses[Math.floor(Math.random() * 4)];
    else status = statuses[Math.floor(Math.random() * 6)];

    const slaBreached = triage.slaDeadline < new Date() && !['RESOLVED', 'CLOSED'].includes(status) && Math.random() < 0.2;

    const acknowledgedAt = ['ACKNOWLEDGED', 'IN_PROGRESS', 'ESCALATED', 'RESOLVED', 'CLOSED'].includes(status)
      ? new Date(receivedAt.getTime() + Math.random() * 3600000 * 4)
      : null;
    const resolvedAt = ['RESOLVED', 'CLOSED'].includes(status)
      ? new Date(receivedAt.getTime() + Math.random() * 86400000 * 5)
      : null;

    feedbacks.push({
      clinicId: clinic.id,
      patientId: patient.id,
      providerId: provider.id,
      procedureTypeId: procedureType.id,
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
      slaBreached,
      assignedDept,
      assignedTo: ['IN_PROGRESS', 'ESCALATED', 'RESOLVED', 'CLOSED'].includes(status) ? provider.name : null,
      status,
      receivedAt,
      acknowledgedAt,
      resolvedAt,
    });
  }

  const createdFeedbacks = [];
  for (const data of feedbacks) {
    const f = await prisma.feedback.create({ data });
    createdFeedbacks.push(f);
  }
  console.log(`Created ${createdFeedbacks.length} feedback records`);

  // 7. Create WorkflowEvents for non-NEW feedbacks
  for (const f of createdFeedbacks) {
    if (f.status === 'NEW') continue;

    await prisma.workflowEvent.create({
      data: {
        feedbackId: f.id,
        eventType: 'ACKNOWLEDGED',
        fromStatus: 'NEW',
        toStatus: 'ACKNOWLEDGED',
        performedBy: 'admin',
        createdAt: f.acknowledgedAt || new Date(f.receivedAt.getTime() + 1800000),
      },
    });

    if (['IN_PROGRESS', 'ESCALATED', 'RESOLVED', 'CLOSED'].includes(f.status)) {
      await prisma.workflowEvent.create({
        data: {
          feedbackId: f.id,
          eventType: 'ASSIGNED',
          fromStatus: 'ACKNOWLEDGED',
          toStatus: 'IN_PROGRESS',
          performedBy: f.assignedTo || 'admin',
          notes: `Assigned to ${f.assignedDept}`,
          createdAt: new Date((f.acknowledgedAt || f.receivedAt).getTime() + 3600000),
        },
      });
    }

    if (f.status === 'ESCALATED') {
      await prisma.workflowEvent.create({
        data: {
          feedbackId: f.id,
          eventType: 'ESCALATED',
          fromStatus: 'IN_PROGRESS',
          toStatus: 'ESCALATED',
          performedBy: 'admin',
          notes: 'Escalated due to severity',
          createdAt: new Date((f.acknowledgedAt || f.receivedAt).getTime() + 7200000),
        },
      });
    }

    if (['RESOLVED', 'CLOSED'].includes(f.status) && f.resolvedAt) {
      await prisma.workflowEvent.create({
        data: {
          feedbackId: f.id,
          eventType: 'RESOLVED',
          fromStatus: 'IN_PROGRESS',
          toStatus: 'RESOLVED',
          performedBy: f.assignedTo || 'admin',
          notes: 'Issue resolved to patient satisfaction',
          createdAt: f.resolvedAt,
        },
      });
    }

    if (f.status === 'CLOSED' && f.resolvedAt) {
      await prisma.workflowEvent.create({
        data: {
          feedbackId: f.id,
          eventType: 'CLOSED',
          fromStatus: 'RESOLVED',
          toStatus: 'CLOSED',
          performedBy: 'admin',
          createdAt: new Date(f.resolvedAt.getTime() + 86400000),
        },
      });
    }

    if (f.slaBreached) {
      await prisma.workflowEvent.create({
        data: {
          feedbackId: f.id,
          eventType: 'SLA_BREACHED',
          performedBy: 'system',
          notes: 'SLA deadline passed without resolution',
          createdAt: f.slaDeadline || new Date(),
        },
      });
    }
  }
  console.log('Created workflow events');

  // 8. Communications
  for (const f of createdFeedbacks.slice(0, 100)) {
    const isSent = ['ACKNOWLEDGED', 'IN_PROGRESS', 'ESCALATED', 'RESOLVED', 'CLOSED'].includes(f.status);
    await prisma.communication.create({
      data: {
        feedbackId: f.id,
        channel: 'EMAIL',
        type: 'ACKNOWLEDGEMENT',
        recipientRef: f.patientId || undefined,
        subject: 'We received your feedback',
        body: 'Thank you for your feedback. We have received your message and will be in touch shortly.',
        status: isSent ? 'SENT' : 'PENDING',
        sentAt: isSent ? new Date(f.receivedAt.getTime() + 1800000) : null,
      },
    });

    if (['RESOLVED', 'CLOSED'].includes(f.status) && f.resolvedAt) {
      await prisma.communication.create({
        data: {
          feedbackId: f.id,
          channel: 'EMAIL',
          type: 'RESOLUTION_NOTICE',
          recipientRef: f.patientId || undefined,
          subject: 'Your feedback has been resolved',
          body: 'We are pleased to inform you that your feedback has been resolved. Thank you for helping us improve.',
          status: 'SENT',
          sentAt: new Date(f.resolvedAt.getTime() + 3600000),
        },
      });
    }
  }
  console.log('Created communications');

  // 9. CoachingLogs for STAFF_BEHAVIOR feedbacks
  const staffBehaviorFeedbacks = createdFeedbacks.filter(f => {
    let cats: string[] = [];
    try { cats = JSON.parse(f.categories); } catch { cats = []; }
    return cats.includes('STAFF_BEHAVIOR') && f.providerId;
  });

  for (const f of staffBehaviorFeedbacks.slice(0, 15)) {
    await prisma.coachingLog.create({
      data: {
        feedbackId: f.id,
        providerId: f.providerId!,
        triggeredBy: 'system',
        notes: 'Coaching session recommended due to staff behavior feedback.',
        acknowledgedByProvider: Math.random() > 0.5,
        createdAt: new Date(f.receivedAt.getTime() + 86400000),
      },
    });
  }
  console.log('Created coaching logs');

  // 10. Anomaly Alerts
  await Promise.all([
    prisma.anomalyAlert.create({
      data: {
        clinicId: clinic.id,
        alertType: 'NPS_DROP',
        description: 'NPS dropped by 18 points in the last 7 days vs 90-day baseline (dip period detected)',
        threshold: 42,
        actual: 24,
        isResolved: true,
        detectedAt: new Date(Date.now() - 55 * 86400000),
        resolvedAt: new Date(Date.now() - 48 * 86400000),
      },
    }),
    prisma.anomalyAlert.create({
      data: {
        clinicId: clinic.id,
        alertType: 'COMPLAINT_SPIKE',
        description: 'Complaint rate spiked to 28% vs baseline 8% (3.1 standard deviations)',
        threshold: 0.18,
        actual: 0.28,
        isResolved: true,
        detectedAt: new Date(Date.now() - 52 * 86400000),
        resolvedAt: new Date(Date.now() - 45 * 86400000),
      },
    }),
    prisma.anomalyAlert.create({
      data: {
        clinicId: clinic.id,
        alertType: 'NPS_DROP',
        description: 'NPS dropped by 12 points in the last 7 days vs 90-day baseline',
        threshold: 38,
        actual: 26,
        isResolved: false,
        detectedAt: new Date(Date.now() - 3 * 86400000),
      },
    }),
    prisma.anomalyAlert.create({
      data: {
        clinicId: clinic.id,
        alertType: 'SLA_BREACH_RATE',
        description: 'SLA breach rate exceeded 25% for CRITICAL severity tickets this week',
        threshold: 0.15,
        actual: 0.27,
        isResolved: false,
        detectedAt: new Date(Date.now() - 2 * 86400000),
      },
    }),
    prisma.anomalyAlert.create({
      data: {
        clinicId: clinic.id,
        alertType: 'COMPLAINT_SPIKE',
        description: 'Complaint rate increased to 22% vs baseline 9% this week',
        threshold: 0.19,
        actual: 0.22,
        isResolved: false,
        detectedAt: new Date(Date.now() - 1 * 86400000),
      },
    }),
  ]);
  console.log('Created anomaly alerts');

  // 11. Report Snapshots
  const weeklyNps = calculateNPS(
    createdFeedbacks
      .filter(f => f.npsScore != null && f.receivedAt > new Date(Date.now() - 7 * 86400000))
      .map(f => f.npsScore!)
  );
  const monthlyNps = calculateNPS(
    createdFeedbacks
      .filter(f => f.npsScore != null && f.receivedAt > new Date(Date.now() - 30 * 86400000))
      .map(f => f.npsScore!)
  );

  await Promise.all([
    prisma.reportSnapshot.create({
      data: {
        clinicId: clinic.id,
        period: 'WEEKLY',
        startDate: new Date(Date.now() - 7 * 86400000),
        endDate: new Date(),
        data: JSON.stringify({
          totalFeedback: createdFeedbacks.filter(f => f.receivedAt > new Date(Date.now() - 7 * 86400000)).length,
          nps: weeklyNps,
          sentimentBreakdown: { VERY_POSITIVE: 8, POSITIVE: 12, NEUTRAL: 5, NEGATIVE: 3, VERY_NEGATIVE: 2 },
          categoryCount: { CLINICAL_OUTCOMES: 10, GENERAL_EXPERIENCE: 8, STAFF_BEHAVIOR: 5, SCHEDULING_WAIT_TIMES: 4, COMPLAINT: 3 },
          statusCount: { NEW: 5, ACKNOWLEDGED: 4, IN_PROGRESS: 6, RESOLVED: 8, CLOSED: 7 },
          slaComplianceRate: 84,
          slaBreachedCount: 5,
        }),
      },
    }),
    prisma.reportSnapshot.create({
      data: {
        clinicId: clinic.id,
        period: 'MONTHLY',
        startDate: new Date(Date.now() - 30 * 86400000),
        endDate: new Date(),
        data: JSON.stringify({
          totalFeedback: createdFeedbacks.filter(f => f.receivedAt > new Date(Date.now() - 30 * 86400000)).length,
          nps: monthlyNps,
          sentimentBreakdown: { VERY_POSITIVE: 30, POSITIVE: 35, NEUTRAL: 18, NEGATIVE: 10, VERY_NEGATIVE: 7 },
          categoryCount: { CLINICAL_OUTCOMES: 28, GENERAL_EXPERIENCE: 22, STAFF_BEHAVIOR: 15, SCHEDULING_WAIT_TIMES: 12, COMPLAINT: 10, POST_CARE_SUPPORT: 8 },
          statusCount: { NEW: 8, ACKNOWLEDGED: 10, IN_PROGRESS: 15, ESCALATED: 5, RESOLVED: 32, CLOSED: 30 },
          slaComplianceRate: 81,
          slaBreachedCount: 19,
        }),
      },
    }),
  ]);
  console.log('Created report snapshots');

  console.log('Seeding complete!');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
