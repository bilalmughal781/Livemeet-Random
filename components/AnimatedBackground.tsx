import React from 'react';

const AnimatedBackground: React.FC = () => {
  return (
    <div className="fixed inset-0 w-full h-full -z-10 overflow-hidden bg-[#0f0f1b]">
      {/* Soft Gradient Orbs */}
      <div className="absolute top-[-10%] left-[-10%] w-[70%] h-[70%] bg-purple-900/20 rounded-full mix-blend-screen filter blur-[100px] animate-blob opacity-50"></div>
      <div className="absolute top-[20%] right-[-10%] w-[60%] h-[60%] bg-blue-900/20 rounded-full mix-blend-screen filter blur-[100px] animate-blob animation-delay-2000 opacity-50"></div>
      <div className="absolute bottom-[-20%] left-[20%] w-[60%] h-[60%] bg-pink-900/20 rounded-full mix-blend-screen filter blur-[100px] animate-blob animation-delay-4000 opacity-50"></div>
      <div className="absolute bottom-[10%] right-[-10%] w-[50%] h-[50%] bg-indigo-900/20 rounded-full mix-blend-screen filter blur-[80px] animate-blob animation-delay-6000 opacity-40"></div>
      
      {/* Subtle Texture */}
      <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-[0.03] pointer-events-none"></div>
    </div>
  );
};

export default AnimatedBackground;