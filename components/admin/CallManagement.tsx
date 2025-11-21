import React, { useState, useEffect, useCallback } from 'react';
import { collection, getDocs, doc, updateDoc, query, orderBy } from 'firebase/firestore';
import { db } from '../../firebase';
import { CallLog } from '../../types';

const CallManagement: React.FC = () => {
    const [calls, setCalls] = useState<CallLog[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchCalls = useCallback(async () => {
        setLoading(true);
        try {
            const callsCollection = collection(db, 'calls');
            const q = query(callsCollection, orderBy('startTime', 'desc'));
            const callsSnapshot = await getDocs(q);
            const callsList = callsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CallLog));
            setCalls(callsList);
        } catch (error) {
            console.error("Error fetching calls:", error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchCalls();
    }, [fetchCalls]);
    
    const handleEndCall = async (callId: string) => {
        if(window.confirm("Are you sure you want to forcibly end this call?")) {
            try {
                const callDocRef = doc(db, 'calls', callId);
                await updateDoc(callDocRef, { status: 'ended', endTime: Date.now() });
                fetchCalls(); // Refresh the list
            } catch (error) {
                console.error("Error ending call:", error);
                alert("Failed to end call.");
            }
        }
    };

    return (
        <div>
            <div className="bg-gray-800 rounded-lg shadow-lg overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left text-gray-400">
                        <thead className="text-xs text-gray-300 uppercase bg-gray-700/50">
                            <tr>
                                <th scope="col" className="px-6 py-3">Call ID</th>
                                <th scope="col" className="px-6 py-3">Participants</th>
                                <th scope="col" className="px-6 py-3">Start Time</th>
                                <th scope="col" className="px-6 py-3">Duration (s)</th>
                                <th scope="col" className="px-6 py-3">Status</th>
                                <th scope="col" className="px-6 py-3">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan={6} className="text-center p-8">Loading call logs...</td></tr>
                            ) : calls.map(call => (
                                <tr key={call.id} className="border-b bg-gray-800 border-gray-700 hover:bg-gray-700/50">
                                    <td className="px-6 py-4 text-xs font-mono">{call.id}</td>
                                    <td className="px-6 py-4 text-xs font-mono">
                                        <div>Caller: {call.callerId}</div>
                                        <div>Receiver: {call.receiverId}</div>
                                    </td>
                                    <td className="px-6 py-4">{new Date(call.startTime).toLocaleString()}</td>
                                    <td className="px-6 py-4">{call.durationSeconds}</td>
                                    <td className="px-6 py-4">
                                        <span className={`capitalize px-2 py-1 text-xs rounded-full ${call.status === 'active' ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-300'}`}>
                                            {call.status}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        {call.status === 'active' && (
                                            <button onClick={() => handleEndCall(call.id)} className="px-3 py-1.5 text-xs font-semibold rounded-md bg-red-600 hover:bg-red-700 text-white">End Call</button>
                                        )}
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

export default CallManagement;