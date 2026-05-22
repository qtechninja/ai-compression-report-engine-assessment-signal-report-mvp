import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Network, FileBarChart2, AlertCircle } from 'lucide-react';
import Card, { CardBody } from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import AlignmentMap from '../components/AlignmentMap';
import { LoadingSpinner, ErrorState, EmptyState } from '../components/ui/States';
import { useApi, bandColor } from '../lib/useApi';
import { api } from '../lib/api';

const SEVERITY_TONE = { positive: 'success', warning: 'warning', critical: 'danger' };

// Picker shown when no report is selected.
function MapPicker() {
  const { data, loading, error, reload } = useApi('/reports', []);
  if (loading) return <LoadingSpinner label="Loading reports…" />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data?.length)
    return (
      <EmptyState
        icon={Network}
        title="No maps available"
        message="Score an assessment to generate a Compression Alignment Map."
        action={<Link to="/assessments"><Button>Go to Assessments</Button></Link>}
      />
    );
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {data.map((r) => {
        const c = bandColor(r.cri || 0);
        return (
          <Link key={r.id} to={`/map/${r.id}`}>
            <Card hover className="h-full">
              <CardBody className="space-y-3">
                <h3 className="font-semibold text-gray-900 leading-snug">{r.title}</h3>
                <div className="flex items-center gap-2">
                  <Badge tone="primary">{r.tier}</Badge>
                  <span className={`text-sm font-semibold ${c.text}`}>CRI {r.cri ?? '—'}</span>
                </div>
                <p className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-600">
                  <Network className="w-4 h-4" /> Open alignment map
                </p>
              </CardBody>
            </Card>
          </Link>
        );
      })}
    </div>
  );
}

export default function CompressionMapPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [map, setMap] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const load = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/reports/${id}/map`);
      setMap(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Compression Alignment Map</h1>
          <p className="mt-1 text-sm text-gray-600">
            Signal scores across the 8 layers with priority intervention markers.
          </p>
        </div>
        {id && (
          <Button variant="secondary" onClick={() => navigate('/map')}>Change map</Button>
        )}
      </div>

      {!id ? (
        <MapPicker />
      ) : loading ? (
        <LoadingSpinner label="Building map…" />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : !map ? (
        <ErrorState message="Map data unavailable" onRetry={load} />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-lg font-semibold text-gray-900">{map.title}</h2>
            <Badge tone="primary">{map.tier}</Badge>
            <Badge tone="neutral">CRI {map.cri ?? '—'}</Badge>
            <Badge tone="neutral">CVI {map.cvi ?? '—'}</Badge>
            <Link to={`/reports/${map.reportId}`} className="ml-auto">
              <Button variant="secondary"><FileBarChart2 className="w-4 h-4 mr-2" />View Report</Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2">
              <CardBody>
                <AlignmentMap layers={map.layers} />
                <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-gray-100 pt-4 text-xs text-gray-600">
                  <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Strong (≥70)</span>
                  <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Developing (45–69)</span>
                  <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-red-500" /> At Risk (&lt;45)</span>
                  <span className="inline-flex items-center gap-1.5"><AlertCircle className="w-3.5 h-3.5 text-red-500" /> Priority intervention</span>
                </div>
              </CardBody>
            </Card>

            <Card>
              <CardBody className="space-y-4">
                <h3 className="font-semibold text-gray-900">Detected Formations</h3>
                {map.formations?.length ? (
                  <div className="space-y-3">
                    {map.formations.map((f, i) => (
                      <div key={i} className="rounded-lg border border-gray-200 p-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-medium text-gray-900">{f.name}</span>
                          <Badge status={f.severity} tone={SEVERITY_TONE[f.severity]} />
                        </div>
                        <p className="mt-1 text-xs text-gray-600">{f.detail}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">No formations detected.</p>
                )}
              </CardBody>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
