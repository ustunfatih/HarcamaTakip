export async function updateTransactionPayee(
  budgetId: string,
  transactionId: string,
  payeeName: string
): Promise<boolean> {
  try {
    const res = await fetch('/api/transactions/payee', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ budgetId, transactionId, payeeName }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
