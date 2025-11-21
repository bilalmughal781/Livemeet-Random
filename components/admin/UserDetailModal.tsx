
import React, { useState, useEffect } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../../firebase';
import { UserProfile, CallLog, Transaction } from '../../types';
import { XIcon, ChatIcon, MoneyIcon, CoinIcon } from '../Icons';

interface UserDetailModalProps {
    user: UserProfile;
    onClose: () => void;
}

type ActiveTab = 'calls' | 'transactions';

const UserDetailModal: React.FC<UserDetailModalProps> = ({ user, onClose }) => {
    const [activeTab, setActiveTab] = useState<ActiveTab>('calls');
    const [calls, setCalls] = useState<CallLog[]>([]);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const fetchData = async () => {
            if (!user) return;
            setLoading(true);

            try {
                if (activeTab === 'calls') {
                    const callsCollection = collection(db, 'calls');
                    
                    // Fix: Removed orderBy to prevent "Composite Index" errors. Sorting is strictly done client-side.
                    // We fetch calls where the user is EITHER the caller OR the receiver.
                    const q1 = query(callsCollection, where('callerId', '==', user.id));
                    const q2 = query(callsCollection, where('receiverId', '==', user.id));
                    
                    const [snap1, snap2] = await Promise.all([getDocs(q1), getDocs(q2)]);
                    
                    const allCalls = [
                        ...snap1.docs.map(doc => ({ id: doc.id, ...doc.data() } as CallLog)),
                        ...snap2.docs.map(doc => ({ id: doc.id, ...doc.data() } as CallLog))
                    ];
                    
                    // Deduplicate by ID (in case a user calls themselves or overlap logic)
                    const uniqueCallsMap = new Map();
                    allCalls.forEach(call => uniqueCallsMap.set(call.id, call));
                    const uniqueCalls = Array.from(uniqueCallsMap.values());
                    
                    // Sort combined results client-side (Newest first)
                    uniqueCalls.sort((a, b) => b.startTime - a.startTime);
                    
                    setCalls(uniqueCalls as CallLog[]);

                } else if (activeTab === 'transactions') {
                    const transactionsCollection = collection(db, 'transactions');
                    
                    // Fix: Removed orderBy to prevent "Composite Index" errors.
                    const q = query(transactionsCollection, where('userId', '==', user.id));
                    const snapshot = await getDocs(q);
                    
                    const txList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Transaction));
                    
                    // Sort client-side (Newest first)
                    txList.sort((a, b) => b.timestamp - a.timestamp);
                    
                    setTransactions(txList);
                }
            } catch (error) {
                console.error(`Error fetching ${activeTab}:`, error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [user, activeTab]);

    return (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 animate-fade-in" onClick={onClose}>
            <div className="bg-gray-800 rounded-xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden border border-gray-700" onClick={e => e.stopPropagation()}>
                
                {/* Enhanced Header with User Profile Details */}
                <header className="bg-gray-900/80 p-6 border-b border-gray-700 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 backdrop-blur-md">
                    <div className="flex items-center space-x-5">
                        <div className="relative">
                            <img src={user.profilePhotoUrl} alt={user.name} className="w-20 h-20 rounded-full object-cover border-4 border-gray-700 shadow-lg" />
                             {user.isVip && <div className="absolute -top-2 -right-2 bg-yellow-500 text-black text-[10px] font-bold px-2 py-0.5 rounded-full shadow">VIP</div>}
                        </div>
                        <div>
                            <h3 className="text-3xl font-bold text-white flex items-center gap-2">
                                {user.name}
                            </h3>
                            <p className="text-gray-400 font-mono text-xs select-all bg-gray-800 inline-block px-2 py-0.5 rounded mt-1">{user.id}</p>
                            
                            <div className="flex flex-wrap gap-2 mt-3 text-xs font-medium">
                                <span className="bg-gray-700 text-gray-200 px-2 py-1 rounded-md flex items-center">
                                    {user.gender}, {user.age}
                                </span>
                                <span className="bg-gray-700 text-gray-200 px-2 py-1 rounded-md flex items-center">
                                    {user.country}
                                </span>
                                {user.rating > 0 && (
                                    <span className="bg-yellow-900/30 text-yellow-400 border border-yellow-600/30 px-2 py-1 rounded-md flex items-center">
                                        ★ {user.rating.toFixed(1)} ({user.ratingCount})
                                    </span>
                                )}
                                {user.isBlocked ? (
                                     <span className="bg-red-900/30 text-red-400 border border-red-600/30 px-2 py-1 rounded-md">BLOCKED</span>
                                ) : (
                                     <span className="bg-green-900/30 text-green-400 border border-green-600/30 px-2 py-1 rounded-md">ACTIVE</span>
                                )}
                            </div>
                        </div>
                    </div>
                    
                    <div className="flex flex-row sm:flex-col w-full sm:w-auto justify-between sm:justify-end items-end sm:text-right pl-24 sm:pl-0">
                         <div className="mb-2">
                            <div className="text-3xl font-bold text-yellow-400 flex items-center justify-end">
                                <CoinIcon className="w-7 h-7 mr-2" />
                                {user.coins.toLocaleString()}
                            </div>
                            <div className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Total Balance</div>
                        </div>
                        <div className="hidden sm:block space-y-1">
                            <div className="text-xs text-gray-400">Joined: <span className="text-gray-300">{new Date(user.createdAt).toLocaleDateString()}</span></div>
                            <div className="text-xs text-gray-400">Last Seen: <span className="text-gray-300">{new Date(user.lastLogin).toLocaleDateString()}</span></div>
                        </div>
                        
                        <button onClick={onClose} className="absolute top-4 right-4 p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-full transition-colors">
                            <XIcon className="w-6 h-6" />
                        </button>
                    </div>
                </header>
                
                {/* Tabs */}
                <nav className="flex border-b border-gray-700 bg-gray-800/50">
                    <button 
                        onClick={() => setActiveTab('calls')} 
                        className={`flex-1 py-4 text-center text-sm font-semibold border-b-2 transition-all ${activeTab === 'calls' ? 'border-purple-500 text-purple-400 bg-purple-500/5' : 'border-transparent text-gray-400 hover:text-gray-200 hover:bg-gray-700/30'}`}
                    >
                        <div className="flex items-center justify-center space-x-2">
                            <ChatIcon className="w-4 h-4"/>
                            <span>Call History</span>
                        </div>
                    </button>
                    <button 
                        onClick={() => setActiveTab('transactions')} 
                        className={`flex-1 py-4 text-center text-sm font-semibold border-b-2 transition-all ${activeTab === 'transactions' ? 'border-purple-500 text-purple-400 bg-purple-500/5' : 'border-transparent text-gray-400 hover:text-gray-200 hover:bg-gray-700/30'}`}
                    >
                         <div className="flex items-center justify-center space-x-2">
                            <MoneyIcon className="w-4 h-4"/>
                            <span>Transaction History</span>
                        </div>
                    </button>
                </nav>

                {/* Content Area */}
                <main className="flex-grow overflow-y-auto bg-gray-900/20 custom-scrollbar">
                    {loading ? (
                        <div className="flex items-center justify-center h-64">
                            <div className="flex flex-col items-center">
                                <div className="w-10 h-10 border-2 border-t-purple-500 border-gray-600 rounded-full animate-spin mb-2"></div>
                                <span className="text-gray-500 text-sm">Loading data...</span>
                            </div>
                        </div>
                    ) : (
                        <div className="w-full">
                            {activeTab === 'calls' && (
                                <table className="w-full text-sm text-left text-gray-400">
                                    <thead className="text-xs text-gray-300 uppercase bg-gray-700/50 sticky top-0 z-10">
                                        <tr>
                                            <th scope="col" className="px-6 py-3">Start Time</th>
                                            <th scope="col" className="px-6 py-3">Role</th>
                                            <th scope="col" className="px-6 py-3">Partner ID</th>
                                            <th scope="col" className="px-6 py-3">Duration</th>
                                            <th scope="col" className="px-6 py-3">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-800">
                                        {calls.length === 0 ? (
                                            <tr><td colSpan={5} className="px-6 py-12 text-center text-gray-500">No calls found for this user.</td></tr>
                                        ) : (
                                            calls.map(c => (
                                                <tr key={c.id} className="bg-gray-800/30 hover:bg-gray-700/30 transition-colors">
                                                    <td className="px-6 py-4">{new Date(c.startTime).toLocaleString()}</td>
                                                    <td className="px-6 py-4">
                                                        {c.callerId === user.id ? 
                                                            <span className="text-blue-400 font-medium">Caller</span> : 
                                                            <span className="text-pink-400 font-medium">Receiver</span>
                                                        }
                                                    </td>
                                                    <td className="px-6 py-4 font-mono text-xs text-gray-500">
                                                        {c.callerId === user.id ? c.receiverId : c.callerId}
                                                    </td>
                                                    <td className="px-6 py-4 text-white">{c.durationSeconds}s</td>
                                                    <td className="px-6 py-4">
                                                        <span className={`px-2 py-1 rounded-full text-xs ${c.status === 'active' ? 'bg-green-900/50 text-green-400' : 'bg-gray-700 text-gray-400'}`}>
                                                            {c.status}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            )}
                            {activeTab === 'transactions' && (
                                <table className="w-full text-sm text-left text-gray-400">
                                    <thead className="text-xs text-gray-300 uppercase bg-gray-700/50 sticky top-0 z-10">
                                        <tr>
                                            <th scope="col" className="px-6 py-3">Timestamp</th>
                                            <th scope="col" className="px-6 py-3">Type</th>
                                            <th scope="col" className="px-6 py-3">Amount</th>
                                            <th scope="col" className="px-6 py-3">Details</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-800">
                                        {transactions.length === 0 ? (
                                            <tr><td colSpan={4} className="px-6 py-12 text-center text-gray-500">No transactions found.</td></tr>
                                        ) : (
                                            transactions.map(t => (
                                                <tr key={t.id} className="bg-gray-800/30 hover:bg-gray-700/30 transition-colors">
                                                    <td className="px-6 py-4">{new Date(t.timestamp).toLocaleString()}</td>
                                                    <td className="px-6 py-4">
                                                        <span className="capitalize bg-gray-700 px-2 py-0.5 rounded text-xs text-gray-300">
                                                            {t.type.replace(/_/g, ' ')}
                                                        </span>
                                                    </td>
                                                    <td className={`px-6 py-4 font-bold ${t.amount >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                                        {t.amount > 0 ? '+' : ''}{t.amount.toLocaleString()}
                                                    </td>
                                                    <td className="px-6 py-4 text-gray-300">{t.details || '-'}</td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
};

export default UserDetailModal;
