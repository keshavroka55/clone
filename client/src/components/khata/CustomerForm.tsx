import { tr } from "../../prefs";
// src/components/khata/CustomerForm.tsx

import { useEffect, useState } from 'react';
import type { CreateCustomerPayload } from '../../types/khata.types';

interface CustomerFormProps {
  onSubmit: (payload: CreateCustomerPayload) => Promise<void>;
  onCancel: () => void;
  initialValues?: Partial<CreateCustomerPayload>;
  submitLabel?: string;
}

export default function CustomerForm({
  onSubmit,
  onCancel,
  initialValues,
  submitLabel = 'Register Customer',
}: CustomerFormProps) {
  const [form, setForm] = useState<CreateCustomerPayload>({
    name: initialValues?.name ?? '',
    phone: initialValues?.phone ?? '',
    address: initialValues?.address ?? '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setForm({
      name: initialValues?.name ?? '',
      phone: initialValues?.phone ?? '',
      address: initialValues?.address ?? '',
    });
    setError('');
  }, [initialValues]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!form.name.trim() || !form.phone.trim()) {
      setError('Name and phone are required');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(form);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <p className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-3 py-2 rounded-xl">{error}</p>
      )}

      <div>
        <label className="block text-sm font-medium text-text-primary mb-1">
          Full Name *
        </label>
        <input
          name="name"
          value={form.name}
          onChange={handleChange}
          placeholder="e.g. Ram Bahadur"
          className="input text-sm"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-text-primary mb-1">
          Phone *
        </label>
        <input
          name="phone"
          value={form.phone}
          onChange={handleChange}
          placeholder="98XXXXXXXX"
          className="input text-sm"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-text-primary mb-1">
          {tr("Address")}
        </label>
        <input
          name="address"
          value={form.address}
          onChange={handleChange}
          placeholder="e.g. Lalitpur-3"
          className="input text-sm"
        />
      </div>

      <div className="flex gap-3 pt-2">
        <button
          type="submit"
          disabled={isSubmitting}
          className="flex-1 btn-primary disabled:opacity-60"
        >
          {isSubmitting ? 'Saving...' : submitLabel}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 border border-border hover:bg-secondary-light text-text-secondary hover:text-text-primary font-medium py-2 rounded-xl text-sm transition-colors"
        >
          {tr("Cancel")}
        </button>
      </div>
    </form>
  );
}