const Placeholder = ({ className = '' }) => <div className={`animate-pulse rounded-lg bg-navy-700/70 ${className}`} />;

const DashboardSkeleton = () => <div className="min-h-screen bg-navy-950" aria-label="Loading dashboard" role="status">
    <div className="nav-bar flex items-center justify-between px-6 py-5"><Placeholder className="h-10 w-40" /><Placeholder className="h-9 w-24" /></div>
    <main className="mx-auto max-w-7xl space-y-7 px-4 py-8 sm:px-6 sm:py-10">
        <div className="flex flex-wrap items-end justify-between gap-5"><div className="space-y-3"><Placeholder className="h-8 w-40" /><Placeholder className="h-4 w-64" /></div><div className="flex gap-3"><Placeholder className="h-11 w-40" /><Placeholder className="h-11 w-40" /></div></div>
        <div className="overflow-hidden rounded-2xl border border-navy-600/70 bg-navy-800/80"><div className="grid lg:grid-cols-3"><div className="space-y-5 border-b border-navy-600/60 p-8 lg:border-b-0 lg:border-r"><Placeholder className="h-4 w-40" /><Placeholder className="h-12 w-56" /><Placeholder className="h-4 w-52" /></div>{[1, 2].map(item => <div key={item} className="space-y-5 border-b border-navy-600/60 p-8 lg:border-b-0 lg:border-r last:border-r-0"><Placeholder className="h-4 w-24" /><Placeholder className="h-9 w-40" /></div>)}</div><div className="border-t border-navy-600/60 p-4"><Placeholder className="h-4 w-60" /></div></div>
        <div className="grid gap-5 lg:grid-cols-5"><div className="glass-card h-80 space-y-6 p-6 lg:col-span-3"><Placeholder className="h-6 w-44" /><Placeholder className="h-56 w-full" /></div><div className="glass-card h-80 space-y-6 p-6 lg:col-span-2"><Placeholder className="h-6 w-40" /><Placeholder className="h-56 w-full" /></div></div>
        <div className="glass-card space-y-6 p-8"><Placeholder className="h-6 w-44" /><div className="grid gap-6 md:grid-cols-2">{[1, 2, 3, 4].map(item => <Placeholder key={item} className="h-12 w-full" />)}</div></div>
    </main>
</div>;

export default DashboardSkeleton;
