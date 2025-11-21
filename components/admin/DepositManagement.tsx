
import React, { useState, useEffect } from 'react';
import { collection, doc, query, orderBy, limit, runTransaction, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase';
import { PurchaseRequest, UserProfile } from '../../types';

const DepositManagement: React.FC = () => {
    const [requests, setRequests] = useState<PurchaseRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [processingId, setProcessingId] = useState<string | null>(null);
    const [processingAction, setProcessingAction] = useState<'approve' | 'reject' | null>(null);

    useEffect(() => {
        const requestsCollection = collection(db, 'purchase_requests');
        const q = query(requestsCollection, orderBy('timestamp', 'desc'), limit(100));

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const list = snapshot.docs.map(doc => {
                const data = doc.data();
                return { 
                    id: doc.id, 
                    ...data,
                    itemType: data.itemType || 'coins',
                    status: data.status || 'pending'
                } as PurchaseRequest;
            });

            // Sort: Pending first, then by date
            list.sort((a, b) => {
                if (a.status === 'pending' && b.status !== 'pending') return -1;
                if (a.status !== 'pending' && b.status === 'pending') return 1;
                return b.timestamp - a.timestamp;
            });

            setRequests(list);
            setLoading(false);
        }, (error) => {
            console.error("Error fetching deposit requests:", error instanceof Error ? error.message : String(error));
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const handleProcessRequest = async (req: PurchaseRequest, action: 'approve' | 'reject') => {
        // Safety check
        if (req.status !== 'pending') return;

        setProcessingId(req.id);
        setProcessingAction(action);

        try {
            await runTransaction(db, async (transaction) => {
                const requestRef = doc(db, 'purchase_requests', req.id);
                const userRef = doc(db, 'users', req.userId);
                
                const requestDoc = await transaction.get(requestRef);
                if (!requestDoc.exists()) throw new Error("Request not found.");
                
                const requestData = requestDoc.data();
                if (requestData.status !== 'pending') {
                    throw new Error("Request already processed.");
                }

                if (action === 'approve') {
                    const userDoc = await transaction.get(userRef);
                    if (!userDoc.exists()) throw new Error(`User ${req.userId} not found.`);
                    
                    const userData = userDoc.data() as UserProfile;
                    const itemType = requestData.itemType || 'coins';
                    const amountToAdd = Number(requestData.amount) || 0;

                    // Logic for VIP vs Coins
                    if (itemType.startsWith('vip')) {
                        const now = Date.now();
                        const currentExpiry = userData.vipExpiry || 0;
                        // Extend existing expiry if valid, else start from now
                        const baseTime = (userData.isVip && currentExpiry > now) ? currentExpiry : now;
                        const duration = itemType === 'vip_monthly' ? 30 * 24 * 3600 * 1000 : 365 * 24 * 3600 * 1000;
                        
                        transaction.update(userRef, { 
                            isVip: true,
                            vipExpiry: baseTime + duration
                        });

                        // Log VIP transaction
                        const newTxRef = doc(collection(db, 'transactions'));
                        transaction.set(newTxRef, {
                            userId: req.userId,
                            type: 'vip_subscription',
                            amount: Number(requestData.price) || 0,
                            timestamp: Date.now(),
                            details: `VIP Approved (${itemType})`
                        });
                    } else {
                        const currentCoins = Number(userData.coins) || 0;
                        transaction.update(userRef, { coins: currentCoins + amountToAdd });

                        // Log Coins transaction
                        const newTxRef = doc(collection(db, 'transactions'));
                        transaction.set(newTxRef, {
                            userId: req.userId,
                            type: 'purchase',
                            amount: amountToAdd,
                            timestamp: Date.now(),
                            details: `Deposit Approved`
                        });
                    }
                }

                // Update request status
                transaction.update(requestRef, { 
                    status: action === 'approve' ? 'approved' : 'rejected',
                    processedTimestamp: Date.now()
                });
            });
        } catch (error: any) {
            console.error("Error processing request:", error);
            alert(`Failed: ${error.message}`);
        } finally {
            setProcessingId(null);
            setProcessingAction(null);
        }
    };

    return (
        <div className="p-4">
            <h2 className="text-3xl font-bold mb-6 text-white flex items-center gap-3">
                Deposit Requests
                {loading && <div className="w-5 h-5 border-2 border-t-purple-500 rounded-full animate-spin"/>}
            </h2>
            <div className="bg-gray-800 rounded-lg shadow-lg overflow-x-auto border border-gray-700 relative z-0">
                <table className="w-full text-sm text-left text-gray-400">
                    <thead className="text-xs text-gray-300 uppercase bg-gray-700/50 border-b border-gray-700">
                        <tr>
                            <th className="px-6 py-3">Date</th>
                            <th className="px-6 py-3">User</th>
                            <th className="px-6 py-3">Item</th>
                            <th className="px-6 py-3">Price</th>
                            <th className="px-6 py-3">Method</th>
                            <th className="px-6 py-3">Status</th>
                            <th className="px-6 py-3">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-700">
                        {requests.length === 0 && !loading ? (
                            <tr><td colSpan={7} className="text-center p-8 text-gray-500">No requests found.</td></tr>
                        ) : requests.map(req => (
                            <tr key={req.id} className={`transition-colors ${req.status === 'pending' ? 'bg-gray-700/20' : 'bg-gray-800'}`}>
                                <td className="px-6 py-4 whitespace-nowrap text-xs">{new Date(req.timestamp).toLocaleString()}</td>
                                <td className="px-6 py-4">
                                    <div className="font-bold text-white">{req.userName}</div>
                                    <div className="text-xs font-mono text-gray-500">{req.userId}</div>
                                </td>
                                <td className="px-6 py-4">
                                    {req.itemType?.startsWith('vip') ? (
                                            <span className="px-2 py-0.5 rounded text-xs font-medium bg-yellow-900/50 text-yellow-300 border border-yellow-700">
                                            VIP
                                            </span>
                                    ) : (
                                        <span className="px-2 py-0.5 rounded text-xs font-medium bg-blue-900/50 text-blue-300 border border-blue-700">
                                            {(Number(req.amount) || 0).toLocaleString()} Coins
                                        </span>
                                    )}
                                </td>
                                <td className="px-6 py-4 font-medium text-green-400">${req.price}</td>
                                <td className="px-6 py-4">
                                    <span className="px-2 py-1 rounded text-xs font-bold uppercase bg-gray-700 text-gray-300">{req.method}</span>
                                    <div className="text-[10px] font-mono text-gray-500 mt-1">{req.transactionId}</div>
                                </td>
                                <td className="px-6 py-4">
                                    {req.status === 'approved' && (
                                        <span className="text-green-400 font-bold text-xs bg-green-900/30 px-2 py-1 rounded border border-green-700/50 shadow-sm flex items-center gap-1 animate-fade-in">
                                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"/></svg>
                                            Approval Successful
                                        </span>
                                    )}
                                    {req.status === 'rejected' && (
                                        <span className="text-red-400 font-bold text-xs bg-red-900/30 px-2 py-1 rounded border border-red-700/50 shadow-sm flex items-center gap-1 animate-fade-in">
                                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/></svg>
                                            Rejected Successfully
                                        </span>
                                    )}
                                    {req.status === 'pending' && (
                                        <span className="text-yellow-400 font-bold text-xs animate-pulse bg-yellow-900/20 px-2 py-1 rounded border border-yellow-700/50">
                                            Pending
                                        </span>
                                    )}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap relative z-10">
                                    <div className="flex space-x-2">
                                        <button 
                                            type="button"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                e.stopPropagation();
                                                handleProcessRequest(req, 'approve');
                                            }}
                                            disabled={req.status !== 'pending' || processingId !== null}
                                            className={`px-4 py-2 rounded text-xs font-bold text-white transition-all shadow-md border border-transparent transform active:scale-95
                                                ${req.status === 'pending' 
                                                    ? 'bg-green-600 hover:bg-green-500 hover:shadow-green-500/30 cursor-pointer pointer-events-auto' 
                                                    : 'bg-gray-700 text-gray-500 opacity-50 cursor-not-allowed'}
                                            `}
                                        >
                                            {processingId === req.id && processingAction === 'approve' ? (
                                                <span className="flex items-center"><div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin mr-1"></div> Processing</span>
                                            ) : 'Approve'}
                                        </button>
                                        <button 
                                            type="button"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                e.stopPropagation();
                                                handleProcessRequest(req, 'reject');
                                            }}
                                            disabled={req.status !== 'pending' || processingId !== null}
                                            className={`px-4 py-2 rounded text-xs font-bold text-white transition-all shadow-md border border-transparent transform active:scale-95
                                                ${req.status === 'pending' 
                                                    ? 'bg-red-600 hover:bg-red-500 hover:shadow-red-500/30 cursor-pointer pointer-events-auto' 
                                                    : 'bg-gray-700 text-gray-500 opacity-50 cursor-not-allowed'}
                                            `}
                                        >
                                            {processingId === req.id && processingAction === 'reject' ? (
                                                <span className="flex items-center"><div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin mr-1"></div> Processing</span>
                                            ) : 'Reject'}
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default DepositManagement;
