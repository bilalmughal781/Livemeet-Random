
import React, { useState } from 'react';
import { UsersIcon, VideoCameraIcon, DashboardIcon } from './Icons';
import { APP_NAME } from '../constants';

interface LandingProps {
    onSelectMode: (mode: 'user' | 'admin') => void;
}

const Landing: React.FC<LandingProps> = ({ onSelectMode }) => {
    // Secret counter for admin access
    const [secretCount, setSecretCount] = useState(0);

    const handleSecretClick = () => {
        setSecretCount(prev => {
            const newCount = prev + 1;
            if (newCount >= 5) {
                onSelectMode('admin');
                return 0;
            }
            return newCount;
        });
    };

    return (
        <div className="min-h-screen flex flex-col items-center justify-center p-4 text-white relative overflow-hidden">
            <div className="z-10 text-center space-y-12 w-full max-w-4xl flex flex-col items-center animate-fade-in-up">
                <div className="space-y-4">
                    <div 
                        onClick={handleSecretClick}
                        className="inline-block p-6 bg-white/5 rounded-3xl backdrop-blur-xl border border-white/10 shadow-2xl ring-1 ring-white/5 cursor-pointer active:scale-95 transition-transform select-none"
                        title="LiveMeet"
                    >
                         <VideoCameraIcon className="w-20 h-20 text-purple-400 drop-shadow-[0_0_15px_rgba(168,85,247,0.5)]" />
                    </div>
                    <h1 className="text-6xl font-extrabold tracking-tight text-white filter drop-shadow-lg">
                        {APP_NAME}
                    </h1>
                    <p className="text-xl text-gray-200 max-w-2xl mx-auto leading-relaxed font-light tracking-wide">
                        Connect with random people around the world. Instant video chat, secure platform, and endless conversations.
                    </p>
                </div>

                <div className="w-full max-w-md flex flex-col items-center space-y-6">
                    {/* User Section - Main CTA */}
                    <button 
                        onClick={() => onSelectMode('user')}
                        className="w-full group relative flex flex-col items-center p-8 bg-black/40 backdrop-blur-md rounded-2xl border border-white/10 transition-all duration-300 hover:scale-105 hover:border-purple-500/50 hover:bg-black/60 hover:shadow-[0_0_30px_rgba(168,85,247,0.2)]"
                    >
                        <div className="p-4 bg-blue-500/20 rounded-full mb-4 group-hover:bg-blue-600 transition-colors duration-300">
                            <UsersIcon className="w-10 h-10 text-blue-300 group-hover:text-white" />
                        </div>
                        <h2 className="text-2xl font-bold text-white mb-2">Start Chatting</h2>
                        <p className="text-gray-400 text-center text-sm group-hover:text-gray-200">
                            Create an account or login to start meeting new people.
                        </p>
                    </button>

                    {/* Admin Login Button - Smaller and less prominent */}
                     <button 
                        onClick={() => onSelectMode('admin')}
                        className="group flex items-center justify-center py-1 px-2 bg-transparent hover:bg-white/5 rounded-md transition-colors duration-200 opacity-40 hover:opacity-100"
                    >
                         <DashboardIcon className="w-3 h-3 text-gray-500 group-hover:text-gray-300 mr-1.5" />
                        <span className="text-gray-500 text-[10px] font-medium group-hover:text-gray-300">Admin Panel</span>
                    </button>
                </div>
            </div>
            
            <div className="absolute bottom-6 text-gray-400/60 text-xs flex flex-col items-center space-y-2 z-10">
                <span>&copy; {new Date().getFullYear()} {APP_NAME}. All rights reserved.</span>
            </div>
        </div>
    );
};

export default Landing;
