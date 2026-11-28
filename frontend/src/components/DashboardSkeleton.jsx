import React from 'react';

const SkeletonCard = ({ className = "" }) => (
    <div className={`glass-card p-6 flex flex-col gap-4 animate-pulse ${className}`}>
        <div className="flex justify-between items-center">
            <div className="h-4 bg-navy-700/50 rounded w-1/3"></div>
            <div className="w-10 h-10 rounded-xl bg-navy-700/50"></div>
        </div>
        <div className="h-8 bg-navy-700/50 rounded w-1/2"></div>
        <div className="h-6 bg-navy-700/50 rounded w-1/4 mt-auto"></div>
    </div>
);

const ProfileSkeleton = () => (
    <div className="glass-card p-6 animate-pulse flex flex-col gap-4">
        <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-navy-700/50"></div>
            <div className="h-4 bg-navy-700/50 rounded w-1/2"></div>
        </div>
        <div className="space-y-4">
            {[1, 2, 3].map(i => (
                <div key={i} className="flex justify-between items-center">
                    <div className="h-4 bg-navy-700/50 rounded w-1/3"></div>
                    <div className="h-4 bg-navy-700/50 rounded w-1/4"></div>
                </div>
            ))}
            <div className="pt-2 border-t border-navy-700/50 mt-2">
                <div className="h-2 bg-navy-700/50 rounded-full w-full"></div>
            </div>
        </div>
    </div>
);

const ActionPanelSkeleton = ({ height = "h-64" }) => (
    <div className={`glass-card p-6 animate-pulse ${height}`}>
        <div className="h-6 bg-navy-700/50 rounded w-1/4 mb-6"></div>
        <div className="space-y-4">
            <div className="h-10 bg-navy-700/50 rounded w-full"></div>
            <div className="h-10 bg-navy-700/50 rounded w-full"></div>
            <div className="h-10 bg-navy-700/50 rounded w-full"></div>
        </div>
    </div>
);

const ChartSkeleton = ({ height = "h-96" }) => (
    <div className={`glass-card p-6 animate-pulse flex flex-col ${height}`}>
        <div className="h-6 bg-navy-700/50 rounded w-1/4 mb-6"></div>
        <div className="flex-1 w-full bg-navy-700/30 rounded-xl"></div>
    </div>
);

const DashboardSkeleton = () => {
    return (
        <div className="min-h-screen bg-navy-950">
            {/* Navbar Skeleton */}
            <nav className="nav-bar px-6 py-4 flex items-center justify-between animate-pulse">
                <div className="h-10 w-32 bg-navy-700/50 rounded-lg"></div>
                <div className="flex items-center gap-4">
                    <div className="h-8 w-24 bg-navy-700/50 rounded-full hidden sm:block"></div>
                    <div className="h-10 w-24 bg-navy-700/50 rounded-xl"></div>
                </div>
            </nav>

            {/* Main Content */}
            <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
                {/* Header Skeleton */}
                <div className="flex items-center justify-between animate-pulse">
                    <div>
                        <div className="h-8 w-64 bg-navy-700/50 rounded mb-2"></div>
                        <div className="h-4 w-40 bg-navy-700/30 rounded"></div>
                    </div>
                    <div className="hidden sm:flex flex-col items-end">
                        <div className="h-3 w-16 bg-navy-700/50 rounded mb-2"></div>
                        <div className="h-4 w-32 bg-navy-700/30 rounded"></div>
                    </div>
                </div>

                {/* Stat Cards + Profile Card */}
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
                    <SkeletonCard />
                    <SkeletonCard />
                    <SkeletonCard />
                    <ProfileSkeleton />
                </div>

                {/* AI Insights Panel */}
                <div className="grid grid-cols-1 gap-5">
                    <ActionPanelSkeleton height="h-32" />
                </div>

                {/* AI Prediction Curve */}
                <div className="grid grid-cols-1 gap-5">
                    <ChartSkeleton height="h-72" />
                </div>

                {/* Charts */}
                <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
                    <div className="lg:col-span-3">
                        <ChartSkeleton height="h-96" />
                    </div>
                    <div className="lg:col-span-2">
                        <ChartSkeleton height="h-96" />
                    </div>
                </div>

                {/* Transactions & Add */}
                <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
                    <div className="lg:col-span-2 flex flex-col gap-5">
                        <ActionPanelSkeleton height="h-96" />
                    </div>
                    <div className="lg:col-span-3">
                        <ChartSkeleton height="h-96" />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DashboardSkeleton;
