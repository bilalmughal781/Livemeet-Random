import React, { Suspense, useState } from 'react';
import { useAdminAuth } from './hooks/useAdminAuth';

// Lazy load components for better performance
const UserAppComponent = React.lazy(() => import('./components/UserApp'));
const AdminPanelComponent = React.lazy(() => import('./components/admin/AdminPanel'));
const AdminLoginComponent = React.lazy(() => import('./components/admin/AdminLogin'));
const LandingComponent = React.lazy(() => import('./components/Landing'));
const AnimatedBackground = React.lazy(() => import('./components/AnimatedBackground'));

const LoadingSpinner: React.FC = () => (
    <div className="flex items-center justify-center h-screen w-screen bg-transparent">
        <div className="w-16 h-16 border-4 border-t-purple-500 border-purple-900/30 rounded-full animate-spin backdrop-blur-sm"></div>
    </div>
);

const App: React.FC = () => {
    const { user, admin, role, loading } = useAdminAuth();
    // State for hardcoded admin authentication
    const [isHardcodedAdmin, setIsHardcodedAdmin] = useState(false);
    // State for navigation mode
    const [appMode, setAppMode] = useState<'landing' | 'user' | 'admin'>('landing');

    if (loading) {
        return <LoadingSpinner />;
    }

    const renderContent = () => {
        // 1. Priority: Check Hardcoded Admin
        if (isHardcodedAdmin) {
            return <AdminPanelComponent role="superAdmin" onLogout={() => {
                setIsHardcodedAdmin(false);
                setAppMode('landing');
            }} />;
        }

        // 2. Priority: Check Firebase Admin
        if (user && admin && role) {
            return <AdminPanelComponent role={role} onLogout={() => setAppMode('landing')} />;
        }

        // 3. Navigation Logic
        switch (appMode) {
            case 'landing':
                return <LandingComponent onSelectMode={setAppMode} />;
            
            case 'admin':
                return <AdminLoginComponent 
                    onLoginSuccess={() => setIsHardcodedAdmin(true)} 
                    onBack={() => setAppMode('landing')} 
                />;

            case 'user':
                return <UserAppComponent onBack={() => setAppMode('landing')} />;
            
            default:
                return <LandingComponent onSelectMode={setAppMode} />;
        }
    };

    return (
        <Suspense fallback={<LoadingSpinner />}>
            <AnimatedBackground />
            <div className="relative z-0 min-h-screen w-full">
                {renderContent()}
            </div>
        </Suspense>
    );
};

export default App;