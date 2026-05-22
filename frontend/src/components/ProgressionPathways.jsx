import { Route, ChevronRight } from 'lucide-react';
import Badge from './ui/Badge';
import Card, { CardBody } from './ui/Card';
import { EmptyState } from './ui/States';

// Progression pathways panel — post-report next-step recommendations.
export default function ProgressionPathways({ pathways = [], embedded = false }) {
  const body = (
    <>
      {!embedded && (
        <div className="flex items-center gap-2 mb-1">
          <Route className="w-5 h-5 text-primary-600" />
          <h2 className="text-lg font-semibold text-gray-900">Progression Pathways</h2>
        </div>
      )}
      {!pathways.length ? (
        <EmptyState title="No pathways" message="No next-step recommendations were derived." icon={Route} />
      ) : (
        <div className="space-y-3">
          {pathways.map((p, i) => (
            <div key={i} className="rounded-lg border border-gray-200 p-4 transition-colors hover:border-primary-200">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-700 text-xs font-bold">
                    {i + 1}
                  </div>
                  <div>
                    <h3 className="font-medium text-gray-900">{p.title}</h3>
                    <p className="mt-0.5 text-sm text-gray-600">{p.recommendation}</p>
                    {p.trigger && (
                      <p className="mt-1.5 inline-flex items-center gap-1 text-xs text-gray-500">
                        <ChevronRight className="w-3 h-3" /> Trigger: {p.trigger}
                      </p>
                    )}
                  </div>
                </div>
                <Badge status={p.priority} />
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );

  if (embedded) return body;
  return (
    <Card>
      <CardBody className="space-y-4">{body}</CardBody>
    </Card>
  );
}
