import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Network, Gauge, TrendingUp, Layers, AlertTriangle, Route, Lightbulb } from 'lucide-react';
import Card, { CardBody } from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import ProgressionPathways from '../components/ProgressionPathways';
import { LoadingSpinner, ErrorState } from '../components/ui/States';
import { bandColor, bandLabel } from '../lib/useApi';
import { api } from '../lib/api';

function IndexCard({ icon: Icon, label, value, sub }) {
  const c = bandColor(value || 0);
  return (
    <Card>
      <CardBody className="flex items-center gap-4">
        <div className={`flex h-12 w-12 items-center justify-center rounded-lg ${c.soft}`}>
          <Icon className={`w-6 h-6 ${c.text}`} />
        </div>
        <div>
          <p className="text-sm text-gray-600">{label}</p>
          <p className="text-2xl font-bold text-gray-900">{value ?? '—'}</p>
          {sub && <p className="text-xs text-gray-500">{sub}</p>}
        </div>
      </CardBody>
    </Card>
  );
}

const SEVERITY_TONE = { positive: 'success', warning: 'warning', critical: 'danger' };

function SectionBlock({ section }) {
  return (
    <Card>
      <CardBody className="space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">{section.title}</h2>
        {section.body && <p className="text-sm text-gray-600">{section.body}</p>}

        {section.metrics && (
          <div className="flex flex-wrap gap-4">
            {section.metrics.map((m) => (
              <div key={m.label} className="rounded-lg bg-gray-50 px-4 py-3">
                <p className="text-xs text-gray-500">{m.label}</p>
                <p className="text-lg font-bold text-gray-900">{m.value}</p>
                <Badge status={m.band} />
              </div>
            ))}
          </div>
        )}

        {section.rows && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-left text-xs uppercase tracking-wide text-gray-500">
                  <th className="py-2 pr-4 font-medium">Layer</th>
                  <th className="py-2 pr-4 font-medium">Score</th>
                  <th className="py-2 font-medium">Band</th>
                </tr>
              </thead>
              <tbody>
                {section.rows.map((r, i) => (
                  <tr key={r.layer} className={i % 2 ? 'bg-gray-50' : ''}>
                    <td className="py-2.5 pr-4 font-medium text-gray-800">{r.layer}</td>
                    <td className="py-2.5 pr-4 font-semibold text-gray-900">{r.score}</td>
                    <td className="py-2.5"><Badge status={r.band} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {section.formations && (
          <div className="space-y-3">
            {section.formations.map((f, i) => (
              <div key={i} className="rounded-lg border border-gray-200 p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-medium text-gray-900">{f.name}</h3>
                  <Badge status={f.severity} tone={SEVERITY_TONE[f.severity]} />
                </div>
                <p className="mt-1 text-sm text-gray-600">{f.detail}</p>
                {f.layers?.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {f.layers.map((l) => <Badge key={l} tone="neutral">{l}</Badge>)}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {section.priorities && (
          section.priorities.length ? (
            <div className="space-y-2">
              {section.priorities.map((p, i) => (
                <div key={i} className="flex items-center justify-between rounded-lg bg-gray-50 px-4 py-3">
                  <span className="flex items-center gap-2 text-sm font-medium text-gray-800">
                    <AlertTriangle className="w-4 h-4 text-amber-500" /> {p.layer}
                  </span>
                  <span className="flex items-center gap-3">
                    <span className="text-sm font-semibold text-gray-900">{p.score}</span>
                    <Badge status={p.urgency} />
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-emerald-700">No layers below the intervention threshold.</p>
          )
        )}

        {section.pathways && <ProgressionPathways pathways={section.pathways} embedded />}
      </CardBody>
    </Card>
  );
}

const ICON_FOR = {
  layer_breakdown: Layers,
  compression_formations: Network,
  intervention_priorities: AlertTriangle,
  progression_pathways: Route,
};

export default function ReportPage() {
  const { id, assessmentId } = useParams();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      let reportId = id;
      if (!reportId && assessmentId) {
        const res = await api.get(`/reports/by-assessment/${assessmentId}`);
        reportId = res.data.id;
      }
      const res = await api.get(`/reports/${reportId}`);
      setReport(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, assessmentId]);

  if (loading) return <LoadingSpinner label="Loading report…" />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!report) return <ErrorState message="Report not found" onRetry={load} />;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <Link to="/reports" className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to reports
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-primary-600">Executive Signal Report</p>
          <h1 className="text-2xl font-bold text-gray-900">{report.title}</h1>
          <div className="mt-2 flex items-center gap-2">
            <Badge tone="primary">{report.tier} tier</Badge>
            <Badge status={bandLabel(report.cri || 0)} />
          </div>
        </div>
        <Link to={`/map/${report.id}`}>
          <Button variant="secondary"><Network className="w-4 h-4 mr-2" />Compression Map</Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <IndexCard icon={Gauge} label="Compression Readiness Index" value={report.cri} sub="CRI — mean signal across 8 layers" />
        <IndexCard icon={TrendingUp} label="Compression Value Index" value={report.cvi} sub="CVI — value-weighted readiness" />
      </div>

      <div className="rounded-lg border border-primary-100 bg-primary-50 p-4 flex items-start gap-3">
        <Lightbulb className="w-5 h-5 text-primary-600 shrink-0 mt-0.5" />
        <p className="text-sm text-primary-900">
          This report is governed by the <strong>{report.tier}</strong> tier — sections and constraints are determined by
          rule-based logic, not generative output.
        </p>
      </div>

      {report.sections.map((section) => (
        <div key={section.key} className="scroll-mt-20" id={section.key}>
          <div className="mb-2 flex items-center gap-2 text-gray-400">
            {ICON_FOR[section.key] && (() => { const I = ICON_FOR[section.key]; return <I className="w-4 h-4" />; })()}
          </div>
          <SectionBlock section={section} />
        </div>
      ))}
    </div>
  );
}
