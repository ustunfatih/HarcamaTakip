export interface MissingPayeeCandidate {
  payee_name: string | null;
  transfer_account_id: string | null;
}

const isTransfer = (t: MissingPayeeCandidate): boolean =>
  Boolean(t.transfer_account_id) || Boolean(t.payee_name && t.payee_name.trim().toLowerCase().startsWith('transfer'));

/** payee_name is null/empty/whitespace-only, excluding transfers. */
export const isMissingPayee = <T extends MissingPayeeCandidate>(t: T): boolean => {
  if (isTransfer(t)) return false;
  return !t.payee_name || t.payee_name.trim().length === 0;
};

export const filterMissingPayee = <T extends MissingPayeeCandidate>(transactions: T[]): T[] =>
  transactions.filter(isMissingPayee);
