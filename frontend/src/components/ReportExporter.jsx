import { useContext, useState } from 'react';
import { TransactionContext } from '../context/TransactionContext';
import { InsightsContext } from '../context/InsightsContext';
import { AuthContext } from '../context/AuthContext';
import { FileDown, FileText, Loader2, CheckCircle } from 'lucide-react';
import Papa from 'papaparse';

// ── helpers ────────────────────────────────────────────────────────────────────
const fmt = (n) => `Rs. ${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fmtDate = (d) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

const BtnIcon = ({ status }) => {
    if (status === 'loading') return <Loader2 size={16} className="animate-spin" />;
    if (status === 'done') return <CheckCircle size={16} className="text-emerald-400" />;
    return <FileDown size={16} />;
};

const downloadBlob = (blob, filename) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
};

// ── CSV export ─────────────────────────────────────────────────────────────────
const exportCSV = (transactions) => {
    const header = ['Date', 'Description', 'Category', 'Type', 'Amount'];
    const rows = transactions.map(t => [
        new Date(t.date).toISOString().slice(0, 10),
        t.text,
        t.category,
        t.type.charAt(0).toUpperCase() + t.type.slice(1),
        Math.abs(t.amount).toFixed(2)
    ]);
    const csvContent = Papa.unparse({ fields: header, data: rows }, { escapeFormulae: true });
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    downloadBlob(blob, `ArthVeda_Transactions_${new Date().toLocaleDateString('en-IN').replace(/\//g, '-')}.csv`);
};

// ── PDF export ─────────────────────────────────────────────────────────────────
const exportPDF = async (transactions, insights, userName) => {
    const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
        import('jspdf'),
        import('jspdf-autotable'),
    ]);
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const logoColor = [184, 134, 11];
    const darkNavy = [6, 13, 24];
    const midNavy = [15, 30, 53];
    const gold5 = [230, 195, 113];

    // Header block
    doc.setFillColor(...darkNavy);
    doc.rect(0, 0, 210, 38, 'F');
    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...gold5);
    doc.text('ArthVeda', 14, 18);
    doc.setFontSize(8);
    doc.setTextColor(168, 184, 216);
    doc.setFont('helvetica', 'normal');
    doc.text('TRACK TODAY, THRIVE TOMORROW', 14, 24);
    doc.setFontSize(11);
    doc.setTextColor(255, 255, 255);
    doc.text('Financial Report', 14, 33);
    doc.setFontSize(9);
    doc.setTextColor(168, 184, 216);
    const today = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
    doc.text(`Generated: ${today}  |  ${userName}`, 14, 39);

    let cursor = 50;

    // Summary section
    const totalIncome = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const totalExpense = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + Math.abs(t.amount), 0);
    const netBalance = totalIncome - totalExpense;
    const savingsRate = totalIncome > 0 ? ((netBalance / totalIncome) * 100).toFixed(1) : '0.0';

    doc.setFillColor(...midNavy);
    doc.roundedRect(14, cursor, 182, 30, 3, 3, 'F');
    doc.setFontSize(9);
    doc.setTextColor(...gold5);
    doc.setFont('helvetica', 'bold');
    doc.text('FINANCIAL SUMMARY', 20, cursor + 7);

    const summCols = [
        ['Net Balance', fmt(netBalance)],
        ['Total Income', fmt(totalIncome)],
        ['Total Expenses', fmt(totalExpense)],
        ['Savings Rate', `${savingsRate}%`],
        ['Health Score', `${insights.healthScore}/100`],
    ];
    doc.setFont('helvetica', 'normal');
    summCols.forEach(([label, val], i) => {
        const x = 20 + i * 36;
        doc.setFontSize(7);
        doc.setTextColor(168, 184, 216);
        doc.text(label, x, cursor + 16);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(255, 255, 255);
        doc.text(val, x, cursor + 24);
        doc.setFont('helvetica', 'normal');
    });

    cursor += 38;

    // AI Insights
    if (insights.recommendations.length > 0) {
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(...logoColor);
        doc.text('Spending Tips', 14, cursor + 6);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(50, 50, 80);
        insights.recommendations.forEach((rec, i) => {
            doc.text(`${i + 1}. ${rec}`, 18, cursor + 13 + i * 6, { maxWidth: 178 });
        });
        cursor += 14 + insights.recommendations.length * 6;
    }

    // Transactions table
    cursor += 6;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...logoColor);
    doc.text('Transaction History', 14, cursor);
    cursor += 4;

    autoTable(doc, {
        startY: cursor,
        head: [['Date', 'Description', 'Category', 'Type', 'Amount']],
        body: transactions.map(t => [
            fmtDate(t.date),
            t.text,
            t.category,
            t.type.charAt(0).toUpperCase() + t.type.slice(1),
            fmt(t.amount)
        ]),
        headStyles: { fillColor: darkNavy, textColor: [...gold5], fontStyle: 'bold', fontSize: 9 },
        bodyStyles: { fontSize: 8, textColor: [40, 40, 40] },
        alternateRowStyles: { fillColor: [247, 248, 252] },
        columnStyles: {
            4: { halign: 'right', fontStyle: 'bold' }
        },
        styles: { overflow: 'linebreak', cellPadding: 3 },
    });

    doc.save(`ArthVeda_Report_${new Date().toLocaleDateString('en-IN').replace(/\//g, '-')}.pdf`);
};

// ── Component ──────────────────────────────────────────────────────────────────
const ReportExporter = () => {
    const { transactions } = useContext(TransactionContext);
    const { insights } = useContext(InsightsContext);
    const { user } = useContext(AuthContext);
    const [csvStatus, setCsvStatus] = useState('idle'); // idle | loading | done
    const [pdfStatus, setPdfStatus] = useState('idle');
    const [exportError, setExportError] = useState('');

    const downloadReport = async (exportReport, setStatus) => {
        setStatus('loading');
        setExportError('');
        try {
            await exportReport();
            setStatus('done');
            setTimeout(() => setStatus('idle'), 2500);
        } catch {
            setStatus('idle');
            setExportError('The report could not be downloaded. Please try again.');
        }
    };

    return (
        <div className="glass-card p-6">
            <div className="flex items-center gap-3 mb-5 pb-4 border-b border-navy-700/50">
                <div className="w-8 h-8 rounded-lg bg-gold-700/20 flex items-center justify-center">
                    <FileText size={16} className="text-gold-500" />
                </div>
                <div>
                    <h3 className="text-lg font-bold text-slate-100">Export Report</h3>
                    <p className="text-xs text-slate-500">{transactions.length} transactions ready</p>
                </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
                {/* CSV */}
                <button
                    onClick={() => downloadReport(() => exportCSV(transactions), setCsvStatus)}
                    disabled={csvStatus !== 'idle' || transactions.length === 0}
                    className="flex-1 flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-navy-600/60 bg-navy-800/60 hover:border-gold-600/50 hover:bg-navy-700/60 text-slate-200 font-semibold text-sm transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                    <BtnIcon status={csvStatus} />
                    {csvStatus === 'done' ? 'Downloaded!' : 'Export CSV'}
                </button>

                {/* PDF */}
                <button
                    onClick={() => downloadReport(() => exportPDF(transactions, insights, user?.name || 'User'), setPdfStatus)}
                    disabled={pdfStatus !== 'idle' || transactions.length === 0}
                    className="flex-1 flex items-center justify-center gap-2 px-5 py-3 rounded-xl gold-btn text-sm"
                >
                    <BtnIcon status={pdfStatus} />
                    {pdfStatus === 'done' ? 'Downloaded!' : 'Export PDF'}
                </button>
            </div>

            {exportError && <p role="alert" className="mt-3 text-sm text-rose-300">{exportError}</p>}

            <p className="text-xs text-slate-600 mt-4 text-center">
                Your report includes transaction history, financial summary, and spending tips.
            </p>
        </div>
    );
};

export default ReportExporter;
