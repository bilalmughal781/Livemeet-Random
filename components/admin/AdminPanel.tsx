
import React, { useState, useEffect } from 'react';
import { signOut } from 'firebase/auth';
import { auth } from '../../firebase';
import { APP_NAME } from '../../constants';
import { LogoutIcon, UsersIcon, SettingsIcon, VideoCameraIcon, DashboardIcon, ChatIcon, HeartIcon, MenuIcon, MoneyIcon, DocumentTextIcon } from '../Icons';
import { AdminRole } from '../../hooks/useAdminAuth';

// Lazy load admin components
const Dashboard = React.lazy(() => import('./Dashboard'));
const UserManagement = React.lazy(() => import('./UserManagement'));
const CallManagement = React.lazy(() => import('./CallManagement'));
const SettingsManagement = React.lazy(() => import('./SettingsManagement'));
const LikeHistory = React.lazy(() => import('./LikeHistory'));
const WithdrawalManagement = React.lazy(() => import('./WithdrawalManagement'));
const DepositManagement = React.lazy(() => import('./DepositManagement'));


type AdminView = 'dashboard' | 'users' | 'calls' | 'settings' | 'likeHistory' | 'withdrawals' | 'deposits';

const VIEW_TITLES: Record<AdminView, string> = {
    dashboard: 'Dashboard',
    users: 'User Management',
    calls: 'Call Management',
    likeHistory: 'Like History',
    settings: 'Economy Settings',
    withdrawals: 'Withdrawal Requests',
    deposits: 'Deposit Requests',
};

const PERMISSIONS: Record<AdminRole, AdminView[]> = {
    superAdmin: ['dashboard', 'users', 'calls', 'likeHistory', 'withdrawals', 'deposits', 'settings'],
    support: ['users', 'calls', 'deposits'],
};

const AdminPanel: React.FC<{ role: AdminRole; onLogout?: () => void }> = ({ role, onLogout }) => {
    const availableViews = PERMISSIONS[role];
    const defaultView = availableViews[0];
    const [view, setView] = useState<AdminView>(defaultView);
    const [isSidebarOpen, setSidebarOpen] = useState(false);

    useEffect(() => {
        if (!availableViews.includes(view)) {
            setView(defaultView);
        }
    }, [view, availableViews, defaultView]);

    const handleLogout = async () => {
        if (window.confirm('Are you sure you want to logout?')) {
            try {
                // Always attempt to sign out from Firebase to ensure session is cleared
                await signOut(auth);
                
                if (onLogout) {
                    onLogout();
                }
            } catch (error) {
                console.error("Logout error:", error);
                // Even if firebase fails (e.g. network), try to reset local app state
                if (onLogout) onLogout();
            }
        }
    };

    const NavButton: React.FC<{
        targetView: AdminView;
        label: string;
        icon: React.ReactNode;
    }> = ({ targetView, label, icon }) => (
        <button
            onClick={() => {
                setView(targetView);
                setSidebarOpen(false); // Close sidebar on mobile after navigation
            }}
            className={`w-full text-left flex items-center space-x-4 px-4 py-3 rounded-lg text-base font-medium transition-colors duration-200 ${
                view === targetView ? 'bg-purple-600 text-white shadow-lg' : 'text-gray-300 hover:bg-gray-700/50 hover:text-white'
            }`}
        >
            {icon}
            <span>{label}</span>
        </button>
    );

    const renderContent = () => {
        if (!availableViews.includes(view)) {
            return null;
        }
        switch (view) {
            case 'dashboard': return <Dashboard />;
            case 'users': return <UserManagement />;
            case 'calls': return <CallManagement />;
            case 'settings': return <SettingsManagement />;
            case 'likeHistory': return <LikeHistory />;
            case 'withdrawals': return <WithdrawalManagement />;
            case 'deposits': return <DepositManagement />;
            default: return <Dashboard />;
        }
    };

    return (
        <div className="flex h-screen bg-gray-900 text-gray-200 font-sans overflow-hidden">
            {/* Overlay for mobile */}
            <div
                className={`fixed inset-0 bg-black/60 z-30 md:hidden transition-opacity duration-300 ${isSidebarOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
                onClick={() => setSidebarOpen(false)}
            ></div>

            {/* Sidebar */}
            <aside
                className={`fixed top-0 left-0 h-full w-64 bg-gray-800 flex flex-col z-40 transform transition-transform duration-300 ease-in-out shadow-2xl md:relative md:translate-x-0 md:shadow-none ${
                    isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
                }`}
            >
                {/* Header */}
                <div className="p-6 flex items-center space-x-3 border-b border-gray-700 flex-shrink-0">
                    <div className="p-2 bg-purple-600/20 rounded-lg">
                        <VideoCameraIcon className="w-6 h-6 text-purple-500"/>
                    </div>
                    <span className="text-lg font-bold tracking-wide">{APP_NAME} <span className="text-purple-400 text-xs align-top">Admin</span></span>
                </div>

                {/* Scrollable Navigation */}
                <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1 custom-scrollbar">
                    {availableViews.includes('dashboard') && <NavButton targetView="dashboard" label="Dashboard" icon={<DashboardIcon className="w-5 h-5"/>} />}
                    {availableViews.includes('users') && <NavButton targetView="users" label="Users" icon={<UsersIcon className="w-5 h-5"/>} />}
                    {availableViews.includes('calls') && <NavButton targetView="calls" label="Calls" icon={<ChatIcon className="w-5 h-5"/>} />}
                    {availableViews.includes('likeHistory') && <NavButton targetView="likeHistory" label="Likes" icon={<HeartIcon className="w-5 h-5"/>} />}
                    {availableViews.includes('deposits') && <NavButton targetView="deposits" label="Deposits" icon={<DocumentTextIcon className="w-5 h-5"/>} />}
                    {availableViews.includes('withdrawals') && <NavButton targetView="withdrawals" label="Withdrawals" icon={<MoneyIcon className="w-5 h-5"/>} />}
                    {availableViews.includes('settings') && <NavButton targetView="settings" label="Settings" icon={<SettingsIcon className="w-5 h-5"/>} />}
                </nav>
                
                {/* Footer / Logout */}
                <div className="p-4 border-t border-gray-700 flex-shrink-0 bg-gray-800">
                     <button 
                        onClick={handleLogout} 
                        className="w-full flex items-center justify-center space-x-2 px-4 py-3 rounded-lg text-base font-medium text-red-400 bg-red-900/10 hover:bg-red-600 hover:text-white transition-all duration-200 border border-red-900/30 hover:border-red-500 group"
                    >
                        <LogoutIcon className="w-5 h-5 group-hover:scale-110 transition-transform" />
                        <span>Logout</span>
                    </button>
                    <div className="mt-2 text-center text-[10px] text-gray-600 font-mono">
                        Role: {role}
                    </div>
                </div>
            </aside>

             {/* Main Content */}
            <div className="flex-1 flex flex-col overflow-hidden bg-gray-900 relative">
                <header className="flex-shrink-0 bg-gray-800/80 backdrop-blur-md border-b border-gray-700/50 z-20">
                    <div className="flex items-center justify-between h-16 px-4 sm:px-6">
                        <button
                            className="md:hidden p-2 -ml-2 text-gray-400 hover:text-white rounded-md focus:outline-none focus:ring-2 focus:ring-inset focus:ring-purple-500"
                            onClick={() => setSidebarOpen(true)}
                            aria-label="Open sidebar"
                        >
                            <MenuIcon className="w-6 h-6" />
                        </button>
                        <h1 className="text-xl font-bold text-white tracking-tight">
                           {VIEW_TITLES[view]}
                        </h1>
                        <div className="flex items-center space-x-4">
                            {/* Mobile Logout (Visible in Header) */}
                            <button 
                                onClick={handleLogout} 
                                className="md:hidden p-2 text-gray-400 hover:text-red-400 transition-colors"
                                title="Logout"
                            >
                                <LogoutIcon className="w-6 h-6" />
                            </button>
                            {/* Desktop Profile/Indicator */}
                            <div className="hidden md:block w-8 h-8 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-full shadow-inner border border-white/10"></div>
                        </div>
                    </div>
                </header>
                
                <main className="flex-1 p-4 sm:p-6 overflow-y-auto custom-scrollbar">
                    <React.Suspense fallback={
                        <div className="flex items-center justify-center h-full">
                            <div className="w-10 h-10 border-2 border-t-purple-500 border-gray-600 rounded-full animate-spin"></div>
                        </div>
                    }>
                        {renderContent()}
                    </React.Suspense>
                </main>
            </div>
        </div>
    );
};

export default AdminPanel;
