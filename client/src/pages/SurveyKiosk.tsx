import React, { useEffect, useState, useCallback } from 'react';
import { getTemplates, submitSurveyResponse } from '../api/surveys';
import type { SurveyTemplate } from '../types';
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

export default function SurveyKiosk() {
  const [template, setTemplate] = useState<SurveyTemplate | null>(null);
  const [questions, setQuestions] = useState<SurveyQuestion[]>([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [submitted, setSubmitted] = useState(false);
  const [resetTimer, setResetTimer] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getTemplates({ touchpoint: 'POST_CONSULTATION' })
      .then(templates => {
        const t = templates[0];
        if (t) {
          setTemplate(t);
          setQuestions(JSON.parse(t.questions));
        }
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const reset = useCallback(() => {
    setCurrentQ(0);
    setAnswers({});
    setSubmitted(false);
    if (resetTimer) clearTimeout(resetTimer);
    setResetTimer(null);
  }, [resetTimer]);

  useEffect(() => {
    if (submitted) {
      const timer = window.setTimeout(reset, 30000);
      setResetTimer(timer);
      return () => clearTimeout(timer);
    }
  }, [submitted]);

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

  const handleNext = async () => {
    if (currentQ < questions.length - 1) {
      setCurrentQ(prev => prev + 1);
    } else {
      // Submit
      if (!template) return;
      setSubmitting(true);
      setError('');
      try {
        // Map answers to standard keys
        const mappedAnswers: Record<string, unknown> = {};
        questions.forEach((q, i) => {
          if (q.type === 'nps') mappedAnswers['nps'] = answers[q.id];
          else if (q.type === 'rating') mappedAnswers[`rating_${i}`] = answers[q.id];
          else mappedAnswers['comments'] = answers[q.id];
        });

        await submitSurveyResponse({
          templateId: template.id,
          answers: mappedAnswers,
          submittedVia: 'KIOSK',
        });
        setSubmitted(true);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Submission failed');
      } finally {
        setSubmitting(false);
      }
    }
  };

  if (loading) return <div className="loading">Loading survey...</div>;

  if (submitted) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--background)',
        padding: 40,
        textAlign: 'center',
      }}>
        <div style={{ fontSize: 64, marginBottom: 24 }}>✦</div>
        <div style={{ fontSize: 28, fontWeight: 700, marginBottom: 12, color: 'var(--success)' }}>
          Thank You!
        </div>
        <div style={{ fontSize: 16, color: 'var(--muted)', maxWidth: 400, marginBottom: 32 }}>
          Your feedback helps us deliver the best aesthetic experience. We truly value your time and input.
        </div>
        <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 16 }}>
          This survey will reset automatically in 30 seconds
        </div>
        <button className="btn btn-primary" onClick={reset}>Start New Survey</button>
      </div>
    );
  }

  if (!template || questions.length === 0) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="empty-state">No survey template available.</div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--background)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '40px 20px',
    }}>
      <div style={{ width: '100%', maxWidth: 620 }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--primary)' }}>✦ Lumina Aesthetic Clinic</div>
          <div style={{ fontSize: 14, color: 'var(--muted)', marginTop: 4 }}>Post-Consultation Feedback</div>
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
            <RatingScale
              min={currentQuestion.min ?? 1}
              max={currentQuestion.max ?? 5}
              value={answer as number | undefined}
              onChange={handleAnswer}
            />
          )}
          {currentQuestion?.type === 'text' && (
            <TextQuestion value={(answer as string) || ''} onChange={handleAnswer} />
          )}

          {error && <div className="error-state mt-16">{error}</div>}

          <div className="flex-between mt-24">
            <button
              className="btn"
              onClick={() => setCurrentQ(prev => Math.max(0, prev - 1))}
              disabled={currentQ === 0}
            >
              ← Back
            </button>
            <button
              className="btn btn-primary"
              onClick={handleNext}
              disabled={!canProceed() || submitting}
            >
              {submitting ? 'Submitting...' : currentQ < questions.length - 1 ? 'Next →' : 'Submit Survey'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
