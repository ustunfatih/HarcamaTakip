
import { YNABBudgetSummary, YNABAccount, YNABTransaction, BudgetMonthSummary, CategoryBudget } from '../types';

const BASE_URL = 'https://api.ynab.com/v1';

export class YNABService {
  private token: string;

  constructor(token: string) {
    this.token = token;
  }

  private getHeaders() {
    return {
      'Authorization': `Bearer ${this.token}`,
      'Content-Type': 'application/json',
    };
  }

  private async handleResponse(response: Response) {
    if (!response.ok) {
      let errorMessage = `Hata kodu: ${response.status}`;
      try {
        const errorBody = await response.json();
        if (errorBody.error && errorBody.error.detail) {
          errorMessage = `YNAB Hatası: ${errorBody.error.detail}`;
        } else if (errorBody.error && errorBody.error.name) {
           errorMessage = `YNAB Hatası: ${errorBody.error.name}`;
        }
      } catch (e) {
        // If response is not JSON or parsing fails, fall back to status text
        errorMessage = `Bağlantı Hatası: ${response.status} ${response.statusText}`;
      }
      
      if (response.status === 401) {
        errorMessage = "Yetkisiz Giriş (401). Token hatalı veya süresi dolmuş.";
      }
      
      throw new Error(errorMessage);
    }
    return response.json();
  }

  async getBudgets(): Promise<YNABBudgetSummary[]> {
    const response = await fetch(`${BASE_URL}/budgets`, {
      headers: this.getHeaders(),
    });
    const data = await this.handleResponse(response);
    return data.data.budgets;
  }

  async getAccounts(budgetId: string): Promise<YNABAccount[]> {
    const response = await fetch(`${BASE_URL}/budgets/${budgetId}/accounts`, {
      headers: this.getHeaders(),
    });
    const data = await this.handleResponse(response);
    return data.data.accounts.filter((acc: YNABAccount) => !acc.closed && acc.on_budget);
  }

  async getTransactions(budgetId: string, accountId: string, startDate: string, endDate: string, flagFilter: string | null = null): Promise<YNABTransaction[]> {
    // Determine fetch URL based on account selection
    let url = `${BASE_URL}/budgets/${budgetId}/transactions`;
    
    // If a specific account is selected (not "all"), filter by it
    if (accountId !== 'all') {
      url = `${BASE_URL}/budgets/${budgetId}/accounts/${accountId}/transactions`;
    }

    const params = new URLSearchParams({
      since_date: startDate,
    });

    const response = await fetch(`${url}?${params.toString()}`, {
      headers: this.getHeaders(),
    });
    
    const data = await this.handleResponse(response);
    let transactions: YNABTransaction[] = data.data.transactions;

    // Client-side filtering
    return transactions.filter(t => {
      const tDate = new Date(t.date);
      const start = new Date(startDate);
      const end = new Date(endDate);
      
      // Removed 'isSpending = t.amount < 0' to allow inflows (refunds/income)
      // Strictly exclude transfers between accounts
      const isNotTransfer = !t.transfer_account_id; 
      
      // Flag Filter Logic
      let matchesFlag = true;
      
      if (flagFilter === 'fatih') {
        // Special logic for "Fatih": Match flag NAMES "Bonus", "MasterCard", "AMEX"
        // Note: YNAB API returns flag_name if set. We check case-insensitive.
        const fName = t.flag_name ? t.flag_name.toLowerCase() : '';
        matchesFlag = ['bonus', 'mastercard', 'amex'].includes(fName);
      } else if (flagFilter) {
        // Standard logic: Match by flag COLOR value (orange, purple, etc.)
        matchesFlag = t.flag_color === flagFilter;
      }

      return tDate >= start && tDate <= end && isNotTransfer && matchesFlag;
    });
  }

  async getBudgetMonth(budgetId: string, month: string): Promise<BudgetMonthSummary | null> {
    const response = await fetch(`${BASE_URL}/budgets/${budgetId}/months/${month}`, {
      headers: this.getHeaders(),
    });

    const data = await this.handleResponse(response);
    const monthData = data?.data?.month;

    if (!monthData) return null;

    const categories: CategoryBudget[] = (monthData.categories || [])
      .filter((cat: any) => !cat.hidden && !cat.deleted)
      .map((cat: any) => ({
        categoryId: cat.id,
        name: cat.name,
        budgeted: (cat.budgeted || 0) / 1000,
        activity: (cat.activity || 0) / 1000,
        balance: (cat.balance || 0) / 1000,
      }));

    const totalBudgeted = categories.reduce((sum, c) => sum + c.budgeted, 0);
    const totalActivity = categories.reduce((sum, c) => sum + c.activity, 0);
    const totalBalance = categories.reduce((sum, c) => sum + c.balance, 0);

    return {
      month,
      categories,
      totalBudgeted,
      totalActivity,
      totalBalance,
    };
  }
}
