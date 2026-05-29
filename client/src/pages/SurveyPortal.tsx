import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getSurveyByToken, submitSurveyResponse } from '../api/surveys';
import NPSQuestion from '../components/survey/NPSQuestion';
import RatingScale from '../components/survey/RatingScale';
import TextQuestion from '../components/survey/TextQuestion';
import SurveyProgress from '../components/survey/SurveyProgress';

interface SurveyQuestion {
  id: string;
  type: 'nps' | 'rating' | 'text';
  text: string;
  required?: boolean;
  min?: number;
  max?: number;
}

export default function SurveyPortal() {
  const { token } = useParams<{ token: string }>();
  const [template, setTemplate] = useState<{ id: string; questions: string; touchpoint: string; channel: string } | null>(null);
  const [questions, setQuestions] = useState<SurveyQuestion[]>([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return;
    getSurveyByToken(token)
      .then((data: unknown) => {
        const tokenData = data as { template: { id: string; questions: string; touchpoint: string; channel: string } };
        const tmpl = tokenData.template;
        setTemplate(tmpl);
        setQuestions(JSON.parse(tmpl.questions));
      })
      .catch(err => setError(err.message || 'Token not found or expired'))
      .finally(() => setLoading(false));
  }, [token]);

  const currentQuestion = questions[currentQ];
  const answer = currentQuestion ? answers[currentQuestion.id] : undefined;

  const handleAnswer = (value: unknown) => {
    if (!currentQuestion) return;
    setAnswers(prev => ({ ...prev, [currentQuestion.id]: value }));
  };

  const canProceed = () => {
    if (!currentQuestion) return false;
    if (!currentQuestion.required) return true;
    return answers[currentQuestion.id] !== undefined && answers[currentQuestion.id] !== '';
  };

  const handleSubmit = async () => {
    if (!template) return;
    setSubmitting(true);
    setError('');
    try {
      const mappedAnswers: Record<string, unknown> = {};
      questions.forEach((q, i) => {
        if (q.type === 'nps') mappedAnswers['nps'] = answers[q.id];
        else if (q.type === 'rating') mappedAnswers[`rating_${i}`] = answers[q.id];
        else mappedAnswers['comments'] = answers[q.id];
      });

      await submitSurveyResponse({
        templateId: template.id,
        answers: mappedAnswers,
        submittedVia: 'WEB_PORTAL',
      });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="loading">Loading survey...</div>
    </div>
  );

  if (error) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 40 }}>
      <div className="card" style={{ maxWidth: 400, width: '100%', textAlign: 'center' }}>
        <div style={{ fontSize: 32, marginBottom: 16 }}>⚠</div>
        <div style={{ fontWeight: 600, marginBottom: 8 }}>Survey Not Available</div>
        <div style={{ color: 'var(--muted)' }}>{error}</div>
      </div>
    </div>
  );

  if (submitted) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 40 }}>
      <div className="card" style={{ maxWidth: 480, width: '100%', textAlign: 'center', padding: 48 }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>✦</div>
        <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--success)', marginBottom: 12 }}>Thank You!</div>
        <div style={{ color: 'var(--muted)' }}>Your feedback has been submitted successfully. We appreciate your time and will use your insights to continuously improve our services.</div>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight: '100vh', background: 'var(--background)', padding: '40px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{ width: '100%', maxWidth: 600 }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--primary)' }}>✦ Lumina Aesthetic Clinic</div>
          <div style={{ fontSize: 14, color: 'var(--muted)', marginTop: 4 }}>
            {template?.touchpoint?.replace(/_/g, ' ')} Survey
          </div>
        </div>

        <SurveyProgress current={currentQ + 1} total={questions.length} />

        <div className="card mt-16" style={{ padding: 32 }}>
          <div style={{ fontSize: 18, fontWeight: 600, marginBottom: 24, lineHeight: 1.4 }}>
            {currentQuestion?.text}
          </div>

          {currentQuestion?.type === 'nps' && (
            <NPSQuestion value={answer as number | undefined} onChange={handleAnswer} />
          )}
          {currentQuestion?.type === 'rating' && (
            <RatingScale min={currentQuestion.min ?? 1} max={currentQuestion.max ?? 5} value={answer as number | undefined} onChange={handleAnswer} />
          )}
          {currentQuestion?.type === 'text' && (
            <TextQuestion value={(answer as string) || ''} onChange={handleAnswer} />
          )}

          {error && <div className="error-state mt-16">{error}</div>}

          <div className="flex-between mt-24">
            <button className="btn" onClick={() => setCurrentQ(p => Math.max(0, p - 1))} disabled={currentQ === 0}>← Back</button>
            {currentQ < questions.length - 1 ? (
              <button className="btn btn-primary" onClick={() => setCurrentQ(p => p + 1)} disabled={!canProceed()}>Next →</button>
            ) : (
              <button className="btn btn-primary" onClick={handleSubmit} disabled={!canProceed() || submitting}>
                {submitting ? 'Submitting...' : 'Submit Survey'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
