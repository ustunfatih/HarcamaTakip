const normalizeLabel = (value) => String(value || '')
  .normalize('NFKD')
  .replace(/[\u0300-\u036f]/g, '')
  .trim()
  .toLocaleLowerCase('tr-TR');

const isSplitParent = (transaction) => normalizeLabel(transaction?.category_name) === 'split';

const getCategoryGroupName = (categoryId, options) => {
  if (!categoryId || !options?.categoryGroupNameById) return '';
  const groups = options.categoryGroupNameById;
  return groups instanceof Map ? groups.get(categoryId) || '' : groups[categoryId] || '';
};

const isIncomeCategory = (transaction, options) => {
  const categoryName = normalizeLabel(transaction.category_name);
  const groupName = normalizeLabel(getCategoryGroupName(transaction.category_id, options));
  const isSystemInflowLabel = (label) =>
    /^(inflow|gelir)(?:\b|:)/.test(label) ||
    label.includes('ready to assign') ||
    label.includes('to be budgeted');
  const isIncomeGroup = groupName === 'income' || groupName === 'gelir';
  const isExplicitIncomeCategory = categoryName === 'income' || categoryName === 'gelir';
  return isSystemInflowLabel(categoryName) || isSystemInflowLabel(groupName) || isIncomeGroup || isExplicitIncomeCategory;
};

/**
 * Expand split parents into their real child rows and remove rows that must not
 * contribute to categorized spending. YNAB's split parent is a bookkeeping
 * total; including it alongside its children would double-count the transaction.
 */
export const normalizeReportTransactions = (transactions = []) => {
  const normalized = [];

  transactions.forEach((transaction) => {
    if (!transaction || transaction.deleted || transaction.transfer_account_id) return;

    if (isSplitParent(transaction)) {
      (transaction.subtransactions || []).forEach((subtransaction) => {
        if (!subtransaction || subtransaction.deleted || subtransaction.transfer_account_id) return;
        normalized.push({
          ...transaction,
          id: subtransaction.id,
          amount: subtransaction.amount,
          payee_id: subtransaction.payee_id || transaction.payee_id,
          payee_name: subtransaction.payee_name || transaction.payee_name,
          category_id: subtransaction.category_id,
          category_name: subtransaction.category_name || 'Kategorisiz',
          transfer_account_id: null,
          memo: subtransaction.memo || transaction.memo,
          deleted: false,
          subtransactions: undefined,
        });
      });
      return;
    }

    normalized.push(transaction);
  });

  return normalized;
};

/**
 * Classify YNAB amounts in milliunits. Positive amounts assigned to an ordinary
 * category are categorized inflows; system inflow categories are income. The
 * source does not establish whether a categorized inflow is a refund, cashback,
 * or reimbursement. A positive amount without enough category information
 * remains unclassified instead of being assigned a meaning.
 */
export const classifyTransaction = (transaction, options) => {
  if (!transaction || transaction.deleted || transaction.transfer_account_id || isSplitParent(transaction)) {
    return 'excluded';
  }
  if (!Number.isFinite(transaction.amount) || transaction.amount === 0) return 'excluded';
  if (transaction.amount < 0) return 'expense';
  if (isIncomeCategory(transaction, options)) return 'income';

  const categoryGroupName = getCategoryGroupName(transaction.category_id, options);
  // A positive categorized row is a categorized inflow, not necessarily a
  // verified refund. If category lookup failed,
  // keep the cash inflow visible without assigning it a meaning.
  if (transaction.category_id && categoryGroupName) return 'categorized_inflow';
  return 'unclassified_inflow';
};

export const isExpenseTransaction = (transaction) => classifyTransaction(transaction) === 'expense';

/** Stable category key for comparisons; display names are only a fallback. */
export const getCategoryComparisonKey = (categoryId, categoryName) => {
  const id = typeof categoryId === 'string' ? categoryId.trim() : '';
  if (id) return `id:${id}`;
  const name = normalizeLabel(categoryName) || 'kategorisiz';
  return `name:${name}`;
};

/** Stable merchant key shared by transaction and report aggregations. */
export const payeeIdentityKey = (transaction) => {
  const payeeId = typeof transaction?.payee_id === 'string' ? transaction.payee_id.trim() : '';
  if (payeeId) return `id:${payeeId}`;
  const payeeName = String(transaction?.payee_name || '')
    .normalize('NFKC')
    .trim()
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase('tr-TR');
  return `name:${payeeName || 'bilinmeyen satici'}`;
};
