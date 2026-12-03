import test from 'node:test';
import assert from 'node:assert/strict';
import { guessStatementColumns, prepareStatementRow } from '../src/lib/statementImport.js';

const base = { Date: '01/11/2026', Description: 'Statement entry' };

test('positive amounts without type or debit/credit columns need a choice', () => {
    const row = { ...base, Amount: '₹1,23,456.50' };
    const columns = guessStatementColumns(Object.keys(row));
    const ambiguous = prepareStatementRow(row, columns);
    assert.equal(ambiguous.type, '');
    assert.match(ambiguous.issues.join(' '), /Choose whether/);
    const resolved = prepareStatementRow(row, columns, { type: 'expense' });
    assert.equal(resolved.amount, 123456.5);
    assert.equal(resolved.date, '2026-11-01');
    assert.deepEqual(resolved.issues, []);
});

test('a zero debit leaves the credit amount and direction intact', () => {
    const row = { ...base, 'Debit Amount': '0.00', 'Credit Amount': '500.25', UTR: '001234' };
    const transaction = prepareStatementRow(row, guessStatementColumns(Object.keys(row)));
    assert.equal(transaction.amount, 500.25);
    assert.equal(transaction.type, 'income');
    assert.equal(transaction.reference, '001234');
    assert.deepEqual(transaction.issues, []);
});

test('rows with conflicting directions or two populated amounts are flagged', () => {
    const conflicting = { ...base, Amount: '(500)', 'DR/CR': 'Credit' };
    const invalid = { ...base, Debit: '25', Credit: '55' };
    assert.match(prepareStatementRow(conflicting, guessStatementColumns(Object.keys(conflicting))).issues.join(' '), /amount and type disagree/);
    assert.match(prepareStatementRow(invalid, guessStatementColumns(Object.keys(invalid))).issues.join(' '), /both have values/);
});
