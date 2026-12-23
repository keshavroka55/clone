import {create} from 'zustand';
import type { Customer, CreateCustomerPayload } from '../types/khata.types';
import * as CustomerService from '../services/customerService';


interface CustomerState {
    customers: Customer[];
    selectedCustomer: Customer | null;
    isLoading: boolean;
    error: string | null;

    // Actions

    loadCustomers: () => Promise<void>;
    searchCustomers: (query: string) => Promise<void>;
    selectCustomers: (customer: Customer) => void;
    clearSelectedCustomers: () => void;
    registerCustomer: (payload: CreateCustomerPayload) => Promise<void>;
    updateCustomer: (id: number, payload: CreateCustomerPayload) => Promise<void>;
    deactivateCustomer: (id: number) => Promise<void>;

}

export const useCustomerStore = create<CustomerState> ((set) => ({
    customers: [],
    selectedCustomer: null,
    isLoading: false,
    error: null,

    loadCustomers: async () => {
        set({isLoading: true, error: null});
        try{
            const customers = await CustomerService.featchAllCustomers();
            set({customers, isLoading: false});

        }catch (err){
            set({error: (err as Error).message, isLoading: false});

        }
    },

    searchCustomers: async (query: string) => {
        if (query.trim().length < 2) return // if the user input is small then 2 then stop the function. 
        set({isLoading: true, error: null});
        try{
            const customers = await CustomerService.searchCustomers(query);
            set ({customers, isLoading: false});
        }catch (err) {
            set({error: (err as Error).message, isLoading: false});

        }
    },


    selectCustomers: (customer: Customer) => set({selectedCustomer: customer}), // choose someone. (for details page like customer/1: id)
    clearSelectedCustomers: () => set({selectedCustomer: null}),  // forget selection like closing the tab of details page. 

    registerCustomer: async (payload) => {
        set({ isLoading: true,error: null});
        try {
            const {customer} = await CustomerService.createCustomer(payload);
            // prepend new customer at the top of the list. 
            set((state) => ({
                customers: [customer, ...state.customers],
                isLoading: false,
            }));

            /* This is the main logic code here. how to make the new customer at the top. 
            this is explain not the notepad ok intresting one.  
            */

        }catch (err) {
            set({error: (err as Error).message, isLoading: false});
            throw err;
        };
    },

    updateCustomer: async (id, payload) => {
        set({ isLoading: true, error: null });
        try {
            const updated = await CustomerService.updateCustomer(id, payload);
            set((state) => ({
                customers: state.customers.map((customer) =>
                    customer.id === id ? { ...customer, ...updated } : customer
                ),
                isLoading: false,
            }));
        } catch (err) {
            set({ error: (err as Error).message, isLoading: false });
            throw err;
        }
    },

    deactivateCustomer: async (id) => {
        set({ isLoading: true, error: null });
        try {
            await CustomerService.deactivateCustomer(id);
            set((state) => ({
                customers: state.customers.filter((customer) => customer.id !== id),
                isLoading: false,
            }));
        } catch (err) {
            set({ error: (err as Error).message, isLoading: false });
            throw err;
        }
    }
}));






