import { Link } from 'react-router-dom';
import { ClipboardList, FileBarChart2, Gauge, TrendingUp, ArrowRight, Plus } from 'lucide-react';
import Card, { CardBody } from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import { LoadingSpinner, ErrorState, EmptyState, SkeletonGrid } from '../components/ui/States';
import { useApi } from '../lib/useApi';

function StatCard({ icon: Icon, label, value, tint }) {
  return (
    <Card>
      <CardBody className="flex items-center gap-4">
        <div className={`flex h-12 w-12 items-center justify-center rounded-lg ${tint}`}>
          <Icon className="w-6 h-6" />
        </div>
        <div>
          <p className="text-sm text-gray-600">{label}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
        </div>
      </CardBody>
    </Card>
  );
}

export default function DashboardPage() {
  const stats = useApi('/assessments/stats', []);
  const list = useApi('/assessments', []);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="mt-1 text-sm text-gray-600">
            Governed compression readiness across your assessment portfolio.
          </p>
        </div>
        <Link to="/assessments">
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            New Assessment
          </Button>
        </Link>
      </div>

      {/* Stats */}
      {stats.loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardBody>
                <div className="h-12 animate-pulse rounded bg-gray-100" />
              </CardBody>
            </Card>
          ))}
        </div>
      ) : stats.error ? (
        <ErrorState message={stats.error} onRetry={stats.reload} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard icon={ClipboardList} label="Assessments" value={stats.data.total} tint="bg-primary-50 text-primary-600" />
          <StatCard icon={FileBarChart2} label="Reports Generated" value={stats.data.reports} tint="bg-emerald-50 text-emerald-600" />
          <StatCard icon={Gauge} label="Avg CRI" value={stats.data.avgCri} tint="bg-amber-50 text-amber-600" />
          <StatCard icon={TrendingUp} label="Avg CVI" value={stats.data.avgCvi} tint="bg-violet-50 text-violet-600" />
        </div>
      )}

      {/* Recent assessments */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Recent Assessments</h2>
          <Link to="/assessments" className="text-sm font-medium text-primary-600 hover:underline inline-flex items-center gap-1">
            View all <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {list.loading ? (
          <SkeletonGrid count={6} />
        ) : list.error ? (
          <ErrorState message={list.error} onRetry={list.reload} />
        ) : !list.data?.length ? (
          <EmptyState
            title="No assessments yet"
            message="Create your first assessment to begin scoring compression readiness."
            action={<Link to="/assessments"><Button><Plus className="w-4 h-4 mr-2" />New Assessment</Button></Link>}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {list.data.slice(0, 6).map((a) => (
              <Link key={a.id} to={`/assessments/${a.id}`}>
                <Card hover className="h-full">
                  <CardBody className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-gray-900 leading-snug">{a.title}</h3>
                      <Badge status={a.status} />
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone="primary">{a.tier}</Badge>
                    </div>
                    <div className="flex items-center gap-6 pt-2 border-t border-gray-100">
                      <div>
                        <p className="text-xs text-gray-500">CRI</p>
                        <p className="text-lg font-bold text-gray-900">{a.cri ?? '—'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">CVI</p>
                        <p className="text-lg font-bold text-gray-900">{a.cvi ?? '—'}</p>
                      </div>
                    </div>
                  </CardBody>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
