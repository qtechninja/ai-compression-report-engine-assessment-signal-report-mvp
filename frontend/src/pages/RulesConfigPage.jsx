import { useState } from 'react';
import { Plus, SlidersHorizontal, Pencil, Trash2 } from 'lucide-react';
import Card, { CardBody } from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import { Input, Select, Textarea } from '../components/ui/Input';
import { LoadingSpinner, ErrorState, EmptyState } from '../components/ui/States';
import { useApi } from '../lib/useApi';
import { useToast } from '../components/ui/Toast';
import { api } from '../lib/api';

const EMPTY = { layer: '', marker: '', weighting: 1, interpretation: '' };

export default function RulesConfigPage() {
  const { data, loading, error, reload } = useApi('/rules', []);
  const toast = useToast();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const layers = data?.layers || [];
  const rules = data?.data || [];

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY, layer: layers[0]?.key || '' });
    setErrors({});
    setOpen(true);
  };

  const openEdit = (rule) => {
    setEditing(rule);
    setForm({ layer: rule.layer, marker: rule.marker, weighting: rule.weighting, interpretation: rule.interpretation });
    setErrors({});
    setOpen(true);
  };

  const validate = () => {
    const e = {};
    if (!form.layer) e.layer = 'Select a layer';
    if (!form.marker.trim()) e.marker = 'Marker is required';
    const w = Number(form.weighting);
    if (!Number.isFinite(w) || w < 0 || w > 5) e.weighting = 'Weighting must be between 0 and 5';
    if (!form.interpretation.trim()) e.interpretation = 'Interpretation is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = { ...form, weighting: Number(form.weighting) };
      if (editing) {
        await api.put(`/rules/${editing.id}`, payload);
        toast.success('Rule updated');
      } else {
        await api.post('/rules', payload);
        toast.success('Rule added');
      }
      setOpen(false);
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    setDeleting(id);
    try {
      await api.delete(`/rules/${id}`);
      toast.success('Rule deleted');
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(null);
    }
  };

  const layerName = (key) => layers.find((l) => l.key === key)?.name || key;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Rules Configuration</h1>
          <p className="mt-1 text-sm text-gray-600">
            Governed weighting tables that drive the scoring engine. Higher weighting amplifies a layer's signal.
          </p>
        </div>
        <Button onClick={openCreate}><Plus className="w-4 h-4 mr-2" />Add Rule</Button>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading rules…" />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !rules.length ? (
        <EmptyState
          icon={SlidersHorizontal}
          title="No rules configured"
          message="Add a weighting rule to govern how the scoring engine interprets each layer."
          action={<Button onClick={openCreate}><Plus className="w-4 h-4 mr-2" />Add Rule</Button>}
        />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                  <th className="px-6 py-3 font-medium">Layer</th>
                  <th className="px-6 py-3 font-medium">Marker</th>
                  <th className="px-6 py-3 font-medium">Weighting</th>
                  <th className="px-6 py-3 font-medium">Interpretation</th>
                  <th className="px-6 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rules.map((r, i) => (
                  <tr key={r.id} className={`border-b border-gray-100 last:border-0 ${i % 2 ? 'bg-gray-50/50' : ''}`}>
                    <td className="px-6 py-3"><Badge tone="primary">{layerName(r.layer)}</Badge></td>
                    <td className="px-6 py-3 font-medium text-gray-800">{r.marker}</td>
                    <td className="px-6 py-3 font-semibold text-gray-900">{r.weighting}×</td>
                    <td className="px-6 py-3 text-gray-600 max-w-md">{r.interpretation}</td>
                    <td className="px-6 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openEdit(r)}
                          className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-colors"
                          aria-label="Edit rule"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => remove(r.id)}
                          disabled={deleting === r.id}
                          className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors disabled:opacity-50"
                          aria-label="Delete rule"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Edit Rule' : 'Add Rule'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={submit} loading={saving}>{editing ? 'Save' : 'Add'}</Button>
          </>
        }
      >
        <form onSubmit={submit} className="space-y-4">
          <Select
            label="Layer"
            value={form.layer}
            onChange={(e) => setForm({ ...form, layer: e.target.value })}
            error={errors.layer}
          >
            <option value="" disabled>Select a layer…</option>
            {layers.map((l) => <option key={l.key} value={l.key}>{l.name}</option>)}
          </Select>
          <Input
            label="Marker"
            placeholder="e.g. Vision Clarity"
            value={form.marker}
            onChange={(e) => setForm({ ...form, marker: e.target.value })}
            error={errors.marker}
          />
          <Input
            label="Weighting (0–5)"
            type="number"
            step="0.05"
            min="0"
            max="5"
            value={form.weighting}
            onChange={(e) => setForm({ ...form, weighting: e.target.value })}
            error={errors.weighting}
          />
          <Textarea
            label="Interpretation"
            placeholder="What this marker signals about compression readiness…"
            value={form.interpretation}
            onChange={(e) => setForm({ ...form, interpretation: e.target.value })}
            error={errors.interpretation}
          />
        </form>
      </Modal>
    </div>
  );
}
