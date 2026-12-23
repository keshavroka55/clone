import { tr } from "../prefs";
// src/pages/KhataDetailPage.tsx

import { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useKhataStore } from '../store/khataStore';
import KhataLedger from '../components/khata/KhataLedger';
import AddPaymentModal from '../components/khata/AddPaymentModal';
import AddCreditEntryModal from '../components/khata/AddCreditEntryModal';
import Spinner from '../components/ui/Spinner';
import type { Customer } from '../types/khata.types';
import { formatNepaliNumber } from '../utils/numberFormat';

export default function KhataDetailPage() {
  const { customerId } = useParams<{ customerId: string }>();
  const navigate = useNavigate();
  const location = useLocation();

  // Customer passed via navigation state — no extra API call needed
  const customer = location.state?.customer as Customer | undefined;

  const {
    khataDetail,
    isLoading,
    isPaymentLoading,
    isCreditLoading,
    error,
    loadKhata,
    recordPayment,
    recordCredit,
    clearKhata,
  } =
    useKhataStore();

  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showCreditModal, setShowCreditModal] = useState(false);

  const id = parseInt(customerId ?? '');

  useEffect(() => {
    if (id) loadKhata(id);
    return () => clearKhata(); // cleanup on unmount
  }, [id]);

  const handlePageChange = (page: number) => {
    loadKhata(id, page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePayment = async (amount: number, note?: string) => {
    await recordPayment(id, amount, note);
  };

  const handleCredit = async (payload: {
    customerId: number;
    billId?: number;
    amount?: number;
    note?: string;
    entryDate?: string;
  }) => {
    await recordCredit(payload);
  };

  if (isLoading && !khataDetail) {
    return (
      <div className="app-bg min-h-screen">
        <div className="flex items-center justify-center min-h-screen">
          <div className="card flex flex-col items-center justify-center gap-4 p-12 max-w-md mx-auto">
            <Spinner size="lg" />
            <p className="text-text-secondary text-sm animate-pulse">
              Loading khata details...
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="app-bg min-h-screen">
        <div className="flex items-center justify-center min-h-screen p-6">
          <div className="max-w-md w-full bg-red-500/10 border border-red-500/20 rounded-2xl p-6 shadow-card">
            <div className="flex items-start gap-4">
              <div className="shrink-0">
                <svg className="h-6 w-6 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="flex-1">
                <h3 className="text-text-primary font-semibold mb-1">Error Loading Khata</h3>
                <p className="text-red-400 text-sm">{error}</p>
                <button
                  onClick={() => navigate(-1)}
                  className="mt-4 text-sm text-accent hover:text-accent-hover transition-colors"
                >
                  ← Go Back
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-bg min-h-screen">
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="space-y-8">
          {/* Header Section */}
          <div className="card p-6">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              {/* Customer Info */}
              <div className="flex items-start gap-4">
                <button
                  onClick={() => navigate(-1)}
                  className="group relative p-2 -ml-2 rounded-xl text-text-secondary hover:text-text-primary hover:bg-secondary-light transition-all duration-200"
                  aria-label={tr("Go back")}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                  </svg>
                </button>
                <div className="space-y-2">
                  <div className="flex items-center gap-3 flex-wrap">
                    <h1 className="text-2xl font-bold text-text-primary tracking-tight">
                      {customer?.name ?? `Customer #${id}`}
                    </h1>
                    {customer?.phone && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-secondary-light text-text-secondary text-sm">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                        </svg>
                        {customer.phone}
                      </span>
                    )}
                  </div>
                  {khataDetail && (
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1.5 text-sm">
                        <span className="text-text-secondary">Balance:</span>
                        <span className={`font-semibold ${
                          parseFloat(khataDetail.khata.balance) > 0 
                            ? 'text-green-400' 
                            : parseFloat(khataDetail.khata.balance) < 0 
                            ? 'text-red-400' 
                            : 'text-text-primary'
                        }`}>
                          ₹{formatNepaliNumber(parseFloat(khataDetail.khata.balance))}
                        </span>
                      </div>
                      <div className="w-1 h-1 rounded-full bg-border"></div>
                      <div className="flex items-center gap-1.5 text-sm text-text-secondary">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <span>Last updated: {new Date().toLocaleDateString()}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={() => setShowCreditModal(true)}
                  disabled={isCreditLoading}
                  className="btn-primary inline-flex items-center gap-2 shadow-lg shadow-accent/20 hover:shadow-accent/30 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  {isCreditLoading ? 'Processing...' : 'Add Credit'}
                </button>

                {khataDetail && parseFloat(khataDetail.khata.balance) > 0 && (
                  <button
                    onClick={() => setShowPaymentModal(true)}
                    disabled={isPaymentLoading}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium bg-green-600 text-white hover:bg-green-700 focus:ring-2 focus:ring-green-500/20 transition-all disabled:opacity-60 disabled:cursor-not-allowed shadow-lg shadow-green-600/20"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                    {isPaymentLoading ? 'Processing...' : 'Record Payment'}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Ledger Section */}
          {khataDetail && (
            <div className="card overflow-hidden">
              <div className="p-6 border-b border-border">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-semibold text-text-primary">{tr("Transaction Ledger")}</h2>
                    <p className="text-sm text-text-secondary mt-1">
                      Complete history of all credit and payment transactions
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-text-secondary">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                    <span>Page {khataDetail.pagination.page} of {khataDetail.pagination.totalPages}</span>
                  </div>
                </div>
              </div>
              <KhataLedger
                detail={khataDetail}
                isLoading={isLoading}
                onPageChange={handlePageChange}
              />
            </div>
          )}
        </div>
      </div>

      {/* Payment Modal */}
      {khataDetail && customer && (
        <AddPaymentModal
          isOpen={showPaymentModal}
          onClose={() => setShowPaymentModal(false)}
          onSubmit={handlePayment}
          khata={khataDetail.khata}
          customerName={customer.name}
        />
      )}

      {/* Credit Entry Modal */}
      <AddCreditEntryModal
        isOpen={showCreditModal}
        onClose={() => setShowCreditModal(false)}
        customerId={id}
        customerName={customer?.name}
        onSubmit={handleCredit}
      />
    </div>
  );
}