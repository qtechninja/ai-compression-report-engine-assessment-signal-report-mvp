import { Link } from 'react-router-dom';
import { FileBarChart2, ArrowRight } from 'lucide-react';
import Card, { CardBody } from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import { EmptyState, ErrorState, SkeletonGrid } from '../components/ui/States';
import { useApi, bandColor, bandLabel } from '../lib/useApi';

export default function ReportsPage() {
  const { data, loading, error, reload } = useApi('/reports', []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
        <p className="mt-1 text-sm text-gray-600">Executive Signal Reports generated from scored assessments.</p>
      </div>

      {loading ? (
        <SkeletonGrid count={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !data?.length ? (
        <EmptyState
          icon={FileBarChart2}
          title="No reports yet"
          message="Complete and score an assessment to generate its first signal report."
          action={<Link to="/assessments"><Button>Go to Assessments</Button></Link>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {data.map((r) => {
            const c = bandColor(r.cri || 0);
            return (
              <Link key={r.id} to={`/reports/${r.id}`}>
                <Card hover className="h-full">
                  <CardBody className="space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-gray-900 leading-snug">{r.title}</h3>
                      <Badge tone="primary">{r.tier}</Badge>
                    </div>
                    <div className="flex items-center gap-6">
                      <div>
                        <p className="text-xs text-gray-500">CRI</p>
                        <p className={`text-xl font-bold ${c.text}`}>{r.cri ?? '—'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">CVI</p>
                        <p className="text-xl font-bold text-gray-900">{r.cvi ?? '—'}</p>
                      </div>
                      <Badge status={bandLabel(r.cri || 0)} className="ml-auto" />
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-sm">
                      <span className="text-gray-500">{new Date(r.createdAt).toLocaleDateString()}</span>
                      <span className="inline-flex items-center gap-1 font-medium text-primary-600">
                        View <ArrowRight className="w-4 h-4" />
                      </span>
                    </div>
                  </CardBody>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
