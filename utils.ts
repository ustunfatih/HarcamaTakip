import LZString from 'lz-string';
import { ReportData, CategorySpending, YNABTransaction } from './types';

export const formatCurrency = (amount: number): string => {
  // Turkish locale formatting
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount).replace('TRY', '₺');
};

export const formatDateRange = (start: string, end: string): string => {
  const s = new Date(start);
  const e = new Date(end);
  
  const options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' };
  const sStr = s.toLocaleDateString('tr-TR', options);
  const eStr = e.toLocaleDateString('tr-TR', options);
  
  return `${sStr} - ${eStr}`;
};

export const getRandomColorClass = (index: number) => {
  const colors = [
    'bg-green-500',
    'bg-pink-500',
    'bg-purple-400', 
    'bg-orange-400',
    'bg-teal-400'
  ];
  return colors[index % colors.length];
};

export const downloadHtmlFile = (filename: string, content: string) => {
  const blob = new Blob([content], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

// --- Sharing Logic ---

// Minified types for URL compression
type MinifiedTransaction = [string, number]; // [payee, amount]
type MinifiedCategory = [string, number, MinifiedTransaction[]]; // [name, total, top_payees]
type MinifiedData = [number, string, string, MinifiedCategory[]]; // [total, start, end, categories]

export const compressData = (data: ReportData): string => {
  const minified: MinifiedData = [
    data.totalSpent,
    data.startDate,
    data.endDate,
    data.categories.map(c => {
        // 1. Aggregate payees first to ensure we sort correctly
        const payeeMap: Record<string, number> = {};
        c.transactions.forEach(t => {
            const p = t.payee_name || 'Bilinmeyen';
            // Store absolute amount for the report view
            const amt = Math.abs(t.amount / 1000); 
            payeeMap[p] = (payeeMap[p] || 0) + amt;
        });

        // 2. Convert to array and Sort by amount desc
        const sortedPayees = Object.entries(payeeMap)
            .map(([name, total]) => ({ name, total }))
            .sort((a, b) => b.total - a.total);

        // 3. LIMIT TO TOP 10 Payees to save URL space
        // This is critical for sharing large budgets via URL
        const topPayees = sortedPayees.slice(0, 10).map(p => [
            p.name,
            p.total
        ] as MinifiedTransaction);

        return [
            c.categoryName,
            c.totalAmount,
            topPayees
        ] as MinifiedCategory;
    })
  ];
  
  const json = JSON.stringify(minified);
  return LZString.compressToEncodedURIComponent(json);
};

export const decompressData = (compressed: string): ReportData | null => {
    try {
        const json = LZString.decompressFromEncodedURIComponent(compressed);
        if (!json) return null;
        const minified: MinifiedData = JSON.parse(json);
        
        const [totalSpent, startDate, endDate, minCategories] = minified;
        
        const categories: CategorySpending[] = minCategories.map((mc) => {
             const [name, total, minTrans] = mc;
             
             // Reconstruct transactions object for CategoryCard compatibility
             // These are already aggregated by Payee from the compression step
             const transactions = minTrans.map((mt) => ({
                 payee_name: mt[0],
                 amount: mt[1] * 1000 * -1, // Convert back to negative milliunits for logic consistency
                 
                 // Dummy fields
                 id: 'share', date: '', memo: null, cleared: '', approved: true, 
                 flag_color: null, account_id: '', payee_id: null, category_id: null,
                 transfer_account_id: null, import_id: null, deleted: false,
                 account_name: '', category_name: name
             } as YNABTransaction));

             return {
                 categoryId: name,
                 categoryName: name,
                 totalAmount: total,
                 transactions: transactions,
                 color: ''
             };
        });
        
        return { totalSpent, startDate, endDate, categories };
    } catch (e) {
        console.error("Decompression failed", e);
        return null;
    }
}