const formatRupees = new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2,
});

const toPaise = amount => Math.round(amount * 100);
const rupees = paise => formatRupees.format(paise / 100);

export const buildMonthlyObservations = (transactions, budgets) => {
    const rows = transactions.map(row => ({
        id: String(row._id), type: row.type, category: row.category, paise: toPaise(row.amount),
    })).sort((a, b) => b.paise - a.paise || a.id.localeCompare(b.id));
    const incomeRows = rows.filter(row => row.type === 'income');
    const expenseRows = rows.filter(row => row.type === 'expense');
    const income = incomeRows.reduce((sum, row) => sum + row.paise, 0);
    const expenses = expenseRows.reduce((sum, row) => sum + row.paise, 0);
    const observations = [];

    const spendingByCategory = new Map();
    for (const row of expenseRows) {
        const spending = spendingByCategory.get(row.category) ?? { spent: 0, evidenceIds: [] };
        spending.spent += row.paise;
        if (spending.evidenceIds.length < 3) spending.evidenceIds.push(row.id);
        spendingByCategory.set(row.category, spending);
    }
    const overruns = budgets.flatMap(budget => {
        const spending = spendingByCategory.get(budget.category);
        const limit = toPaise(budget.amount);
        return spending?.spent > limit ? [{ ...spending, limit, category: budget.category, over: spending.spent - limit }] : [];
    });
    overruns.sort((a, b) => b.over - a.over || a.category.localeCompare(b.category));
    const budget = overruns[0];
    if (budget) {
        observations.push({
            kind: 'budget-overrun', amountPaise: budget.over,
            text: `${budget.category} was ${rupees(budget.over)} over its current ${rupees(budget.limit)} budget, with ${rupees(budget.spent)} recorded this month.`,
            evidenceIds: budget.evidenceIds,
        });
    }

    const net = income - expenses;
    if (rows.length) {
        observations.push({
            kind: 'recorded-net', amountPaise: net,
            text: `Recorded income was ${rupees(income)} and spending was ${rupees(expenses)}, leaving a net of ${rupees(net)}.`,
            evidenceIds: [incomeRows[0], expenseRows[0]].filter(Boolean).map(row => row.id),
        });
    }

    const largestExpense = expenseRows[0];
    if (largestExpense) {
        observations.push({
            kind: 'largest-expense', amountPaise: largestExpense.paise,
            text: `The highest recorded expense was ${rupees(largestExpense.paise)} in ${largestExpense.category || 'Uncategorized'}.`,
            evidenceIds: [largestExpense.id],
        });
    }

    return observations;
};

// The model can prioritize and contextualize verified observations without writing new claims.
export const reviewFollowUps = {
    'budget-overrun': [
        'Open the linked expenses to see which purchases contributed most.',
        'Review the category limit alongside this month’s spending before setting next month’s budget.',
    ],
    'recorded-net': [
        'Open the largest recorded entries on each side of this month’s cash flow.',
        'Check that your income and expenses are fully recorded before comparing this amount with another month.',
    ],
    'largest-expense': [
        'Open the transaction to verify its amount and category.',
        'Check whether this expense is expected to repeat next month.',
    ],
};
