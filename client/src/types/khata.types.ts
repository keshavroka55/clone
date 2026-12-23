export interface Customer {
    id: number;
    name: string;
    phone: string;
    address?:string;
    isActive: boolean;
    createAt: string;
    khata?: KhataSummary;
}

export interface KhataSummary {
    id: number;
    totalCredit:string;
    totalPaid: string;
    balance: string;
}

export interface KhataEntry {
    id: number;
    khataId: number;
    type: 'CREDIT' | 'DEBIT';
    amount: string;
    note?: string;
    entryDate: string;
    createdAt: string;
    bill?: {
        id: number;
                billNumber?: string;
        totalAmount: string;
        note?: string;
                saleDate?: string;
        createdAt:string;
                items?: Array<{
                    id: number;
                    description: string;
                    quantity: string;
                    unit: string;
                }>;
    } | null;
}

export interface KhataDetail { 
    khata: KhataSummary & { customerId: number};
    entries: KhataEntry[];
    pagination: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    };
}

export interface CreateCustomerPayload {
    name: string;
    phone: string;
    address?:string;
}
export interface AddPaymentPayload {
  customerId: number;
  amount: number;
  note?: string;
}

export interface AddCreditPayload {
    customerId: number;
    billId?: number;
    amount?: number;
    note?: string;
    entryDate?: string;
}

// Generic API wrapper shape your backend returns
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}