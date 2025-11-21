import React, { useState, useEffect, useCallback } from 'react';
import { collection, getDocs, query, orderBy } from 'firebase/firestore';
import { db } from '../../firebase';
import { LikeEvent } from '../../types';

const LikeHistory: React.FC = () => {
    const [likes, setLikes] = useState<LikeEvent[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchLikes = useCallback(async () => {
        setLoading(true);
        try {
            const likesCollection = collection(db, 'likes');
            const q = query(likesCollection, orderBy('timestamp', 'desc'));
            const likesSnapshot = await getDocs(q);
            const likesList = likesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as LikeEvent));
            setLikes(likesList);
        } catch (error) {
            console.error("Error fetching likes:", error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchLikes();
    }, [fetchLikes]);

    return (
        <div>
            <h2 className="text-3xl font-bold mb-6">Like History</h2>
            <div className="bg-gray-800 rounded-lg shadow overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left text-gray-400">
                        <thead className="text-xs text-gray-300 uppercase bg-gray-700/50">
                            <tr>
                                <th scope="col" className="px-6 py-3">Date</th>
                                <th scope="col" className="px-6 py-3">Liker ID</th>
                                <th scope="col" className="px-6 py-3">Liked User ID</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan={3} className="text-center p-4">Loading like history...</td></tr>
                            ) : likes.length === 0 ? (
                                <tr><td colSpan={3} className="text-center p-4">No likes have been recorded yet.</td></tr>
                            ) : likes.map(like => (
                                <tr key={like.id} className="border-b bg-gray-800 border-gray-700 hover:bg-gray-700/50">
                                    <td className="px-6 py-4">{new Date(like.timestamp).toLocaleString()}</td>
                                    <td className="px-6 py-4 text-xs font-mono">{like.likerId}</td>
                                    <td className="px-6 py-4 text-xs font-mono">{like.likedUserId}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default LikeHistory;
