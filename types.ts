
export interface YNABBudgetSummary {
  id: string;
  name: string;
  last_modified_on: string;
  first_month: string;
  last_month: string;
}

export interface YNABAccount {
  id: string;
  name: string;
  type: string;
  on_budget: boolean;
  closed: boolean;
  balance: number;
  cleared_balance: number;
  uncleared_balance: number;
}

export interface YNABTransaction {
  id: string;
  date: string;
  amount: number;
  memo: string | null;
  cleared: string;
  approved: boolean;
  flag_color: string | null;
  flag_name: string | null; // Added for specific flag label filtering
  account_id: string;
  payee_id: string | null;
  category_id: string | null;
  transfer_account_id: string | null;
  import_id: string | null;
  deleted: boolean;
  account_name: string;
  payee_name: string;
  category_name: string;
}

// Internal types for the report
export interface CategorySpending {
  categoryId: string;
  categoryName: string;
  totalAmount: number;
  transactions: YNABTransaction[];
  color: string; // Hex color for UI
}

export interface CategoryBudget {
  categoryId: string;
  name: string;
  budgeted: number;
  activity: number;
  balance: number;
}

export interface BudgetMonthSummary {
  month: string;
  totalBudgeted: number;
  totalActivity: number;
  totalBalance: number;
  categories: CategoryBudget[];
}

export interface ComparisonDataPoint {
  index: number; // Day (1-31) or Month (0-11)
  label: string; // "1. Gün" or "Ocak"
  current: number;
  previous: number;
}

export interface ComparisonConfig {
  type: 'daily' | 'monthly';
  title: string;
  subtitle: string;
  currentLabel: string;
  previousLabel: string;
}

export interface ReportData {
  totalSpent: number;
  startDate: string;
  endDate: string;
  categories: CategorySpending[];
  comparisonData?: ComparisonDataPoint[];
  comparisonConfig?: ComparisonConfig; // Replaces simple comparisonType
  comparisonType?: 'daily' | 'monthly'; // Kept for backward compatibility but deprecated
  budgetMonth?: BudgetMonthSummary;
}