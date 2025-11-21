
import React, { useState, useEffect, useCallback, lazy } from 'react';
import { collection, getDocs, doc, updateDoc, query, orderBy, runTransaction } from 'firebase/firestore';
import { db } from '../../firebase';
import { UserProfile } from '../../types';
import { CoinIcon, DocumentTextIcon } from '../Icons';
import { COUNTRIES } from '../../constants';

const UserDetailModal = lazy(() => import('./UserDetailModal'));

const UserManagement: React.FC = () => {
    const [users, setUsers] = useState<UserProfile[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);

    // Filter States
    const [filterStatus, setFilterStatus] = useState<'All' | 'Blocked' | 'Active'>('All');
    const [filterVip, setFilterVip] = useState<'All' | 'VIP' | 'Regular'>('All');
    const [filterCountry, setFilterCountry] = useState<string>('All');

    const fetchUsers = useCallback(async () => {
        setLoading(true);
        try {
            const usersCollection = collection(db, 'users');
            // Default ordering by newest users
            const q = query(usersCollection, orderBy('createdAt', 'desc'));
            const usersSnapshot = await getDocs(q);
            const usersList = usersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as UserProfile));
            setUsers(usersList);
        } catch (error) {
            console.error("Error fetching users:", error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchUsers();
    }, [fetchUsers]);

    const handleUpdateUser = async (userId: string, data: Partial<UserProfile>) => {
        try {
            const userDocRef = doc(db, 'users', userId);
            await updateDoc(userDocRef, data);
            // Refresh local state to show changes instantly
            setUsers(prevUsers => prevUsers.map(u => u.id === userId ? { ...u, ...data } : u));
        } catch (error) {
            console.error("Error updating user:", error);
            alert("Failed to update user.");
        }
    };

    const handleCoinChange = async (userId: string) => {
        const amountStr = prompt("Enter amount to add (positive) or deduct (negative):");
        if (amountStr) {
            const amount = parseInt(amountStr, 10);
            if (!isNaN(amount) && amount !== 0) {
                try {
                    await runTransaction(db, async (transaction) => {
                        const userRef = doc(db, 'users', userId);
                        const userDoc = await transaction.get(userRef);
                        
                        if (!userDoc.exists()) {
                            throw new Error("User does not exist!");
                        }
                        
                        const userData = userDoc.data() as UserProfile;
                        const currentCoins = userData.coins || 0;
                        const newBalance = currentCoins + amount;

                        transaction.update(userRef, { coins: newBalance });

                        const newTransactionRef = doc(collection(db, 'transactions'));
                        transaction.set(newTransactionRef, {
                            userId,
                            type: amount > 0 ? 'admin_add' : 'admin_deduct',
                            amount: amount,
                            timestamp: Date.now(),
                            details: 'Admin manual adjustment'
                        });
                    });

                    setUsers(prevUsers => prevUsers.map(u => {
                        if (u.id === userId) {
                            return { ...u, coins: u.coins + amount };
                        }
                        return u;
                    }));

                    alert(`Successfully ${amount > 0 ? 'added' : 'deducted'} ${Math.abs(amount)} coins.`);
                } catch (error) {
                    console.error("Error adjusting coins:", error);
                    alert("Failed to adjust coins.");
                }
            } else {
                alert("Invalid amount.");
            }
        }
    };

    const filteredUsers = users.filter(user => {
        const matchesSearch = user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.id.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesStatus = filterStatus === 'All' ? true : (filterStatus === 'Blocked' ? user.isBlocked : !user.isBlocked);
        const matchesVip = filterVip === 'All' ? true : (filterVip === 'VIP' ? user.isVip : !user.isVip);
        const matchesCountry = filterCountry === 'All' ? true : user.country === filterCountry;

        return matchesSearch && matchesStatus && matchesVip && matchesCountry;
    });

    return (
        <div>
            <div className="mb-6 space-y-4">
                <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
                     <input
                        type="text"
                        placeholder="Search by name or ID..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full sm:max-w-md p-2.5 bg-gray-700 text-white rounded-md border border-gray-600 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 placeholder-gray-400"
                    />
                    <div className="flex items-center text-xs text-gray-400">
                        Showing {filteredUsers.length} of {users.length} users
                    </div>
                </div>
                
                <div className="flex flex-wrap gap-4 bg-gray-800 p-4 rounded-lg border border-gray-700 items-center">
                    <span className="text-sm font-bold text-gray-300 mr-2 flex items-center">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                        </svg>
                        Filters:
                    </span>
                    
                    <select
                        value={filterStatus}
                        onChange={(e) => setFilterStatus(e.target.value as any)}
                        className="bg-gray-700 text-white rounded-md px-3 py-2 border border-gray-600 focus:ring-2 focus:ring-purple-500 focus:outline-none hover:bg-gray-600 transition-colors cursor-pointer"
                    >
                        <option value="All">All Status</option>
                        <option value="Active">Active</option>
                        <option value="Blocked">Blocked</option>
                    </select>

                    <select
                        value={filterVip}
                        onChange={(e) => setFilterVip(e.target.value as any)}
                        className="bg-gray-700 text-white rounded-md px-3 py-2 border border-gray-600 focus:ring-2 focus:ring-purple-500 focus:outline-none hover:bg-gray-600 transition-colors cursor-pointer"
                    >
                        <option value="All">All VIP</option>
                        <option value="VIP">VIP</option>
                        <option value="Regular">Regular</option>
                    </select>

                    <select
                        value={filterCountry}
                        onChange={(e) => setFilterCountry(e.target.value)}
                        className="bg-gray-700 text-white rounded-md px-3 py-2 border border-gray-600 focus:ring-2 focus:ring-purple-500 focus:outline-none hover:bg-gray-600 transition-colors cursor-pointer"
                    >
                        <option value="All">All Countries</option>
                        {COUNTRIES.map((country) => (
                            <option key={country} value={country}>{country}</option>
                        ))}
                    </select>
                </div>
            </div>

            <div className="bg-gray-800 rounded-lg shadow-lg overflow-hidden border border-gray-700">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left text-gray-400">
                        <thead className="text-xs text-gray-300 uppercase bg-gray-700/50 border-b border-gray-700">
                            <tr>
                                <th scope="col" className="px-6 py-3">User</th>
                                <th scope="col" className="px-6 py-3">Coins</th>
                                <th scope="col" className="px-6 py-3">Status</th>
                                <th scope="col" className="px-6 py-3 text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-700">
                            {loading ? (
                                <tr><td colSpan={4} className="text-center p-8">Loading users...</td></tr>
                            ) : filteredUsers.length === 0 ? (
                                <tr><td colSpan={4} className="text-center p-8">No users found matching filters.</td></tr>
                            ) : filteredUsers.map(user => (
                                <tr 
                                    key={user.id} 
                                    onClick={() => setSelectedUser(user)}
                                    className="bg-gray-800 hover:bg-gray-700/50 cursor-pointer transition-colors"
                                >
                                    <td className="px-6 py-4 font-medium text-white whitespace-nowrap flex items-center">
                                        <img src={user.profilePhotoUrl} alt={user.name} className="w-10 h-10 rounded-full object-cover mr-4 border border-gray-600"/>
                                        <div>
                                            <div className="font-bold">{user.name} <span className="text-xs text-gray-500 font-normal">({user.age}, {user.gender})</span></div>
                                            <div className="text-xs text-gray-400 font-mono">{user.country}</div>
                                            <div className="text-[10px] text-gray-500 font-mono">{user.id}</div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center font-bold text-gray-200">
                                            <CoinIcon className="w-4 h-4 text-yellow-400 mr-1.5"/>
                                            {user.coins.toLocaleString()}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-2">
                                            {user.isBlocked && <span className="text-xs font-bold inline-block py-0.5 px-2 rounded border border-red-800 text-red-300 bg-red-900/30">Blocked</span>}
                                            {user.isVip && <span className="text-xs font-bold inline-block py-0.5 px-2 rounded border border-yellow-600 text-yellow-300 bg-yellow-900/30">VIP</span>}
                                            {!user.isBlocked && !user.isVip && <span className="text-xs font-bold inline-block py-0.5 px-2 rounded border border-gray-600 text-gray-400 bg-gray-700/30">Regular</span>}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 space-x-2 text-center whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                                        <button onClick={(e) => { e.stopPropagation(); setSelectedUser(user); }} className="px-3 py-1.5 text-xs font-semibold rounded-md inline-flex items-center bg-gray-700 hover:bg-blue-600 text-gray-300 hover:text-white transition-colors shadow-sm">
                                            <DocumentTextIcon className="w-3.5 h-3.5 mr-1"/> Details
                                        </button>
                                        <button onClick={(e) => { e.stopPropagation(); handleCoinChange(user.id); }} className="px-3 py-1.5 text-xs font-semibold rounded-md bg-gray-700 hover:bg-purple-600 text-gray-300 hover:text-white transition-colors shadow-sm">Add Coins</button>
                                        <button onClick={(e) => { e.stopPropagation(); handleUpdateUser(user.id, { isVip: !user.isVip }); }} className={`px-3 py-1.5 text-xs font-semibold rounded-md bg-gray-700 ${user.isVip ? 'hover:bg-yellow-700' : 'hover:bg-yellow-600'} text-gray-300 hover:text-white transition-colors shadow-sm`}>{user.isVip ? 'UnVIP' : 'Make VIP'}</button>
                                        <button onClick={(e) => { e.stopPropagation(); handleUpdateUser(user.id, { isBlocked: !user.isBlocked }); }} className={`px-3 py-1.5 text-xs font-semibold rounded-md bg-gray-700 ${user.isBlocked ? 'hover:bg-green-600' : 'hover:bg-red-600'} text-gray-300 hover:text-white transition-colors shadow-sm`}>{user.isBlocked ? 'Unblock' : 'Block'}</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
            {selectedUser && (
                <React.Suspense fallback={<div className="fixed inset-0 bg-black/50 z-50" />}>
                     <UserDetailModal user={selectedUser} onClose={() => setSelectedUser(null)} />
                </React.Suspense>
            )}
        </div>
    );
};

export default UserManagement;
