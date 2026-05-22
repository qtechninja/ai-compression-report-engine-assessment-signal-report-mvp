import { Loader2, AlertTriangle, Inbox } from 'lucide-react';
import Button from './Button';

export function LoadingSpinner({ label = 'Loading…' }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-gray-500">
      <Loader2 className="w-8 h-8 animate-spin text-primary-600" />
      <p className="mt-3 text-sm">{label}</p>
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="card animate-pulse">
      <div className="card-body space-y-3">
        <div className="h-4 w-2/3 rounded bg-gray-200" />
        <div className="h-3 w-1/3 rounded bg-gray-100" />
        <div className="h-8 w-full rounded bg-gray-100" />
      </div>
    </div>
  );
}

export function SkeletonGrid({ count = 6 }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}

export function ErrorState({ message = 'Something went wrong', onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="rounded-full bg-red-50 p-3">
        <AlertTriangle className="w-7 h-7 text-red-600" />
      </div>
      <p className="mt-4 text-base font-medium text-gray-900">Unable to load</p>
      <p className="mt-1 max-w-md text-sm text-gray-600">{message}</p>
      {onRetry && (
        <Button variant="secondary" className="mt-5" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function EmptyState({ title = 'Nothing here yet', message, icon: Icon = Inbox, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="rounded-full bg-gray-100 p-4">
        <Icon className="w-8 h-8 text-gray-400" />
      </div>
      <p className="mt-4 text-base font-medium text-gray-900">{title}</p>
      {message && <p className="mt-1 max-w-md text-sm text-gray-600">{message}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
