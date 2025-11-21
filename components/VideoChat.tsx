
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { UserProfile, ChatMessage, AppSettings } from '../types';
import { getIcebreaker } from '../services/geminiService';
import { NextIcon, HeartIcon, ReportIcon, AiSparklesIcon, SendIcon, VideoCameraIcon, VideoCameraSlashIcon, StarIcon, CoinIcon, MicrophoneIcon, MicrophoneSlashIcon, ArrowsRightLeftIcon, SpeakerWaveIcon, SpeakerXMarkIcon } from './Icons';
import { collection, addDoc, doc, runTransaction, getDoc, onSnapshot, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';


interface VideoChatProps {
  currentUser: UserProfile;
  setUser: React.Dispatch<React.SetStateAction<UserProfile | null>>;
  partner: UserProfile;
  onEndChat: () => void;
}

const VideoChatComponent: React.FC<VideoChatProps> = ({ currentUser, setUser, partner, onEndChat }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLiked, setIsLiked] = useState(false);
  const [isCameraOn, setIsCameraOn] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerMuted, setIsSpeakerMuted] = useState(false);
  const [isMirrored, setIsMirrored] = useState(true);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [rating, setRating] = useState(0);
  const [callCost, setCallCost] = useState<number>(0);
  const [duration, setDuration] = useState(0);
  const [callDocId, setCallDocId] = useState<string | null>(null);

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const deductionTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const durationTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // 1. Start Call Logging
  useEffect(() => {
    if (currentUser.id.startsWith('user-')) return;

    const startCallLog = async () => {
        try {
            const callRef = await addDoc(collection(db, 'calls'), {
                callerId: currentUser.id,
                receiverId: partner.id,
                startTime: Date.now(),
                status: 'active',
                durationSeconds: 0,
                cost: 0
            });
            setCallDocId(callRef.id);
        } catch (error: any) {
            console.error("Error starting call log:", error?.message || "Unknown error");
        }
    };

    startCallLog();
  }, [currentUser.id, partner.id]);

  // 2. Fetch Call Cost
  useEffect(() => {
      const fetchSettings = async () => {
          try {
              const settingsRef = doc(db, 'settings', 'appConfig');
              const snapshot = await getDoc(settingsRef);
              if (snapshot.exists()) {
                  const settings = snapshot.data() as AppSettings;
                  setCallCost(typeof settings.callRatePerMinute === 'number' ? settings.callRatePerMinute : 50);
              } else {
                  setCallCost(50);
              }
          } catch (error: any) {
              console.error("Error fetching settings:", error?.message || "Unknown error");
              setCallCost(50);
          }
      };
      fetchSettings();
  }, []);

  // 3. Coin Deduction Logic
  useEffect(() => {
    // Don't start deduction if cost is 0 or unset
    if (callCost <= 0) return;

    const handleDeduction = async () => {
        // Mock user logic
        if (currentUser.id.startsWith('user-')) {
            if (currentUser.coins < callCost) {
                alert("Insufficient coins!");
                handleEndClick();
                return;
            }
            setUser(prev => prev ? ({ ...prev, coins: prev.coins - callCost }) : null);
            return;
        }

        // Real user logic: Transaction ensures atomic update
        try {
            await runTransaction(db, async (transaction) => {
                const userRef = doc(db, 'users', currentUser.id);
                const userDoc = await transaction.get(userRef);
                
                if (!userDoc.exists()) throw new Error("User not found");

                const data = userDoc.data();
                const currentCoins = data.coins || 0;

                if (currentCoins < callCost) {
                    throw new Error("INSUFFICIENT_FUNDS");
                }

                const newBalance = currentCoins - callCost;
                
                // Write new balance
                transaction.update(userRef, { coins: newBalance });

                // Write transaction record
                const newTxRef = doc(collection(db, 'transactions'));
                transaction.set(newTxRef, {
                    userId: currentUser.id,
                    type: 'call_fee',
                    amount: -callCost,
                    timestamp: Date.now(),
                    details: 'Video Call Charge (1 min)'
                });
            });
            
            // Update local state immediately for real-time feedback
            setUser(prev => prev ? ({ ...prev, coins: prev.coins - callCost }) : null);
            
        } catch (error: any) {
            const errMsg = error instanceof Error ? error.message : String(error);
            console.error("Deduction failed:", errMsg);
            if (errMsg === "INSUFFICIENT_FUNDS") {
                alert("You do not have enough coins to make a call. Please purchase coins.");
                handleEndClick();
            }
        }
    };

    // Initial delay to allow connection, then interval
    const initialDelay = setTimeout(() => handleDeduction(), 3000);
    deductionTimerRef.current = setInterval(handleDeduction, 60000);

    return () => {
        clearTimeout(initialDelay);
        if (deductionTimerRef.current) clearInterval(deductionTimerRef.current);
    };
  }, [callCost, currentUser.id, setUser]);

  // Timer for visual duration
  useEffect(() => {
    durationTimerRef.current = setInterval(() => {
        setDuration(prev => prev + 1);
    }, 1000);
    return () => {
        if (durationTimerRef.current) clearInterval(durationTimerRef.current);
    };
  }, []);

  // 4. Cleanup / End Call Logic
  const handleEndClick = useCallback(() => {
    // CRITICAL: Stop timers immediately so no further deductions happen
    if (deductionTimerRef.current) {
        clearInterval(deductionTimerRef.current);
        deductionTimerRef.current = null;
    }
    if (durationTimerRef.current) {
        clearInterval(durationTimerRef.current);
        durationTimerRef.current = null;
    }

    // Stop media
    stopCamera();
    
    // Show rating
    setShowRatingModal(true);
  }, []);

  const performFinalCleanup = async () => {
      if (callDocId) {
          try {
              await updateDoc(doc(db, 'calls', callDocId), {
                  status: 'ended',
                  endTime: Date.now(),
                  durationSeconds: duration,
                  cost: duration > 0 && callCost > 0 ? Math.ceil(duration/60) * callCost : 0
              });
          } catch (e: any) {
              console.error("Error closing call log:", e?.message || "Unknown error");
          }
      }
      onEndChat();
  };

  // Media Handlers
  const stopCamera = useCallback(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
      if (localVideoRef.current) localVideoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    stopCamera();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
        mediaStreamRef.current = stream;
        setIsCameraOn(true);
        setIsMuted(false);
      }
    } catch (err) {
      console.error("Error accessing camera:", err instanceof Error ? err.message : String(err));
      alert("Camera access is required.");
      onEndChat();
    }
  }, [onEndChat, stopCamera]);

  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, [startCamera, stopCamera]);

  // Listen for remote end
  useEffect(() => {
      if (!callDocId) return;
      const unsubscribe = onSnapshot(doc(db, 'calls', callDocId), (snapshot) => {
          if (snapshot.exists() && snapshot.data().status === 'ended') {
              if (!showRatingModal) {
                  alert("Call ended.");
                  performFinalCleanup();
              }
          }
      });
      return () => unsubscribe();
  }, [callDocId, showRatingModal]);


  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (newMessage.trim()) {
      const msg: ChatMessage = {
        id: `msg-${Date.now()}`,
        senderId: currentUser.id,
        text: newMessage,
        timestamp: Date.now(),
      };
      setMessages([...messages, msg]);
      setNewMessage('');
      setTimeout(() => {
         if(chatContainerRef.current) chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
      }, 100);

      // Sim reply
      setTimeout(() => {
        const partnerMsg: ChatMessage = {
          id: `msg-${Date.now() + 1}`,
          senderId: partner.id,
          text: "That's cool!",
          timestamp: Date.now() + 1,
        };
        setMessages(prev => [...prev, partnerMsg]);
        if(chatContainerRef.current) chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
      }, 1500);
    }
  };

  const handleGetIcebreaker = async () => {
    const icebreaker = await getIcebreaker();
    setNewMessage(icebreaker);
  };

  const handleNext = () => {
      handleEndClick(); 
      // Real app would trigger search here
  }

  const submitRating = async () => {
    try {
        if (!partner.id.startsWith('user-')) { 
             const userRef = doc(db, 'users', partner.id);
             await runTransaction(db, async (transaction) => {
                 const userDoc = await transaction.get(userRef);
                 if (!userDoc.exists()) return;
                 
                 const data = userDoc.data() as UserProfile;
                 const currentRating = data.rating || 5;
                 const currentCount = data.ratingCount || 0;
                 
                 const newCount = currentCount + 1;
                 const newRating = ((currentRating * currentCount) + rating) / newCount;
                 
                 transaction.update(userRef, {
                     rating: newRating,
                     ratingCount: newCount
                 });
             });
        }
    } catch (e) { console.error("Rating error", e instanceof Error ? e.message : String(e)); }
    performFinalCleanup();
  };
  
  const handleReport = () => {
    const reason = prompt(`Reporting ${partner.name}. Reason:`);
    if(reason) {
        alert("Report submitted.");
        performFinalCleanup();
    }
  }

  const handleToggleCamera = () => {
    if (isCameraOn) {
      stopCamera();
      setIsCameraOn(false);
    } else {
      startCamera();
    }
  };

  const handleToggleMute = () => {
    if (mediaStreamRef.current) {
        mediaStreamRef.current.getAudioTracks().forEach(track => track.enabled = !track.enabled);
        setIsMuted(prev => !prev);
    }
  };

  const handleToggleSpeaker = () => {
    if (remoteVideoRef.current) {
        remoteVideoRef.current.muted = !remoteVideoRef.current.muted;
        setIsSpeakerMuted(prev => !prev);
    }
  };


  const currentSessionMinutes = Math.ceil((duration + 1) / 60); 
  const currentSessionCost = callCost ? currentSessionMinutes * callCost : 0;

  return (
    <div className="h-screen w-screen bg-black flex flex-col relative text-white overflow-hidden">
      <video
        ref={remoteVideoRef}
        className="absolute top-0 left-0 w-full h-full object-cover"
        autoPlay
        playsInline
        loop
        src="https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4"
      />
      
      <div className="absolute top-4 right-4 w-24 h-32 md:w-32 md:h-48 rounded-xl border-2 border-purple-500/50 shadow-2xl bg-black/50 backdrop-blur-sm flex items-center justify-center overflow-hidden z-20">
        <video
          ref={localVideoRef}
          className={`w-full h-full object-cover ${!isCameraOn && 'hidden'}`}
          style={{ transform: isMirrored ? 'scaleX(-1)' : 'none' }}
          autoPlay
          playsInline
          muted
        />
        {!isCameraOn && <VideoCameraSlashIcon className="w-10 h-10 text-gray-400" />}
      </div>

      {/* Balance Display - Updates in Real-time via Props */}
      <div className="absolute top-4 left-4 flex flex-col gap-2 z-30 w-auto max-w-[220px]">
          <div className="bg-black/60 backdrop-blur-xl rounded-2xl p-3 border border-white/10 shadow-2xl flex flex-col gap-1">
             <div className="flex items-center justify-between gap-3">
                 <div className="flex items-center text-yellow-400 font-bold text-lg">
                     <CoinIcon className="w-6 h-6 mr-2 drop-shadow-md"/>
                     <span>{currentUser.coins.toLocaleString()}</span>
                 </div>
             </div>
             {callCost > 0 ? (
                  <div className="text-[10px] text-gray-300 uppercase tracking-wider font-semibold">
                      Rate: <span className="text-white">{callCost} coins/min</span>
                  </div>
              ) : (
                  <div className="text-[10px] text-green-400 uppercase tracking-wider font-bold">
                      Rate: FREE
                  </div>
              )}
          </div>

           <div className="bg-gradient-to-r from-red-900/80 to-red-800/80 backdrop-blur-md rounded-2xl px-4 py-2 border border-red-500/30 shadow-2xl self-start flex flex-col animate-fade-in">
              <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center">
                    <span className="w-2 h-2 bg-red-500 rounded-full mr-2 animate-pulse shadow-[0_0_10px_rgba(239,68,68,1)]"></span>
                    <span className="font-mono text-xl font-bold text-white tracking-widest drop-shadow-lg">{Math.floor(duration / 60)}:{(duration % 60).toString().padStart(2, '0')}</span>
                  </div>
              </div>
          </div>
      </div>


      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-black/30 pointer-events-none"></div>

      <div className="relative flex flex-col h-full p-4 z-10 pointer-events-auto">
        <div className="flex items-center justify-between pl-0 mt-24 md:mt-0 md:pl-48">
          <div className="flex items-center">
            <img src={partner.profilePhotoUrl} alt={partner.name} className="w-12 h-12 rounded-full object-cover border-2 border-white/30 shadow-md" />
            <div className="ml-3">
              <h3 className="font-bold text-lg text-shadow-sm flex items-center gap-2">
                  {partner.name}, {partner.age}
                  {partner.isVip && <span className="bg-yellow-500 text-black text-[10px] px-1.5 py-0.5 rounded font-bold shadow-sm">VIP</span>}
              </h3>
              <p className="text-sm text-gray-300">{partner.country}</p>
            </div>
          </div>
          <button onClick={handleEndClick} className="px-6 py-2 bg-red-600 hover:bg-red-700 rounded-full font-bold transition-colors shadow-lg text-sm tracking-wide uppercase border border-red-500/30">End Call</button>
        </div>

        <div ref={chatContainerRef} className="flex-grow my-4 overflow-y-auto pr-2 space-y-2 scrollbar-hide">
          {messages.map((msg) => (
            <div key={msg.id} className={`flex items-end space-x-2 ${msg.senderId === currentUser.id ? 'justify-end' : 'justify-start'}`}>
              {msg.senderId !== currentUser.id && <img src={partner.profilePhotoUrl} className="w-6 h-6 rounded-full"/>}
              <div className={`px-3 py-2 rounded-2xl max-w-xs md:max-w-md ${msg.senderId === currentUser.id ? 'bg-purple-600/90 rounded-br-none text-white' : 'bg-gray-800/90 rounded-bl-none text-gray-100'} backdrop-blur-sm shadow-sm`}>
                <p className="text-sm leading-relaxed">{msg.text}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="flex-shrink-0">
          <form onSubmit={handleSendMessage} className="flex items-center space-x-2 bg-black/50 backdrop-blur-md rounded-full p-1 border border-white/10">
            <button type="button" onClick={handleGetIcebreaker} className="p-2 text-purple-400 hover:text-purple-300 transition-colors">
              <AiSparklesIcon className="w-6 h-6" />
            </button>
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Type a message..."
              className="flex-grow bg-transparent focus:outline-none px-2 text-white placeholder-gray-400"
            />
            <button type="submit" className="p-2 text-purple-400 hover:text-purple-300 disabled:text-gray-600 transition-colors" disabled={!newMessage.trim()}>
              <SendIcon className="w-6 h-6" />
            </button>
          </form>

          <div className="flex flex-wrap justify-center gap-4 mt-4">
             <button onClick={handleNext} className="flex flex-col items-center text-gray-300 hover:text-white transition-colors w-16 group">
              <div className="p-4 bg-gray-800/60 group-hover:bg-gray-700/80 rounded-full backdrop-blur-sm shadow-lg border border-gray-700/50"><NextIcon className="w-6 h-6" /></div>
              <span className="text-xs mt-1 font-medium">Next</span>
            </button>
             <button onClick={handleToggleCamera} className="flex flex-col items-center text-gray-300 hover:text-white transition-colors w-16 group">
              <div className="p-4 bg-gray-800/60 group-hover:bg-gray-700/80 rounded-full backdrop-blur-sm shadow-lg border border-gray-700/50">
                  {isCameraOn ? <VideoCameraIcon className="w-6 h-6" /> : <VideoCameraSlashIcon className="w-6 h-6 text-red-500" />}
              </div>
              <span className="text-xs mt-1 font-medium">{isCameraOn ? 'Stop' : 'Start'}</span>
            </button>
            
            {/* Microphone Mute Button */}
            <button onClick={handleToggleMute} className="flex flex-col items-center text-gray-300 hover:text-white transition-colors w-16 group">
                <div className="p-4 bg-gray-800/60 group-hover:bg-gray-700/80 rounded-full backdrop-blur-sm shadow-lg border border-gray-700/50">
                    {isMuted ? <MicrophoneSlashIcon className="w-6 h-6 text-red-500" /> : <MicrophoneIcon className="w-6 h-6" />}
                </div>
                <span className="text-xs mt-1 font-medium">{isMuted ? 'Unmute' : 'Mute'}</span>
            </button>

            {/* Speaker Mute Button */}
            <button onClick={handleToggleSpeaker} className="flex flex-col items-center text-gray-300 hover:text-white transition-colors w-16 group">
                <div className="p-4 bg-gray-800/60 group-hover:bg-gray-700/80 rounded-full backdrop-blur-sm shadow-lg border border-gray-700/50">
                    {isSpeakerMuted ? <SpeakerXMarkIcon className="w-6 h-6 text-red-500" /> : <SpeakerWaveIcon className="w-6 h-6" />}
                </div>
                <span className="text-xs mt-1 font-medium">{isSpeakerMuted ? 'Unmute' : 'Speaker'}</span>
            </button>

            <button onClick={() => setIsMirrored(!isMirrored)} className="flex flex-col items-center text-gray-300 hover:text-white transition-colors w-16 group">
                <div className="p-4 bg-gray-800/60 group-hover:bg-gray-700/80 rounded-full backdrop-blur-sm shadow-lg border border-gray-700/50">
                     <ArrowsRightLeftIcon className="w-6 h-6" />
                </div>
                <span className="text-xs mt-1 font-medium">Flip</span>
            </button>
            <button onClick={() => { if(!isLiked) { setIsLiked(true); /* Add like logic */ } }} className={`flex flex-col items-center transition-colors w-16 group ${isLiked ? 'text-pink-500' : 'text-gray-300 hover:text-white'}`}>
              <div className={`p-4 rounded-full backdrop-blur-sm shadow-lg border border-gray-700/50 ${isLiked ? 'bg-pink-500/30 border-pink-500/50' : 'bg-gray-800/60 group-hover:bg-gray-700/80'}`}><HeartIcon className={`w-6 h-6 ${isLiked ? 'fill-current' : ''}`} /></div>
              <span className="text-xs mt-1 font-medium">Like</span>
            </button>
            <button onClick={handleReport} className="flex flex-col items-center text-gray-300 hover:text-red-500 transition-colors w-16 group">
              <div className="p-4 bg-gray-800/60 group-hover:bg-gray-700/80 rounded-full backdrop-blur-sm shadow-lg border border-gray-700/50"><ReportIcon className="w-6 h-6" /></div>
              <span className="text-xs mt-1 font-medium">Report</span>
            </button>
          </div>
        </div>
      </div>
      
      {showRatingModal && (
        <div className="absolute inset-0 bg-black/90 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-[#161625] p-8 rounded-3xl w-full max-w-sm text-center border border-white/10 shadow-2xl animate-fade-in-up">
                <img src={partner.profilePhotoUrl} alt={partner.name} className="w-24 h-24 rounded-full mx-auto mb-4 object-cover border-4 border-purple-500 shadow-lg"/>
                <h3 className="text-xl font-bold mb-2 text-white">Rate {partner.name}</h3>
                <p className="text-gray-400 text-sm mb-6">How was your conversation?</p>
                
                <div className="flex justify-center space-x-2 mb-8">
                    {[1, 2, 3, 4, 5].map((star) => (
                        <button key={star} onClick={() => setRating(star)} className="transition-transform hover:scale-110 focus:outline-none">
                            <StarIcon className={`w-10 h-10 ${rating >= star ? 'text-yellow-400 fill-current' : 'text-gray-700'}`} />
                        </button>
                    ))}
                </div>
                
                <div className="space-y-3">
                    <button 
                        onClick={submitRating} 
                        disabled={rating === 0}
                        className="w-full py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-lg"
                    >
                        Submit Rating
                    </button>
                    <button 
                        onClick={performFinalCleanup} 
                        className="w-full py-3 rounded-xl bg-white/5 hover:bg-white/10 font-semibold text-gray-400 hover:text-white transition-colors"
                    >
                        Skip
                    </button>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};

export default VideoChatComponent;
