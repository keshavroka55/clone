
import api from '../api/axiosInstance';
import type {
  AddPaymentPayload,
  AddCreditPayload,
  KhataDetail,
  KhataSummary,
} from '../types/khata.types';

export interface AttachableBill {
  id: number;
  billNumber: string;
  customerName: string;
  totalAmount: string;
  saleDate: string;
  items?: Array<{ description: string }>;
}

export const fetchKhataByCustomer = async (
  customerId: number,
  page = 1,
  limit = 20
): Promise<KhataDetail> => {
  const res = await api.get<KhataDetail>(
    `/khata/customer/${customerId}?page=${page}&limit=${limit}`
  );
  return res.data;
};

export const fetchKhataSummary = async (
  customerId: number
): Promise<KhataSummary> => {
  const res = await api.get<KhataSummary>(
    `/khata/customer/${customerId}/summary`
  );
  return res.data;
};

export const addCreditEntry = async (
  payload: AddCreditPayload
): Promise<{ entry: object; khata: KhataSummary }> => {
  const res = await api.post<{ entry: object; khata: KhataSummary }>(
    '/khata/credit',
    payload
  );
  return res.data;
};

export const addPayment = async (
  payload: AddPaymentPayload
): Promise<{ entry: object; khata: KhataSummary }> => {
  const res = await api.post<{ entry: object; khata: KhataSummary }>(
    '/khata/payment',
    payload
  );
  return res.data;
};

export const fetchOutstandingBalances = async () => {
  const res = await api.get('/khata/outstanding');
  return res.data;
};

export const fetchAttachableBills = async (
  search = '',
  limit = 20
): Promise<AttachableBill[]> => {
  const res = await api.get<{ bills: AttachableBill[] }>(
    `/bills?search=${encodeURIComponent(search)}&page=1&limit=${limit}`
  );
  return Array.isArray(res.data?.bills) ? res.data.bills : [];
};