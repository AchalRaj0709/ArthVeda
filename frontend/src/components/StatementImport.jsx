import { useContext, useEffect, useState } from 'react';
import Papa from 'papaparse';
import axios from 'axios';
import { TransactionContext } from '../context/TransactionContext';

const fields = ['date', 'text', 'amount', 'credit', 'type', 'category'];
const guesses = { date: /date/i, text: /description|narration|merchant|details/i, amount: /amount|value|debit|withdrawal/i, credit: /credit|deposit/i, type: /type/i, category: /category/i };
const parseDate = value => {
    const text = String(value || '').trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
        const date = new Date(`${text}T00:00:00Z`);
        return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text ? text : null;
    }
    const match = text.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
    if (!match) return null;
    const [, day, month, year] = match;
    const date = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    const parsed = new Date(`${date}T00:00:00Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date ? date : null;
};
const suggestCategory = text => /food|restaurant|cafe|zomato|swiggy/i.test(text) ? 'Food & Dining'
    : /uber|ola|fuel|petrol|metro/i.test(text) ? 'Transportation'
        : /rent|bill|electricity|internet/i.test(text) ? 'Utilities & Bills'
            : /amazon|shopping|myntra/i.test(text) ? 'Shopping' : 'Other';

const StatementImport = () => {
    const { importTransactions, setSelectedMonth } = useContext(TransactionContext);
    const [records, setRecords] = useState([]);
    const [columns, setColumns] = useState([]);
    const [mapping, setMapping] = useState({});
    const [edits, setEdits] = useState({});
    const [message, setMessage] = useState('');
    const [busy, setBusy] = useState(false);
    const [aiEnabled, setAiEnabled] = useState(false);
    useEffect(() => { axios.get('/api/review').then(({ data }) => setAiEnabled(data.enabled)).catch(() => setAiEnabled(false)); }, []);

    const loadFile = file => {
        setMessage(''); setEdits({});
        if (!file) return;
        Papa.parse(file, { header: true, skipEmptyLines: true, complete: result => {
            const rows = result.data.slice(0, 500);
            const headers = result.meta.fields || [];
            setColumns(headers); setRecords(rows);
            setMapping(Object.fromEntries(fields.map(field => [field, headers.find(header => guesses[field].test(header)) || ''])));
            if (result.data.length > 500) setMessage('Showing the first 500 rows. Split larger statements before importing.');
        }, error: () => setMessage('Could not read this CSV file.') });
    };
    const preview = records.map((row, index) => {
        const text = String(row[mapping.text] || '').trim();
        const debitValue = String(row[mapping.amount] || '').replace(/[,₹\s]/g, '');
        const creditValue = String(row[mapping.credit] || '').replace(/[,₹\s]/g, '');
        const rawAmount = Number(debitValue || creditValue);
        const rawType = String(row[mapping.type] || '').toLowerCase();
        const type = edits[index]?.type || (rawType.includes('debit') || rawType.includes('expense') || (debitValue && /debit|withdrawal/i.test(mapping.amount)) || rawAmount < 0 ? 'expense' : 'income');
        return { index, text, date: parseDate(row[mapping.date]), amount: Math.abs(rawAmount), type,
            category: edits[index]?.category || String(row[mapping.category] || '').trim() || suggestCategory(text),
            included: edits[index]?.included !== false };
    });
    const valid = preview.filter(row => row.included && row.date && row.text && Number.isFinite(row.amount) && row.amount >= 0.01);
    const update = (index, change) => setEdits(prev => ({ ...prev, [index]: { ...prev[index], ...change } }));
    const suggestWithAI = async () => {
        const uncertain = preview.filter(row => row.included && row.text && row.category === 'Other').slice(0, 30);
        if (!uncertain.length) return;
        setBusy(true); setMessage('');
        try {
            const { data } = await axios.post('/api/review/categories', { descriptions: uncertain.map(row => row.text) });
            setEdits(prev => {
                const next = { ...prev };
                uncertain.forEach((row, index) => { next[row.index] = { ...next[row.index], category: data.categories[index] }; });
                return next;
            });
            setMessage('Suggestions added. Review each category before importing.');
        } catch (error) { setMessage(error.response?.data?.message || 'AI suggestions failed.'); }
        finally { setBusy(false); }
    };
    const save = async () => {
        if (valid.length === 0) return;
        setBusy(true); setMessage('');
        try {
            const result = await importTransactions(valid.map(({ date, text, amount, type, category }) => ({ date, text, amount, type, category })));
            setSelectedMonth(valid.map(row => row.date.slice(0, 7)).sort().at(-1));
            setMessage(`Imported ${result.imported}; skipped ${result.duplicates} duplicates.`);
            setRecords([]);
        } catch (error) { setMessage(error.response?.data?.message || 'Import failed. Your preview is still available.'); }
        finally { setBusy(false); }
    };
    return <section className="glass-card p-6 space-y-4">
        <div><h3 className="text-lg font-bold text-slate-100">Import a statement</h3><p className="text-sm text-slate-400">CSV only. Review dates, types and categories before saving. <a href="/demo-statement.csv" download className="text-gold-500 underline underline-offset-2">Download sample CSV</a></p></div>
        <input aria-label="Choose a CSV statement" type="file" accept=".csv,text/csv" onChange={event => loadFile(event.target.files?.[0])} className="block max-w-full text-sm text-slate-300" />
        {records.length > 0 && <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">{fields.map(field => <label key={field} className="text-xs text-slate-400 capitalize">{field}<select value={mapping[field]} onChange={event => setMapping(prev => ({ ...prev, [field]: event.target.value }))} className="input-field mt-1 p-2 text-sm"><option value="">None</option>{columns.map(column => <option key={column} value={column}>{column}</option>)}</select></label>)}</div>
            <p className="text-xs text-slate-400">{valid.length} valid rows ready. Uncheck any row you do not want.</p>
            {aiEnabled && <div><button type="button" disabled={busy || !preview.some(row => row.category === 'Other')} onClick={suggestWithAI} className="rounded-lg border border-gold-600 px-3 py-2 text-sm text-gold-500 disabled:opacity-50">Suggest “Other” categories with AI</button><p className="mt-2 text-xs text-slate-400">Sends up to 30 descriptions to Google Gemini. Free tier data may be used to improve Google products.</p></div>}
            <div className="max-h-80 overflow-auto space-y-2">{preview.map(row => <div key={row.index} className="grid grid-cols-1 sm:grid-cols-[auto_1fr_auto_auto] gap-2 items-center border-b border-navy-700 py-2 text-sm">
                <label className="flex gap-2 text-slate-400"><input type="checkbox" checked={row.included} onChange={event => update(row.index, { included: event.target.checked })} />{row.date || 'Invalid date'}</label>
                <span className="min-w-0 break-words text-slate-200">{row.text || 'Missing description'} · ₹{Number.isFinite(row.amount) ? row.amount : 'Invalid amount'}</span>
                <select aria-label={`Type for row ${row.index + 1}`} value={row.type} onChange={event => update(row.index, { type: event.target.value })} className="input-field p-2 text-sm"><option value="expense">Expense</option><option value="income">Income</option></select>
                <input aria-label={`Category for row ${row.index + 1}`} value={row.category} onChange={event => update(row.index, { category: event.target.value })} className="input-field p-2 text-sm sm:w-40" />
            </div>)}</div>
            <button type="button" disabled={busy || valid.length === 0} onClick={save} className="gold-btn px-5 py-2 disabled:opacity-50">{busy ? 'Importing…' : `Import ${valid.length} rows`}</button>
        </>}
        {message && <p role="status" className="text-sm text-slate-300">{message}</p>}
    </section>;
};

export default StatementImport;
