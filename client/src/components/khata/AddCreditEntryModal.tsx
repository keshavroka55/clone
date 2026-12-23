import { tr } from "../../prefs";
import { useEffect, useMemo, useState } from 'react';
import Modal from '../ui/Modal';
import {
  fetchAttachableBills,
  type AttachableBill,
} from '../../services/khataService';
import { formatNepaliNumber } from '../../utils/numberFormat';

const MAX_CREDIT_AMOUNT = 99999999.99;
const MAX_CREDIT_AMOUNT_MESSAGE =
  'Amount maximum range is 9.9 Cr. If you really need higher than this, then contact developer.';

const isAmountOverflowError = (message: string) => {
  const normalized = message.toLowerCase();
  return (
    normalized.includes('numeric field overflow') ||
    normalized.includes('value out of range for the type') ||
    normalized.includes('amount exceeds maximum allowed limit')
  );
};

type EntryMode = 'MANUAL' | 'BILL';

interface AddCreditEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  customerId: number;
  customerName?: string;
  onSubmit: (payload: {
    customerId: number;
    billId?: number;
    amount?: number;
    note?: string;
    entryDate?: string;
  }) => Promise<void>;
}

export default function AddCreditEntryModal({
  isOpen,
  onClose,
  customerId,
  customerName,
  onSubmit,
}: AddCreditEntryModalProps) {
  const [mode, setMode] = useState<EntryMode>('MANUAL');
  const [entryDate, setEntryDate] = useState(new Date().toISOString().slice(0, 10));
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [search, setSearch] = useState(customerName ?? '');
  const [bills, setBills] = useState<AttachableBill[]>([]);
  const [selectedBillId, setSelectedBillId] = useState<number | null>(null);
  const [loadingBills, setLoadingBills] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const selectedBill = useMemo(
    () => bills.find((b) => b.id === selectedBillId) ?? null,
    [bills, selectedBillId]
  );

  useEffect(() => {
    if (!isOpen || mode !== 'BILL') return;

    const timer = setTimeout(async () => {
      setLoadingBills(true);
      try {
        const data = await fetchAttachableBills(search.trim(), 20);
        setBills(data);
      } catch (err) {
        setError((err as Error).message || 'Failed to load bills');
      } finally {
        setLoadingBills(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [isOpen, mode, search]);

  useEffect(() => {
    if (!isOpen) {
      setMode('MANUAL');
      setEntryDate(new Date().toISOString().slice(0, 10));
      setAmount('');
      setNote('');
      setSearch(customerName ?? '');
      setBills([]);
      setSelectedBillId(null);
      setError('');
    }
  }, [isOpen, customerName]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!entryDate) {
      setError('Date is required');
      return;
    }

    if (mode === 'BILL') {
      if (!selectedBillId) {
        setError('Please select a bill to attach');
        return;
      }
    } else {
      const parsed = parseFloat(amount);
      if (!parsed || parsed <= 0) {
        setError('Enter a valid credit amount');
        return;
      }
      if (parsed > MAX_CREDIT_AMOUNT) {
        setError(MAX_CREDIT_AMOUNT_MESSAGE);
        window.alert(MAX_CREDIT_AMOUNT_MESSAGE);
        return;
      }
      if (!note.trim()) {
        setError('Please add product list / manual note');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        customerId,
        billId: mode === 'BILL' ? selectedBillId ?? undefined : undefined,
        amount: mode === 'MANUAL' ? parseFloat(amount) : undefined,
        note: note.trim() || undefined,
        entryDate,
      });
      onClose();
    } catch (err) {
      const message = (err as Error).message || 'Failed to add credit entry';
      if (isAmountOverflowError(message)) {
        setError(MAX_CREDIT_AMOUNT_MESSAGE);
        window.alert(MAX_CREDIT_AMOUNT_MESSAGE);
        return;
      }
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Add Credit Entry${customerName ? ` – ${customerName}` : ''}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-3 py-2 rounded-xl">{error}</p>
        )}

        <div>
          <label className="block text-sm font-medium text-text-primary mb-1">Date *</label>
          <input
            type="date"
            value={entryDate}
            onChange={(e) => setEntryDate(e.target.value)}
            className="input text-sm"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-text-primary mb-1">Entry Type</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMode('MANUAL')}
              className={`rounded-xl px-3 py-2 text-sm border transition ${
                mode === 'MANUAL'
                  ? 'bg-accent text-white border-accent'
                  : 'bg-secondary-light text-text-secondary border-border hover:text-text-primary'
              }`}
            >
              Manual
            </button>
            <button
              type="button"
              onClick={() => setMode('BILL')}
              className={`rounded-xl px-3 py-2 text-sm border transition ${
                mode === 'BILL'
                  ? 'bg-accent text-white border-accent'
                  : 'bg-secondary-light text-text-secondary border-border hover:text-text-primary'
              }`}
            >
              Attach Bill
            </button>
          </div>
        </div>

        {mode === 'MANUAL' ? (
          <>
            <div>
              <label className="block text-sm font-medium text-text-primary mb-1">Products List / Note *</label>
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Rice 5kg, Oil 2L, Sugar 1kg"
                className="input text-sm min-h-20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-text-primary mb-1">Amount (Rs.) *</label>
              <input
                type="number"
                min="1"
                step="0.01"
                max={MAX_CREDIT_AMOUNT}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                className="input text-sm"
              />
            </div>
          </>
        ) : (
          <>
            <div>
              <label className="block text-sm font-medium text-text-primary mb-1">Search Bill</label>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by customer or bill number"
                className="input text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-text-primary mb-1">Select Bill *</label>
              <select
                value={selectedBillId ?? ''}
                onChange={(e) => setSelectedBillId(e.target.value ? Number(e.target.value) : null)}
                className="input text-sm"
              >
                <option value="">{loadingBills ? 'Loading bills...' : 'Choose a bill'}</option>
                {bills.map((bill) => (
                  <option key={bill.id} value={bill.id}>
                    {bill.billNumber} • {bill.customerName} • Rs. {formatNepaliNumber(Number(bill.totalAmount))}
                  </option>
                ))}
              </select>
            </div>

            {selectedBill && (
              <div className="bg-accent/10 border border-accent/20 rounded-xl p-3 text-sm text-text-primary">
                <p className="font-semibold">Amount: Rs. {formatNepaliNumber(Number(selectedBill.totalAmount))}</p>
                <p className="mt-1">Bill: {selectedBill.billNumber}</p>
              </div>
            )}
          </>
        )}

        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex-1 btn-primary disabled:opacity-60"
          >
            {isSubmitting ? 'Saving...' : 'Save Credit Entry'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 border border-border hover:bg-secondary-light text-text-secondary hover:text-text-primary font-medium py-2 rounded-xl text-sm transition-colors"
          >
            {tr("Cancel")}
          </button>
        </div>
      </form>
    </Modal>
  );
}
