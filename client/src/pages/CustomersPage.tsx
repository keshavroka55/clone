import { tr } from "../prefs";
// src/pages/CustomersPage.tsx

import { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCustomerStore } from '../store/customerStore';
import CustomerCard from '../components/khata/CustomerCard';
import CustomerForm from '../components/khata/CustomerForm';
import Modal from '../components/ui/Modal';
import Spinner from '../components/ui/Spinner';
import EmptyState from '../components/ui/EmptyState';
import type { Customer } from '../types/khata.types';

const STARRED_CUSTOMERS_KEY = 'starred-customers';

export default function CustomersPage() {
  const navigate = useNavigate();
  const {
    customers,
    isLoading,
    error,
    loadCustomers,
    searchCustomers,
    registerCustomer,
    updateCustomer,
    deactivateCustomer,
  } =
    useCustomerStore();
  const customerList = Array.isArray(customers) ? customers : [];

  const [searchQuery, setSearchQuery] = useState('');
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    customer: Customer;
  } | null>(null);
  const [starredCustomerIds, setStarredCustomerIds] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem(STARRED_CUSTOMERS_KEY);
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(STARRED_CUSTOMERS_KEY, JSON.stringify(starredCustomerIds));
  }, [starredCustomerIds]);

  const sortedCustomers = useMemo(() => {
    const starredSet = new Set(starredCustomerIds);
    return [...customerList].sort((a, b) => {
      const aStarred = starredSet.has(a.id);
      const bStarred = starredSet.has(b.id);
      if (aStarred !== bStarred) return aStarred ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
  }, [customerList, starredCustomerIds]);

  // Load all customers on mount
  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  // Debounced search — waits 400ms after user stops typing
  useEffect(() => {
    if (!searchQuery.trim()) {
      loadCustomers();
      return;
    }
    const timer = setTimeout(() => {
      searchCustomers(searchQuery);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchQuery, searchCustomers, loadCustomers]);

  const handleCustomerClick = useCallback(
    (customer: Customer) => {
      navigate(`/admin/customers/${customer.id}/khata`, { state: { customer } });
    },
    [navigate]
  );

  const handleRegister = async (payload: Parameters<typeof registerCustomer>[0]) => {
    await registerCustomer(payload);
    setShowRegisterModal(false);
  };

  const handleToggleStar = useCallback((customerId: number) => {
    setStarredCustomerIds((prev) =>
      prev.includes(customerId)
        ? prev.filter((id) => id !== customerId)
        : [customerId, ...prev]
    );
  }, []);

  const hasZeroBalanceDue = useCallback((customer: Customer) => {
    const balance = parseFloat(customer.khata?.balance ?? '0');
    return Math.abs(balance) < 0.0001;
  }, []);

  const handleCustomerContextMenu = useCallback(
    (e: React.MouseEvent<HTMLDivElement>, customer: Customer) => {
      e.preventDefault();
      setContextMenu({ x: e.clientX, y: e.clientY, customer });
    },
    []
  );

  const handleEditCustomer = useCallback(() => {
    if (!contextMenu) return;
    setEditingCustomer(contextMenu.customer);
    setShowEditModal(true);
    setContextMenu(null);
  }, [contextMenu]);

  const handleDeleteCustomer = useCallback(async () => {
    if (!contextMenu) return;

    const target = contextMenu.customer;
    if (!hasZeroBalanceDue(target)) return;

    const confirmed = window.confirm(
      `Delete customer "${target.name}"? This is allowed only when balance due is 0.`
    );
    if (!confirmed) return;

    await deactivateCustomer(target.id);
    setContextMenu(null);
  }, [contextMenu, deactivateCustomer, hasZeroBalanceDue]);

  const handleUpdateCustomer = useCallback(
    async (payload: Parameters<typeof registerCustomer>[0]) => {
      if (!editingCustomer) return;
      await updateCustomer(editingCustomer.id, payload);
      setShowEditModal(false);
      setEditingCustomer(null);
    },
    [editingCustomer, updateCustomer, registerCustomer]
  );

  useEffect(() => {
    const closeMenu = () => setContextMenu(null);
    window.addEventListener('click', closeMenu);
    window.addEventListener('scroll', closeMenu);
    return () => {
      window.removeEventListener('click', closeMenu);
      window.removeEventListener('scroll', closeMenu);
    };
  }, []);

  return (
    <div className="app-bg min-h-screen">
      {/* Main container with proper spacing */}
      <div className="max-w-3xl mx-auto p-4">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-2xl font-bold">{tr("Khata")} <span className="text-base font-normal text-text-secondary">({customerList.length})</span></h1>
            <button onClick={() => setShowRegisterModal(true)} className="btn-primary">{tr("+ New customer")}</button>
          </div>
          <input type="search" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search name or phone" aria-label="Search customers" className="input w-full" />
          {error && <p role="alert" className="text-sm text-red-500">{error}</p>}

          {/* Customer List Section - Improved spacing and transitions */}
          <div className="space-y-4">
            {isLoading ? (
              <div className="card flex flex-col items-center justify-center py-20 space-y-4">
                <Spinner />
                <p className="text-text-secondary text-sm">Loading customers...</p>
              </div>
            ) : customerList.length === 0 ? (
              <div className="card py-16">
                <EmptyState
                  message="No customers found"
                  subtext={
                    searchQuery
                      ? 'Try adjusting your search or clearing the filters'
                      : 'Register your first customer to get started'
                  }
                />
              </div>
            ) : (
              <>
                {/* Optional: Show search results count */}
                {searchQuery && (
                  <div className="flex items-center justify-between px-1">
                    <p className="text-sm text-text-secondary">
                      Found {sortedCustomers.length} result{sortedCustomers.length !== 1 ? 's' : ''}
                    </p>
                    <button
                      onClick={() => setSearchQuery('')}
                      className="text-sm text-accent hover:text-accent-hover transition-colors"
                    >
                      Clear search
                    </button>
                  </div>
                )}
                
                {/* Customer Cards Grid/List */}
                <div className="space-y-3">
                  {sortedCustomers.map((customer, index) => (
                    <div
                      key={customer.id}
                      className="flex items-center gap-1"
                      style={{ animationDelay: `${index * 50}ms` }}
                      onContextMenu={(e) => handleCustomerContextMenu(e, customer)}
                    >
                      <div className="min-w-0 flex-1"><CustomerCard
                        customer={customer}
                        onClick={handleCustomerClick}
                        isStarred={starredCustomerIds.includes(customer.id)}
                        onToggleStar={handleToggleStar}
                      /></div>
                      <button type="button" aria-label={`Edit or delete ${customer.name}`} className="h-11 w-9 text-xl text-text-secondary"
                        onClick={(e) => { e.stopPropagation(); setContextMenu({ x: Math.max(8, e.clientX - 180), y: e.clientY, customer }); }}>⋮</button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Right-click Context Menu */}
      {contextMenu && (
        <div
          className="fixed z-50 min-w-44 rounded-xl border border-border bg-secondary shadow-card p-1"
          style={{ top: contextMenu.y, left: contextMenu.x }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={handleEditCustomer}
            className="w-full text-left px-3 py-2 rounded-lg text-sm text-text-primary hover:bg-secondary-light transition"
          >
            {tr("Edit customer")}
          </button>
          <button
            type="button"
            onClick={handleDeleteCustomer}
            disabled={!hasZeroBalanceDue(contextMenu.customer)}
            className="w-full text-left px-3 py-2 rounded-lg text-sm text-red-400 hover:bg-red-500/10 transition disabled:opacity-40 disabled:cursor-not-allowed"
            title={
              hasZeroBalanceDue(contextMenu.customer)
                ? 'Delete customer'
                : 'Only customers with 0 balance due can be deleted'
            }
          >
            {tr("Delete customer")}
          </button>
        </div>
      )}

      {/* Register Customer Modal - Enhanced with better styling */}
      <Modal
        isOpen={showRegisterModal}
        onClose={() => setShowRegisterModal(false)}
        title={tr("Register New Customer")}
      >
        <div className="p-6">
          <CustomerForm
            onSubmit={handleRegister}
            onCancel={() => setShowRegisterModal(false)}
          />
        </div>
      </Modal>

      <Modal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setEditingCustomer(null);
        }}
        title={tr("Edit Customer")}
      >
        <div className="p-6">
          <CustomerForm
            onSubmit={handleUpdateCustomer}
            onCancel={() => {
              setShowEditModal(false);
              setEditingCustomer(null);
            }}
            initialValues={editingCustomer ?? undefined}
            submitLabel="Update Customer"
          />
        </div>
      </Modal>
    </div>
  );
}