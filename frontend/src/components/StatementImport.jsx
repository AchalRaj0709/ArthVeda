import { useContext, useEffect, useState } from 'react';
import Papa from 'papaparse';
import axios from 'axios';
import { TransactionContext } from '../context/TransactionContext';
import { guessStatementColumns, prepareStatementRow, statementFields } from '../lib/statementImport';

const maxRows = 500;
const maxFileSize = 5 * 1024 * 1024;
const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });

const StatementImport = () => {
    const { importTransactions, setSelectedMonth } = useContext(TransactionContext);
    const [statement, setStatement] = useState(null);
    const [mapping, setMapping] = useState({});
    const [edits, setEdits] = useState({});
    const [matches, setMatches] = useState(null);
    const [confirmed, setConfirmed] = useState({});
    const [message, setMessage] = useState('');
    const [busy, setBusy] = useState(false);
    const [aiEnabled, setAiEnabled] = useState(false);

    useEffect(() => {
        axios.get('/api/review').then(({ data }) => setAiEnabled(data.enabled)).catch(() => setAiEnabled(false));
    }, []);

    const loadFile = async file => {
        setStatement(null);
        setEdits({});
        setMatches(null);
        setConfirmed({});
        setMessage('');
        if (!file) return;
        if (file.size > maxFileSize) {
            setMessage('Choose a CSV smaller than 5 MB.');
            return;
        }

        setBusy(true);
        try {
            const bytes = await file.arrayBuffer();
            const result = Papa.parse(new TextDecoder().decode(bytes), { header: true, skipEmptyLines: 'greedy', preview: maxRows + 1 });
            if (result.data.length > maxRows) {
                setMessage(`This file has more than ${maxRows} rows. Split it into smaller CSVs and try again.`);
                return;
            }
            const columns = result.meta.fields ?? [];
            if (result.data.length === 0 || columns.length < 2 || result.errors.some(error => !Number.isInteger(error.row))) {
                setMessage('Could not read the CSV. Check that it has a header and transaction rows.');
                return;
            }
            const hash = await crypto.subtle.digest('SHA-256', bytes);
            const fingerprint = Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
            const brokenRows = new Set(result.errors.map(error => error.row));
            setMapping(guessStatementColumns(columns));
            setStatement({ fingerprint, columns, rows: result.data, brokenRows });
        } catch {
            setMessage('Could not read this CSV file.');
        } finally {
            setBusy(false);
        }
    };

    const preview = (statement?.rows ?? []).map((row, index) => {
        const sourceRow = index + 1;
        const prepared = prepareStatementRow(row, mapping, edits[sourceRow]);
        if (statement.brokenRows.has(index)) prepared.issues.push('This CSV row has broken columns or quotes.');
        return { ...prepared, sourceRow, included: edits[sourceRow]?.included !== false };
    });
    const included = preview.filter(row => row.included);
    const invalid = included.filter(row => row.issues.length > 0);
    const unresolved = included.filter(row => matches?.get(row.sourceRow)?.kind === 'possible' && !confirmed[row.sourceRow]);
    const payload = () => included.map(({ date, text, amount, type, category, reference, sourceRow }) => ({
        date, text, amount, type, category, reference, sourceRow, statement: statement.fingerprint,
        keepMatch: Boolean(confirmed[sourceRow]),
    }));

    const updateRow = (sourceRow, change) => {
        if ('type' in change || change.included === true || (change.included === false && [...(matches?.values() ?? [])].some(match => match.source === 'statement'))) {
            setMatches(null);
            setConfirmed({});
        }
        setEdits(prev => ({ ...prev, [sourceRow]: { ...prev[sourceRow], ...change } }));
    };

    const updateMapping = (key, value) => {
        setMapping(prev => ({ ...prev, [key]: value }));
        setEdits({});
        setMatches(null);
        setConfirmed({});
        setMessage('');
    };

    const showMatches = checked => {
        setMatches(new Map(checked.map(match => [match.row, match])));
        setConfirmed({});
    };

    const checkMatches = async () => {
        setBusy(true);
        setMessage('');
        try {
            const { data } = await axios.post('/api/transactions/import', { preview: true, transactions: payload() });
            showMatches(data.matches);
        } catch (error) {
            setMessage(error.response?.data?.message || 'Could not check for matches. Try again.');
        } finally {
            setBusy(false);
        }
    };

    const uncertain = included.filter(row => row.text && row.text.length <= 200 && row.category === 'Other').slice(0, 30);
    const suggestWithAI = async () => {
        setBusy(true);
        setMessage('');
        try {
            const { data } = await axios.post('/api/review/categories', { descriptions: uncertain.map(row => row.text) });
            setEdits(prev => {
                const next = { ...prev };
                uncertain.forEach((row, index) => {
                    next[row.sourceRow] = { ...next[row.sourceRow], category: data.categories[index] };
                });
                return next;
            });
            setMessage('Suggestions added. Review each category before importing.');
        } catch (error) {
            setMessage(error.response?.data?.message || 'AI suggestions failed.');
        } finally {
            setBusy(false);
        }
    };

    const save = async () => {
        setBusy(true);
        setMessage('');
        try {
            const result = await importTransactions(payload());
            setSelectedMonth(included.map(row => row.date.slice(0, 7)).sort().at(-1));
            setMessage(`Imported ${result.imported} · ${result.duplicates} already saved or repeated.`);
            setStatement(null);
        } catch (error) {
            if (Array.isArray(error.response?.data?.matches)) showMatches(error.response.data.matches);
            setMessage(error.response?.data?.message || 'Import failed. Your preview is still available.');
        } finally {
            setBusy(false);
        }
    };

    return (
        <section className="glass-card space-y-4 p-6" aria-busy={busy}>
            <div>
                <h3 className="text-lg font-bold text-slate-100">Import a statement</h3>
                <p className="text-sm text-slate-400">
                    Choose a CSV, check its transactions, then import.{' '}
                    <a href="/demo-statement.csv" download className="text-gold-500 underline underline-offset-2">Download sample CSV</a>
                </p>
            </div>
            <input aria-label="Choose a CSV statement" type="file" accept=".csv,text/csv" disabled={busy} onChange={event => {
                const file = event.target.files?.[0];
                event.target.value = '';
                loadFile(file);
            }} className="block max-w-full text-sm text-slate-300" />
            {statement && (
                <fieldset disabled={busy} className="min-w-0 space-y-4">
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                        {statementFields.map(({ key, label }) => (
                            <label key={key} className="min-w-0 text-xs text-slate-400">
                                {label}
                                <select value={mapping[key]} onChange={event => updateMapping(key, event.target.value)} className="input-field mt-1 p-2 text-sm">
                                    <option value="">None</option>
                                    {statement.columns.map(column => <option key={column} value={column}>{column}</option>)}
                                </select>
                            </label>
                        ))}
                    </div>
                    <p className="text-xs text-slate-400">With a separate credit column, map the debit column to Amount or debit. Changing columns resets row edits.</p>
                    {aiEnabled && (
                        <div>
                            <button type="button" disabled={uncertain.length === 0} onClick={suggestWithAI} className="rounded-lg border border-gold-600 px-3 py-2 text-sm text-gold-500 disabled:opacity-50">Suggest “Other” categories with AI</button>
                            <p className="mt-2 text-xs text-slate-400">Sends up to 30 descriptions to Google Gemini. Free tier data may be used to improve Google products.</p>
                        </div>
                    )}
                    <p role="status" className="text-sm text-slate-300">
                        {included.length} selected{invalid.length > 0 && ` · ${invalid.length} need correction`}{unresolved.length > 0 && ` · ${unresolved.length} possible matches need a decision`}
                    </p>
                    <div className="max-h-96 space-y-2 overflow-auto" tabIndex={0} aria-label="Statement transaction preview">
                        {preview.map(row => {
                            const match = matches?.get(row.sourceRow);
                            const detailsId = `statement-row-${row.sourceRow}-details`;
                            return (
                                <div key={row.sourceRow} className="space-y-2 border-b border-navy-700 py-3 text-sm">
                                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-[auto_1fr_auto_auto] sm:items-center">
                                        <label className="flex items-center gap-2 text-slate-400">
                                            <input type="checkbox" checked={row.included} onChange={event => updateRow(row.sourceRow, { included: event.target.checked })} aria-label={`Include row ${row.sourceRow}`} />
                                            {row.date || `Row ${row.sourceRow}`}
                                        </label>
                                        <span className="min-w-0 break-words text-slate-200">{row.text || 'Missing description'}{Number.isFinite(row.amount) && row.amount > 0 && ` · ${rupees.format(row.amount)}`}</span>
                                        <select aria-label={`Type for row ${row.sourceRow}`} aria-describedby={detailsId} value={row.type} onChange={event => updateRow(row.sourceRow, { type: event.target.value })} className="input-field p-2 text-sm">
                                            <option value="">Choose a type</option>
                                            <option value="expense">Expense (debit)</option>
                                            <option value="income">Income (credit)</option>
                                        </select>
                                        <input aria-label={`Category for row ${row.sourceRow}`} value={row.category} onChange={event => updateRow(row.sourceRow, { category: event.target.value })} className="input-field p-2 text-sm sm:w-40" />
                                    </div>
                                    <div id={detailsId} className="space-y-1 text-xs">
                                        {row.issues.map(issue => <p key={issue} className="text-rose-300">{issue}</p>)}
                                        {match && <p className="text-amber-200">{match.reason}</p>}
                                        {row.included && match?.kind === 'possible' && (
                                            <label className="flex items-center gap-2 text-slate-200">
                                                <input type="checkbox" checked={Boolean(confirmed[row.sourceRow])} onChange={event => setConfirmed(prev => ({ ...prev, [row.sourceRow]: event.target.checked }))} />
                                                <span>Keep row {row.sourceRow} as a separate transaction</span>
                                            </label>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                    {matches ? (
                        <button type="button" disabled={included.length === 0 || invalid.length > 0 || unresolved.length > 0} onClick={save} className="gold-btn px-5 py-2 disabled:opacity-50">Import {included.length} selected rows</button>
                    ) : (
                        <button type="button" disabled={included.length === 0 || invalid.length > 0} onClick={checkMatches} className="gold-btn px-5 py-2 disabled:opacity-50">Check for matches</button>
                    )}
                </fieldset>
            )}
            {busy && <p role="status" className="text-sm text-slate-300">Working on your statement…</p>}
            {message && <p role="status" className="text-sm text-slate-300">{message}</p>}
        </section>
    );
};

export default StatementImport;
