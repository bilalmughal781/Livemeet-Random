
import React, { useState, useEffect } from 'react';
import { collection, getDocs, query, where, getCountFromServer } from 'firebase/firestore';
import { db } from '../../firebase';
import { UsersIcon, ChatIcon, MoneyIcon, ReportIcon } from '../Icons';
import { Transaction } from '../../types';

interface Stats {
    totalUsers: number;
    activeUsers: number;
    callsToday: number;
    coinsSpentToday: number;
}

const StatCard: React.FC<{ title: string; value: string | number; icon: React.ReactNode }> = ({ title, value, icon }) => (
    <div className="bg-gray-800 p-6 rounded-lg shadow-lg flex items-center space-x-4 hover:scale-105 hover:shadow-purple-500/20">
        <div className="p-3 bg-purple-600/20 rounded-full">
            {icon}
        </div>
        <div>
            <h4 className="text-sm font-medium text-gray-400">{title}</h4>
            <p className="text-3xl font-bold">{value}</p>
        </div>
    </div>
);


const Dashboard: React.FC = () => {
    const [stats, setStats] = useState<Stats | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const usersCollection = collection(db, 'users');
                const callsCollection = collection(db, 'calls');
                const transactionsCollection = collection(db, 'transactions');
                
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                const todayStartTimestamp = today.getTime();
                const yesterdayTimestamp = Date.now() - 24 * 60 * 60 * 1000;

                const userCountPromise = getCountFromServer(usersCollection);
                const activeUsersPromise = getCountFromServer(query(usersCollection, where('lastLogin', '>', yesterdayTimestamp)));
                const callsTodayPromise = getCountFromServer(query(callsCollection, where('startTime', '>=', todayStartTimestamp)));
                
                // Fix: Removed "where('type', '==', 'call_fee')" from query to avoid composite index error.
                // We will filter this client-side instead.
                const coinsSpentQuery = query(transactionsCollection, 
                    where('timestamp', '>=', todayStartTimestamp)
                );
                const coinsSpentPromise = getDocs(coinsSpentQuery);


                const [userSnapshot, activeUsersSnapshot, callsTodaySnapshot, coinsSpentSnapshot] = await Promise.all([
                    userCountPromise,
                    activeUsersPromise,
                    callsTodayPromise,
                    coinsSpentPromise,
                ]);
                
                const totalCoinsSpent = coinsSpentSnapshot.docs
                    .map(doc => doc.data() as Transaction)
                    .filter(t => t.type === 'call_fee') // Client-side filtering
                    .reduce((sum, t) => sum + Math.abs(t.amount), 0);

                setStats({
                    totalUsers: userSnapshot.data().count,
                    activeUsers: activeUsersSnapshot.data().count,
                    callsToday: callsTodaySnapshot.data().count,
                    coinsSpentToday: totalCoinsSpent,
                });

            } catch (error) {
                console.error("Error fetching dashboard stats:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchStats();
    }, []);

    return (
        <div>
            {loading ? (
                <div className="flex items-center justify-center h-64">
                    <div className="w-8 h-8 border-2 border-t-purple-500 border-gray-600 rounded-full animate-spin"></div>
                </div>
            ) : stats ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    <StatCard title="Total Users" value={stats.totalUsers.toLocaleString()} icon={<UsersIcon className="w-7 h-7 text-purple-400" />} />
                    <StatCard title="Active Users (24h)" value={stats.activeUsers.toLocaleString()} icon={<UsersIcon className="w-7 h-7 text-purple-400" />} />
                    <StatCard title="Calls Today" value={stats.callsToday.toLocaleString()} icon={<ChatIcon className="w-7 h-7 text-purple-400" />} />
                    <StatCard title="Coins Spent Today" value={stats.coinsSpentToday.toLocaleString()} icon={<MoneyIcon className="w-7 h-7 text-purple-400" />} />
                </div>
            ) : (
                <p className="text-center text-gray-400">Could not load statistics.</p>
            )}
            
            {/* You can add charts or recent activity feeds here */}
        </div>
    );
};

export default Dashboard;
