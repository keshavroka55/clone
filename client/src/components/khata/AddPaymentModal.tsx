import { tr } from "../../prefs";
// src/components/khata/AddPaymentModal.tsx

import { useState } from 'react';
import Modal from '../ui/Modal';
import type { KhataSummary } from '../../types/khata.types';
import { formatNepaliNumber } from '../../utils/numberFormat';

interface AddPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (amount: number, note?: string) => Promise<void>;
  khata: KhataSummary;
  customerName: string;
}

export default function AddPaymentModal({
  isOpen,
  onClose,
  onSubmit,
  khata,
  customerName,
}: AddPaymentModalProps) {
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const balance = parseFloat(khata.balance);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const parsed = parseFloat(amount);
    if (!parsed || parsed <= 0) {
      setError('Enter a valid amount');
      return;
    }
    if (parsed > balance) {
      setError(`Cannot pay more than balance (Rs. ${formatNepaliNumber(balance)})`);
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(parsed, note || undefined);
      setAmount('');
      setNote('');
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Record Payment – ${customerName}`}>
      <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 mb-4">
        <p className="text-xs text-amber-600 font-medium">{tr("Current Balance")}</p>
        <p className="text-2xl font-bold text-amber-700">
          Rs. {formatNepaliNumber(balance)}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p className="bg-red-50 text-red-600 text-sm px-3 py-2 rounded-lg">{error}</p>
        )}

        <div>
          <label className="block text-sm font-medium text-text-primary mb-1">
            Payment Amount (Rs.) *
          </label>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0"
            min="1"
            max={balance}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-text-primary mb-1">
            {tr("Note (optional)")}
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Partial payment"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg text-sm transition-colors"
        >
          {isSubmitting ? 'Recording...' : 'Confirm Payment'}
        </button>
      </form>
    </Modal>
  );
}