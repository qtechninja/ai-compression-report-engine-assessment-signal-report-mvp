import { useMemo, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Plus, Search, ClipboardList, Trash2 } from 'lucide-react';
import Card, { CardBody } from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import { Input, Select } from '../components/ui/Input';
import { EmptyState, ErrorState, SkeletonGrid } from '../components/ui/States';
import { useApi } from '../lib/useApi';
import { useToast } from '../components/ui/Toast';
import { api } from '../lib/api';

const TIERS = ['Lite', 'Basic', 'Comprehensive'];

export default function AssessmentsPage() {
  const { data, loading, error, reload } = useApi('/assessments', []);
  const toast = useToast();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', tier: 'Lite' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const filtered = useMemo(() => {
    if (!data) return [];
    return data.filter((a) => {
      const matchQ = a.title.toLowerCase().includes(query.toLowerCase());
      const matchS = statusFilter === 'all' || a.status === statusFilter;
      return matchQ && matchS;
    });
  }, [data, query, statusFilter]);

  const validate = () => {
    const e = {};
    if (!form.title.trim()) e.title = 'Title is required';
    if (!TIERS.includes(form.tier)) e.tier = 'Select a valid tier';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const res = await api.post('/assessments', form);
      toast.success('Assessment created');
      setOpen(false);
      setForm({ title: '', tier: 'Lite' });
      navigate(`/assessments/${res.data.id}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    setDeleting(id);
    try {
      await api.delete(`/assessments/${id}`);
      toast.success('Assessment deleted');
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Assessments</h1>
          <p className="mt-1 text-sm text-gray-600">Run a governed assessment and generate a signal report.</p>
        </div>
        <Button onClick={() => setOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          New Assessment
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            className="input-field pl-9"
            placeholder="Search assessments…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <select className="input-field sm:w-48" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">All statuses</option>
          <option value="draft">Draft</option>
          <option value="in_progress">In Progress</option>
          <option value="scored">Scored</option>
        </select>
      </div>

      {loading ? (
        <SkeletonGrid count={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !filtered.length ? (
        <EmptyState
          icon={ClipboardList}
          title={data?.length ? 'No matching assessments' : 'No assessments yet'}
          message={data?.length ? 'Try a different search or filter.' : 'Create your first assessment to get started.'}
          action={<Button onClick={() => setOpen(true)}><Plus className="w-4 h-4 mr-2" />New Assessment</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((a) => (
            <Card key={a.id} className="h-full flex flex-col">
              <CardBody className="flex flex-col flex-1 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <Link to={`/assessments/${a.id}`} className="font-semibold text-gray-900 leading-snug hover:text-primary-700 transition-colors">
                    {a.title}
                  </Link>
                  <Badge status={a.status} />
                </div>
                <Badge tone="primary" className="self-start">{a.tier}</Badge>
                <div className="flex items-center gap-6 pt-2 border-t border-gray-100 mt-auto">
                  <div>
                    <p className="text-xs text-gray-500">CRI</p>
                    <p className="text-lg font-bold text-gray-900">{a.cri ?? '—'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">CVI</p>
                    <p className="text-lg font-bold text-gray-900">{a.cvi ?? '—'}</p>
                  </div>
                  <div className="ml-auto flex items-center gap-2">
                    <Link to={`/assessments/${a.id}`}>
                      <Button variant="secondary" className="!px-3 !py-1.5">Open</Button>
                    </Link>
                    <button
                      onClick={() => remove(a.id)}
                      disabled={deleting === a.id}
                      className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors disabled:opacity-50"
                      aria-label="Delete assessment"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="New Assessment"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={submit} loading={saving}>Create</Button>
          </>
        }
      >
        <form onSubmit={submit} className="space-y-4">
          <Input
            label="Assessment title"
            id="title"
            placeholder="e.g. Acme Corp — Q2 Readiness"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            error={errors.title}
          />
          <Select
            label="Report tier"
            id="tier"
            value={form.tier}
            onChange={(e) => setForm({ ...form, tier: e.target.value })}
            error={errors.tier}
          >
            {TIERS.map((t) => <option key={t} value={t}>{t}</option>)}
          </Select>
          <p className="text-xs text-gray-500">
            A standard 8-layer question set is generated automatically. Higher tiers unlock more report sections.
          </p>
        </form>
      </Modal>
    </div>
  );
}
