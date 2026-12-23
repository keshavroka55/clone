import { tr } from "../../prefs";
// src/components/khata/KhataLedger.tsx
// The full transaction history table for one customer

import { Link } from 'react-router-dom';
import Spinner from '../ui/Spinner';
import EmptyState from '../ui/EmptyState';
import type { KhataDetail } from '../../types/khata.types';
import { formatNepaliNumber } from '../../utils/numberFormat';

interface KhataLedgerProps {
  detail: KhataDetail;
  isLoading: boolean;
  onPageChange: (page: number) => void;
}

export default function KhataLedger({
  detail,
  isLoading,
  onPageChange,
}: KhataLedgerProps) {
  const { khata, entries, pagination } = detail;

  return (
    <div className="space-y-4">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div className="bg-secondary border border-border rounded-xl p-4 text-center">
          <p className="text-xs text-red-500 font-medium">{tr("Total Credit")}</p>
          <p className="text-xl font-bold text-red-500 mt-1">
            Rs. {formatNepaliNumber(parseFloat(khata.totalCredit))}
          </p>
        </div>
        <div className="bg-secondary border border-border rounded-xl p-4 text-center">
          <p className="text-xs text-green-500 font-medium">{tr("Total Paid")}</p>
          <p className="text-xl font-bold text-green-500 mt-1">
            Rs. {formatNepaliNumber(parseFloat(khata.totalPaid))}
          </p>
        </div>
        <div className="bg-secondary border border-border rounded-xl p-4 text-center">
          <p className="text-xs text-amber-500 font-medium">{tr("Balance Due")}</p>
          <p className="text-xl font-bold text-amber-500 mt-1">
            Rs. {formatNepaliNumber(parseFloat(khata.balance))}
          </p>
        </div>
      </div>

      {/* Entries Table */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : entries.length === 0 ? (
        <EmptyState
          message="No transactions yet"
          subtext="Credit entries and payments will appear here"
        />
      ) : (
        <div className="bg-secondary border border-border rounded-xl overflow-hidden">
          <table className="responsive-table w-full text-sm">
            <thead className="bg-secondary text-text-secondary text-xs uppercase">
              <tr>
                <th className="px-4 py-3 text-left">{tr("Date")}</th>
                <th className="px-4 py-3 text-left">Products / Bill</th>
                <th className="px-4 py-3 text-right">{tr("Amount")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {entries.map((entry) => (
                <tr key={entry.id} className="hover:bg-secondary transition-colors">
                  <td className="px-4 py-3 text-text-secondary whitespace-nowrap">
                    {new Date(entry.entryDate).toLocaleDateString('en-NP', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </td>
                  <td className="px-4 py-3 text-text-secondary">
                    {entry.bill ? (
                      <div className="space-y-1">
                        <Link
                          to={`/admin/bills/${entry.bill.id}`}
                          className="text-accent hover:text-accent hover:underline font-medium"
                        >
                          {entry.bill.billNumber || `Bill #${entry.bill.id}`}
                        </Link>
                        {Array.isArray(entry.bill.items) && entry.bill.items.length > 0 && (
                          <p className="text-xs text-text-secondary">
                            {entry.bill.items.map((item) => item.description).join(', ')}
                          </p>
                        )}
                      </div>
                    ) : (
                      <span>{entry.note || (entry.type === 'DEBIT' ? 'Manual payment' : 'Manual entry')}</span>
                    )}
                  </td>
                  <td
                    className={`px-4 py-3 text-right font-semibold ${
                      entry.type === 'CREDIT' ? 'text-red-500' : 'text-green-500'
                    }`}
                  >
                    {entry.type === 'CREDIT' ? '+' : '-'} Rs.{' '}
                    {formatNepaliNumber(parseFloat(entry.amount))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-border bg-secondary">
              <p className="text-xs text-text-secondary">
                Page {pagination.page} of {pagination.totalPages} &nbsp;·&nbsp;{' '}
                {pagination.total} entries
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => onPageChange(pagination.page - 1)}
                  disabled={pagination.page <= 1}
                  className="px-3 py-1 text-xs border border-border rounded-lg disabled:opacity-40 hover:bg-secondary"
                >
                  ← Prev
                </button>
                <button
                  onClick={() => onPageChange(pagination.page + 1)}
                  disabled={pagination.page >= pagination.totalPages}
                  className="px-3 py-1 text-xs border border-border rounded-lg disabled:opacity-40 hover:bg-secondary"
                >
                  Next →
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}