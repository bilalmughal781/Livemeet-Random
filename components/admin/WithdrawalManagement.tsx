
import React, { useState, useEffect, useCallback } from 'react';
import { collection, getDocs, doc, query, where, runTransaction } from 'firebase/firestore';
import { db } from '../../firebase';
import { Withdrawal } from '../../types';

const WithdrawalManagement: React.FC = () => {
    const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
    const [loading, setLoading] = useState(true);
    const [processingId, setProcessingId] = useState<string | null>(null);

    const fetchWithdrawals = useCallback(async () => {
        setLoading(true);
        try {
            const withdrawalsCollection = collection(db, 'withdrawals');
            const q = query(withdrawalsCollection, where('status', '==', 'pending'));
            const snapshot = await getDocs(q);
            const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Withdrawal));
            
            // Client-side sort: Oldest requests first (FIFO)
            list.sort((a, b) => a.requestTimestamp - b.requestTimestamp);
            setWithdrawals(list);
        } catch (error) {
            console.error("Error fetching withdrawals:", error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchWithdrawals();
    }, [fetchWithdrawals]);
    
    const handleUpdateRequest = async (id: string, status: 'approved' | 'rejected') => {
        if(!window.confirm(`Are you sure you want to ${status} this request?`)) return;

        setProcessingId(id);
        try {
            await runTransaction(db, async (transaction) => {
                const withdrawalRef = doc(db, 'withdrawals', id);
                
                // 1. Read Withdrawal Document First
                const withdrawalDoc = await transaction.get(withdrawalRef);
                if (!withdrawalDoc.exists()) throw new Error("Withdrawal request not found.");
                
                const withdrawalData = withdrawalDoc.data() as Withdrawal;
                if (withdrawalData.status !== 'pending') {
                    throw new Error("Request already processed.");
                }

                const userRef = doc(db, 'users', withdrawalData.userId);
                
                // 2. Read User Document (Required if rejected to process refund)
                let userDoc;
                if (status === 'rejected') {
                    userDoc = await transaction.get(userRef);
                }

                // 3. Perform Writes
                transaction.update(withdrawalRef, { status, processedTimestamp: Date.now() });
                
                // If rejected, refund the coins to the user
                if (status === 'rejected' && userDoc && userDoc.exists()) {
                    const userData = userDoc.data();
                    const currentCoins = userData.coins || 0;
                    const newBalance = currentCoins + withdrawalData.amount;
                    
                    transaction.update(userRef, { coins: newBalance });

                    // Create a refund transaction record
                    const newTransactionRef = doc(collection(db, 'transactions'));
                    transaction.set(newTransactionRef, {
                        userId: withdrawalData.userId,
                        type: 'admin_add', 
                        amount: withdrawalData.amount,
                        timestamp: Date.now(),
                        details: `Refund for rejected withdrawal ID: ${id}`
                    });
                }
            });

            alert(`Request ${status} successfully.`);
            fetchWithdrawals(); // Refresh list
        } catch (error: any) {
            console.error("Error updating withdrawal request:", error);
            alert(`Failed: ${error.message}`);
        } finally {
            setProcessingId(null);
        }
    };

    return (
        <div>
            <h2 className="text-3xl font-bold mb-6">Withdrawal Requests</h2>
            <div className="bg-gray-800 rounded-lg shadow overflow-hidden border border-gray-700">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left text-gray-400">
                        <thead className="text-xs text-gray-300 uppercase bg-gray-700/50">
                            <tr>
                                <th className="px-6 py-3">Date</th>
                                <th className="px-6 py-3">User ID</th>
                                <th className="px-6 py-3">Amount</th>
                                <th className="px-6 py-3">Method</th>
                                <th className="px-6 py-3">Details</th>
                                <th className="px-6 py-3">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan={6} className="text-center p-4">Loading requests...</td></tr>
                            ) : withdrawals.length === 0 ? (
                                <tr><td colSpan={6} className="text-center p-4">No pending withdrawal requests.</td></tr>
                            ) : withdrawals.map(w => (
                                <tr key={w.id} className="border-b bg-gray-800 border-gray-700 hover:bg-gray-700/50">
                                    <td className="px-6 py-4">{new Date(w.requestTimestamp).toLocaleString()}</td>
                                    <td className="px-6 py-4 text-xs font-mono">{w.userId}</td>
                                    <td className="px-6 py-4 font-bold text-white">${w.amount.toFixed(2)}</td>
                                    <td className="px-6 py-4">{w.method}</td>
                                    <td className="px-6 py-4">{w.accountDetails}</td>
                                    <td className="px-6 py-4 space-x-2">
                                        <button 
                                            onClick={() => handleUpdateRequest(w.id, 'approved')} 
                                            disabled={processingId !== null}
                                            className="px-3 py-1.5 bg-green-600 hover:bg-green-700 rounded text-xs font-bold text-white disabled:opacity-50 transition-all shadow-sm"
                                        >
                                            {processingId === w.id ? '...' : 'Approve'}
                                        </button>
                                        <button 
                                            onClick={() => handleUpdateRequest(w.id, 'rejected')} 
                                            disabled={processingId !== null}
                                            className="px-3 py-1.5 bg-red-600 hover:bg-red-700 rounded text-xs font-bold text-white disabled:opacity-50 transition-all shadow-sm"
                                        >
                                            {processingId === w.id ? '...' : 'Reject'}
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default WithdrawalManagement;
