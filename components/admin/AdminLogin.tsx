
import React, { useState } from 'react';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../../firebase';
import { APP_NAME } from '../../constants';
import { VideoCameraIcon } from '../Icons';

interface AdminLoginProps {
    onLoginSuccess?: () => void;
    onBack?: () => void;
}

const AdminLogin: React.FC<AdminLoginProps> = ({ onLoginSuccess, onBack }) => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        const ADMIN_EMAIL = 'earnmoneyhub432@gmail.com';
        const ADMIN_PASS = 'bilalahma';

        // 1. Check Hardcoded Credentials first
        if (email === ADMIN_EMAIL && password === ADMIN_PASS) {
            try {
                // Try to sign in with these credentials to get a valid Firebase session (needed for Firestore)
                await signInWithEmailAndPassword(auth, email, password);
                if (onLoginSuccess) onLoginSuccess();
            } catch (err: any) {
                // If user not found, create it on the fly so next time it works and we have a session
                // auth/invalid-credential includes both user-not-found and wrong-password in newer APIs
                if (err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') {
                    try {
                        console.log("Admin account credentials invalid or user missing. Attempting to create...");
                        await createUserWithEmailAndPassword(auth, email, password);
                        if (onLoginSuccess) onLoginSuccess();
                    } catch (createErr: any) {
                        if (createErr.code === 'auth/email-already-in-use') {
                             // Crucial Fix: If creating fails because email exists, it means signIn failed because
                             // the password was wrong. This happens if the cloud password != hardcoded password.
                             setError("Password Mismatch: The admin account exists in the database but uses a different password than the one provided here. Please reset the password in Firebase Console.");
                        } else {
                            console.error("Failed to create admin account:", createErr?.message || "Unknown Error");
                            setError("Failed to initialize admin session. Check console for details.");
                        }
                    }
                } else {
                    console.error("Admin Login Error:", err?.message || "Unknown Error");
                    setError(err.message || "Authentication failed");
                }
            } finally {
                setLoading(false);
            }
            return;
        }

        // 2. Fallback for other potential support admins (if any)
        if (email === ADMIN_EMAIL) {
            setError('Invalid password for Super Admin.');
            setLoading(false);
            return;
        }

        // 3. Regular auth attempt for other staff
        try {
            await signInWithEmailAndPassword(auth, email, password);
             setError('Only the super admin can access this panel currently.');
        } catch (err: any) {
            setError('Invalid credentials.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center p-4 relative">
             {/* Background elements are handled by the global AnimatedBackground in App.tsx */}
            <div className="w-full max-w-sm p-8 space-y-6 bg-black/50 backdrop-blur-2xl rounded-3xl shadow-2xl border border-white/10 relative z-10">
                {onBack && (
                    <button onClick={onBack} className="absolute top-4 right-4 text-gray-400 hover:text-white text-xs z-20 bg-white/5 px-2 py-1 rounded backdrop-blur-sm">
                        Back
                    </button>
                )}
                <div className="text-center">
                    <div className="flex items-center justify-center space-x-2 mb-4">
                        <div className="p-2 bg-purple-600/20 rounded-xl">
                            <VideoCameraIcon className="w-8 h-8 text-purple-500"/>
                        </div>
                    </div>
                    <h1 className="text-2xl font-bold text-white mb-1">{APP_NAME}</h1>
                    <h2 className="text-sm font-medium text-purple-300 uppercase tracking-wider">Admin Portal</h2>
                </div>
                <form className="mt-8 space-y-4" onSubmit={handleLogin}>
                    <div className="space-y-3">
                        <div>
                            <label className="sr-only">Email</label>
                            <input
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                type="email"
                                required
                                className="appearance-none relative block w-full px-4 py-3 border border-white/10 bg-black/30 text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent placeholder-gray-500 transition-all"
                                placeholder="Email address"
                            />
                        </div>
                        <div>
                            <label className="sr-only">Password</label>
                            <input
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                type="password"
                                required
                                className="appearance-none relative block w-full px-4 py-3 border border-white/10 bg-black/30 text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent placeholder-gray-500 transition-all"
                                placeholder="Password"
                            />
                        </div>
                    </div>

                    {error && (
                        <div className="text-xs text-red-300 text-center bg-red-900/30 p-2.5 rounded-lg border border-red-500/20">
                            {error}
                        </div>
                    )}

                    <div>
                        <button
                            type="submit"
                            disabled={loading}
                            className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-bold rounded-xl text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 transition-all shadow-lg hover:shadow-purple-500/20 disabled:opacity-50 transform hover:scale-[1.02]"
                        >
                            {loading ? 'Authenticating...' : 'Access Panel'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default AdminLogin;
