export const statementFields = [
    { key: 'date', label: 'Date', guess: /date/i },
    { key: 'text', label: 'Description', guess: /description|narration|merchant|details/i },
    { key: 'amount', label: 'Amount or debit', guess: /^(?!.*(?:credit|deposit))(?=.*(?:amount|value|debit|withdrawal))/i },
    { key: 'credit', label: 'Credit', guess: /credit|deposit/i },
    { key: 'type', label: 'Transaction type', guess: /(?:type|direction|dr\s*[/ ]\s*cr|cr\s*[/ ]\s*dr)/i },
    { key: 'category', label: 'Category', guess: /category/i },
    { key: 'reference', label: 'Bank reference', guess: /reference|\b(?:rrn|utr)\b|transaction[ _-]?id/i },
];

export const guessStatementColumns = columns => {
    const mapped = Object.fromEntries(statementFields.map(({ key, guess }) => [key, columns.find(column => guess.test(column)) || '']));
    if (mapped.amount === mapped.type) mapped.amount = '';
    if (mapped.credit === mapped.type) mapped.credit = '';
    return mapped;
};

const parseDate = value => {
    let date = String(value ?? '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        const match = date.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
        if (!match) return null;
        const [, day, month, year] = match;
        date = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    }
    const parsed = new Date(`${date}T00:00:00Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date ? date : null;
};

const parseAmount = value => {
    const text = String(value ?? '').trim().replace(/^(?:₹|INR)\s*/i, '');
    if (text === '') return 0;
    const amount = text.replace(/^\((.+)\)$/, '-$1');
    if (!/^-?(?:\d+|\d{1,3}(?:,\d{2})*,\d{3}|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(amount)) return NaN;
    return Number(amount.replaceAll(',', ''));
};

const readType = value => {
    const text = String(value ?? '').trim().toLowerCase();
    if (/^(?:d|dr|debit|expense|withdrawal)$/.test(text)) return 'expense';
    if (/^(?:c|cr|credit|income|deposit)$/.test(text)) return 'income';
    return '';
};

const suggestCategory = text => /food|restaurant|cafe|zomato|swiggy/i.test(text) ? 'Food & Dining'
    : /uber|ola|fuel|petrol|metro/i.test(text) ? 'Transportation'
        : /rent|bill|electricity|internet/i.test(text) ? 'Utilities & Bills'
            : /amazon|shopping|myntra/i.test(text) ? 'Shopping' : 'Other';

export const prepareStatementRow = (row, mapping, edit = {}) => {
    const issues = [];
    const text = String(row[mapping.text] ?? '').trim();
    const date = parseDate(row[mapping.date]);
    const amountValue = parseAmount(row[mapping.amount]);
    const creditValue = parseAmount(row[mapping.credit]);
    const amount = Math.abs(amountValue || creditValue);
    const listedType = readType(row[mapping.type]);
    const inferredType = creditValue ? 'income'
        : amountValue && (mapping.credit || /debit|withdrawal/i.test(mapping.amount) || amountValue < 0) ? 'expense'
            : '';
    const conflict = listedType && inferredType && listedType !== inferredType;
    const type = edit.type ?? (conflict ? '' : listedType || inferredType);
    const reference = String(row[mapping.reference] ?? '').trim();

    if (!date) issues.push('Use a valid date.');
    if (!text || text.length > 200) issues.push('Provide a description of up to 200 characters.');
    if (!Number.isFinite(amountValue) || !Number.isFinite(creditValue) || !Number.isSafeInteger(Math.round(amount * 100)) || amount < 0.01) {
        issues.push('Provide a valid, nonzero amount.');
    }
    if (amountValue && creditValue) issues.push('Debit and credit both have values. Correct the CSV or skip this row.');
    if (!type) issues.push(conflict ? 'The amount and type disagree. Choose a debit or credit.' : 'Choose whether this amount is a debit or credit.');
    if (reference.length > 120) issues.push('Use a bank reference of at most 120 characters.');

    return {
        text, date, amount, type, reference, issues,
        category: edit.category ?? (String(row[mapping.category] ?? '').trim() || suggestCategory(text)),
    };
};
