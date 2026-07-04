/** Server-side mirror of utils/missingPayee.ts. */
const isTransfer = (t) =>
  Boolean(t.transfer_account_id) || Boolean(t.payee_name && t.payee_name.trim().toLowerCase().startsWith('transfer'));

export const isMissingPayee = (t) => {
  if (isTransfer(t)) return false;
  return !t.payee_name || t.payee_name.trim().length === 0;
};

export const filterMissingPayee = (transactions) => transactions.filter(isMissingPayee);
