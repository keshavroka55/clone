export interface MonthlySale {
  month: string;
  month_number: number;
  total_qty: number;
  total_revenue: number;
}

export interface TopProduct {
  id: number;
  name: string;
  unit: string;
  category: string;
  total_sold: number;
  total_revenue: number;
}

export interface CategorySale {
  id: number;
  category: string;
  total_sold: number;
  total_revenue: number;
}

export interface DashboardStats {
  todayRevenue: number;
  todayOrders: number;
  monthlyRevenue: number;
  totalProducts: number;
  todayChange: number;
  monthlyChange: number;
}