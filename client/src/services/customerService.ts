import api from "../api/axiosInstance";
import type {
    ApiResponse,
    CreateCustomerPayload, 
    Customer,
} from '../types/khata.types';

export const featchAllCustomers = async (): Promise<Customer[]> => {
    const res = await api.get<ApiResponse<Customer[]>>('/customers');
  return (res.data as unknown as Customer[]) ?? [];
}

export const searchCustomers = async (query: string): Promise<Customer[]> => {
  const res = await api.get<ApiResponse<Customer[]>>(
    `/customers/search?q=${encodeURIComponent(query)}`
  );
  return (res.data as unknown as Customer[]) ?? [];
};

export const fetchCustomerById = async (id: number): Promise<Customer> => {
  const res = await api.get<ApiResponse<Customer>>(`/customers/${id}`);
  return res.data as unknown as Customer;
};

export const createCustomer = async (
  payload: CreateCustomerPayload
): Promise<{ customer: Customer }> => {
  const res = await api.post<ApiResponse<{ customer: Customer }>>(
    '/customers',
    payload
  );
  return res.data as unknown as { customer: Customer };
};

export const updateCustomer = async (
  id: number,
  payload: CreateCustomerPayload
): Promise<Customer> => {
  const res = await api.put<ApiResponse<Customer>>(`/customers/${id}`, payload);
  return res.data as unknown as Customer;
};

export const deactivateCustomer = async (id: number): Promise<void> => {
  await api.delete(`/customers/${id}`);
};