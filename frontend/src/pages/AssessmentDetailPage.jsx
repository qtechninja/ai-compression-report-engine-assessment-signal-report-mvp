import { useEffect, useMemo, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, FileBarChart2 } from 'lucide-react';
import Card, { CardBody } from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import { Textarea } from '../components/ui/Input';
import { LoadingSpinner, ErrorState } from '../components/ui/States';
import { useApi } from '../lib/useApi';
import { useToast } from '../components/ui/Toast';
import { api } from '../lib/api';

const SCALE_LABELS = ['Very Low', 'Low', 'Moderate', 'High', 'Very High'];

function ScaleInput({ value, onChange }) {
  return (
    <div className="grid grid-cols-5 gap-2">
      {[1, 2, 3, 4, 5].map((n) => {
        const active = String(value) === String(n);
        return (
          <button
            key={n}
            type="button"
            onClick={() => onChange(String(n))}
            className={`flex flex-col items-center gap-1 rounded-lg border px-2 py-3 text-sm transition-all duration-150 ${
              active
                ? 'border-primary-500 bg-primary-50 text-primary-700 ring-1 ring-primary-500'
                : 'border-gray-300 bg-white text-gray-700 hover:border-primary-300 hover:bg-gray-50'
            }`}
          >
            <span className="text-base font-semibold">{n}</span>
            <span className="text-[10px] leading-tight text-center text-gray-500">{SCALE_LABELS[n - 1]}</span>
          </button>
        );
      })}
    </div>
  );
}

function ChoiceInput({ options, value, onChange }) {
  return (
    <div className="space-y-2">
      {options.map((opt) => {
        const active = value === opt;
        return (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={`flex w-full items-center gap-3 rounded-lg border px-4 py-3 text-left text-sm transition-all duration-150 ${
              active
                ? 'border-primary-500 bg-primary-50 text-primary-700 ring-1 ring-primary-500'
                : 'border-gray-300 bg-white text-gray-700 hover:border-primary-300 hover:bg-gray-50'
            }`}
          >
            <span className={`flex h-4 w-4 items-center justify-center rounded-full border ${active ? 'border-primary-600 bg-primary-600' : 'border-gray-300'}`}>
              {active && <Check className="w-3 h-3 text-white" />}
            </span>
            {opt}
          </button>
        );
      })}
    </div>
  );
}

export default function AssessmentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { data, loading, error, reload } = useApi(`/assessments/${id}/questions`, [id]);
  const meta = useApi(`/assessments/${id}`, [id]);

  const [answers, setAnswers] = useState({});
  const [step, setStep] = useState(0);
  const [scoring, setScoring] = useState(false);

  useEffect(() => {
    if (data?.answers) setAnswers(data.answers);
  }, [data]);

  // Group questions into steps by layer.
  const steps = useMemo(() => {
    if (!data?.questions) return [];
    const byLayer = {};
    for (const q of data.questions) {
      (byLayer[q.layer] = byLayer[q.layer] || []).push(q);
    }
    return (data.layers || []).map((l) => ({ layer: l, questions: byLayer[l.key] || [] })).filter((s) => s.questions.length);
  }, [data]);

  if (loading) return <LoadingSpinner label="Loading assessment…" />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!steps.length) return <ErrorState message="This assessment has no questions." onRetry={reload} />;

  const current = steps[step];
  const total = steps.length;
  const answeredCount = data.questions.filter((q) => answers[q.id] !== undefined && String(answers[q.id]).length > 0).length;
  const progress = Math.round((answeredCount / data.questions.length) * 100);

  const setAnswer = (qid, val) => setAnswers((a) => ({ ...a, [qid]: val }));

  const saveStep = async () => {
    const items = current.questions
      .filter((q) => answers[q.id] !== undefined && String(answers[q.id]).length > 0)
      .map((q) => ({ questionId: q.id, value: answers[q.id] }));
    if (items.length) {
      await api.post(`/assessments/${id}/responses`, { responses: items });
    }
  };

  const next = async () => {
    try {
      await saveStep();
      if (step < total - 1) setStep((s) => s + 1);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const finishAndScore = async () => {
    setScoring(true);
    try {
      await saveStep();
      const res = await api.post(`/assessments/${id}/score`, {});
      toast.success('Report generated');
      navigate(`/reports/${res.data.reportId}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setScoring(false);
    }
  };

  const title = meta.data?.title || data.title || 'Assessment';
  const hasReport = meta.data?.hasReport;

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <Link to="/assessments" className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to assessments
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
          <div className="mt-2 flex items-center gap-2">
            {meta.data?.tier && <Badge tone="primary">{meta.data.tier}</Badge>}
            {meta.data?.status && <Badge status={meta.data.status} />}
          </div>
        </div>
        {hasReport && (
          <Link to={`/reports/assessment/${id}`}>
            <Button variant="secondary"><FileBarChart2 className="w-4 h-4 mr-2" />View Report</Button>
          </Link>
        )}
      </div>

      {/* Progress */}
      <div>
        <div className="flex items-center justify-between text-sm text-gray-600 mb-1.5">
          <span className="font-medium">Step {step + 1} of {total} — {current.layer.name}</span>
          <span>{progress}% complete</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
          <div className="h-full rounded-full bg-primary-600 transition-all duration-300" style={{ width: `${progress}%` }} />
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {steps.map((s, i) => (
            <button
              key={s.layer.key}
              onClick={() => setStep(i)}
              className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                i === step ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {s.layer.short}
            </button>
          ))}
        </div>
      </div>

      {/* Questions for current step */}
      <Card>
        <CardBody className="space-y-8">
          {current.questions.map((q) => (
            <div key={q.id} className="space-y-3">
              <label className="block text-sm font-medium text-gray-900">{q.prompt}</label>
              {q.inputType === 'scale' && (
                <ScaleInput value={answers[q.id]} onChange={(v) => setAnswer(q.id, v)} />
              )}
              {q.inputType === 'choice' && (
                <ChoiceInput options={q.options || []} value={answers[q.id]} onChange={(v) => setAnswer(q.id, v)} />
              )}
              {q.inputType === 'text' && (
                <Textarea
                  value={answers[q.id] || ''}
                  onChange={(e) => setAnswer(q.id, e.target.value)}
                  placeholder="Type your answer…"
                />
              )}
            </div>
          ))}
        </CardBody>
      </Card>

      {/* Nav */}
      <div className="flex items-center justify-between">
        <Button variant="secondary" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
          <ArrowLeft className="w-4 h-4 mr-2" /> Previous
        </Button>
        {step < total - 1 ? (
          <Button onClick={next}>
            Next <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        ) : (
          <Button onClick={finishAndScore} loading={scoring}>
            <Check className="w-4 h-4 mr-2" /> Finish & Generate Report
          </Button>
        )}
      </div>
    </div>
  );
}
