import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { UserProfile, Gender, View, AppSettings } from '../types';
import { MOCK_CHAT_HISTORY, COIN_PACKAGES, GENDER_FILTER_COST, COUNTRIES } from '../constants';
import { UserIcon, HistoryIcon, SettingsIcon, LogoutIcon, CoinIcon, SpeakerWaveIcon, SpeakerXMarkIcon, StarIcon, XIcon, VideoCameraIcon, CrownIcon, CheckCircleIcon, NextIcon } from './Icons';
import ProfileSetupComponent from './ProfileSetup';
import { collection, addDoc, doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';

// Google Pay API types for TypeScript
declare global {
    namespace google.payments.api {
        class PaymentsClient {
            constructor(options: PaymentOptions);
            isReadyToPay(request: IsReadyToPayRequest): Promise<ReadyToPayResponse>;
            loadPaymentData(request: PaymentDataRequest): Promise<PaymentData>;
        }
        interface PaymentOptions {
            environment: 'TEST' | 'PRODUCTION';
        }
        interface IsReadyToPayRequest {
            apiVersion: number;
            apiVersionMinor: number;
            allowedPaymentMethods: BasePaymentMethod[];
        }
        interface ReadyToPayResponse {
            result: boolean;
            paymentMethodPresent?: boolean;
        }
        interface PaymentDataRequest extends IsReadyToPayRequest {
            transactionInfo: TransactionInfo;
            merchantInfo: MerchantInfo;
            allowedPaymentMethods: PaymentMethod[];
        }
        interface BasePaymentMethod {
            type: 'CARD' | string;
            parameters: CardParameters;
        }
        interface CardParameters {
            allowedAuthMethods: string[];
            allowedCardNetworks: string[];
            billingAddressRequired?: boolean;
            billingAddressParameters?: {
                format: 'MIN' | 'FULL';
                phoneNumberRequired?: boolean;
            };
        }
        interface PaymentMethod extends BasePaymentMethod {
            tokenizationSpecification?: TokenizationSpecification;
        }
        interface TokenizationSpecification {
            type: 'PAYMENT_GATEWAY' | string;
            parameters: { [key: string]: string };
        }
        interface TransactionInfo {
            totalPriceStatus: 'FINAL' | 'ESTIMATED' | 'NOT_CURRENTLY_KNOWN';
            totalPrice: string;
            currencyCode: string;
            countryCode?: string;
        }
        interface MerchantInfo {
            merchantId: string;
            merchantName?: string;
        }
        interface PaymentData {
            apiVersion: number;
            apiVersionMinor: number;
            paymentMethodData: {
                description: string;
                info: {
                    cardDetails: string;
                    cardNetwork: string;
                };
                tokenizationData: {
                    token: string;
                    type: string;
                };
                type: 'CARD';
            };
        }
    }
}

interface MainProps {
  user: UserProfile;
  setUser: React.Dispatch<React.SetStateAction<UserProfile | null>>;
  onStartChat: (genderFilter: Gender) => void;
  onReconnect: (partner: UserProfile) => void;
  onLogout: () => void;
  initialView: View;
  setView: (view: View) => void;
  countryFilter: string;
  setCountryFilter: (country: string) => void;
}

const HistoryView: React.FC<{ onReconnect: (partner: UserProfile) => void }> = ({ onReconnect }) => (
    <div className="p-4 space-y-4 h-full overflow-y-auto custom-scrollbar">
        <h2 className="text-2xl font-bold text-white mb-4 sticky top-0 bg-black/20 backdrop-blur-md py-2 z-10 rounded-lg px-2">Chat History</h2>
        {MOCK_CHAT_HISTORY.map(session => (
            <div key={session.id} className="flex items-center p-3 bg-white/5 backdrop-blur-md rounded-xl hover:bg-white/10 transition-colors border border-white/5">
                <img src={session.partner.profilePhotoUrl} alt={session.partner.name} className="w-14 h-14 rounded-full object-cover mr-4 border border-white/10"/>
                <div className="flex-1">
                    <p className="font-semibold text-lg text-white flex items-center">
                        {session.partner.name}
                        {session.partner.rating > 0 && (
                            <span className="ml-2 flex items-center text-xs bg-yellow-500/20 px-1.5 py-0.5 rounded text-yellow-400 border border-yellow-500/20">
                                {session.partner.rating.toFixed(1)} <StarIcon className="w-3 h-3 ml-0.5 fill-current"/>
                            </span>
                        )}
                    </p>
                    <p className="text-sm text-gray-300">{session.partner.country}</p>
                </div>
                <button 
                    type="button"
                    onClick={(e) => {
                        e.stopPropagation();
                        onReconnect(session.partner);
                    }}
                    className="px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-full text-white text-sm font-semibold transition-colors shadow-lg"
                >
                    Reconnect
                </button>
            </div>
        ))}
    </div>
);

const SettingsView: React.FC<{ countryFilter: string, setCountryFilter: (c: string) => void }> = ({ countryFilter, setCountryFilter }) => (
    <div className="p-4 space-y-6 h-full overflow-y-auto custom-scrollbar">
        <h2 className="text-2xl font-bold text-white mb-4">Settings</h2>
        
        <div className="bg-white/5 backdrop-blur-xl p-4 rounded-2xl border border-white/10">
            <h3 className="text-lg font-semibold text-white mb-3 flex items-center">
                <span className="mr-2">🌍</span> Discovery Preferences
            </h3>
            <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-300">Preferred Region</label>
                <select 
                    value={countryFilter} 
                    onChange={(e) => setCountryFilter(e.target.value)}
                    className="w-full bg-black/20 text-white border border-white/10 rounded-xl px-3 py-3 focus:ring-2 focus:ring-purple-500 focus:outline-none appearance-none"
                >
                    <option value="All" className="bg-gray-900">Global (All Countries)</option>
                    {COUNTRIES.map(c => <option key={c} value={c} className="bg-gray-900">{c}</option>)}
                </select>
                <p className="text-xs text-gray-400 mt-1">
                    Filter potential matches by country. Selecting a specific region may increase wait times.
                </p>
            </div>
        </div>

        <div className="bg-white/5 backdrop-blur-xl p-4 rounded-2xl border border-white/10 opacity-60 grayscale">
            <h3 className="text-lg font-semibold text-white mb-3">Notifications (Coming Soon)</h3>
            <div className="space-y-2">
                <div className="flex items-center justify-between">
                    <span className="text-gray-400">Match Alerts</span>
                    <div className="w-10 h-5 bg-white/10 rounded-full"></div>
                </div>
            </div>
        </div>
    </div>
);

// Unified Payment Modal for Coins and VIP
const PaymentModal: React.FC<{
    pkg: { 
        type: 'coins' | 'vip_monthly' | 'vip_yearly';
        amount: number; // Coins (0 for VIP)
        bonus?: number;
        price: number; 
        title: string;
    };
    user: UserProfile;
    onClose: () => void;
    onGooglePay: () => void;
    googlePayReady: boolean;
}> = ({ pkg, user, onClose, onGooglePay, googlePayReady }) => {
    const [method, setMethod] = useState<'card' | 'JazzCash' | 'Easypaisa'>('card');
    const [tid, setTid] = useState('');
    const [submitting, setSubmitting] = useState(false);

    // Simple exchange rate for display: 1 USD = 280 PKR
    const pkrPrice = Math.ceil(pkg.price * 280);

    const handleManualSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!tid.trim()) return;
        
        setSubmitting(true);
        try {
            await addDoc(collection(db, 'purchase_requests'), {
                userId: user.id,
                userName: user.name,
                amount: pkg.amount + (pkg.bonus || 0),
                itemType: pkg.type,
                price: pkg.price,
                method: method,
                transactionId: tid,
                status: 'pending',
                timestamp: Date.now()
            });
            alert("Purchase request submitted! Processing will be completed after verification.");
            onClose();
        } catch (error) {
            console.error("Error submitting purchase request", error);
            alert("Failed to submit request. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md">
            <div className="bg-[#161625] rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-gray-700 animate-fade-in-up">
                <div className="p-4 border-b border-gray-700 flex justify-between items-center bg-black/20">
                    <h3 className="text-lg font-bold text-white">
                        {pkg.type === 'coins' ? 'Purchase Coins' : 'Upgrade to VIP'}
                    </h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-white"><XIcon className="w-6 h-6"/></button>
                </div>
                
                <div className="p-6">
                    <div className="text-center mb-6">
                        {pkg.type === 'coins' ? (
                            <div className="text-3xl font-bold text-yellow-400 flex justify-center items-center">
                                <CoinIcon className="w-8 h-8 mr-2"/>
                                {(pkg.amount + (pkg.bonus || 0)).toLocaleString()}
                            </div>
                        ) : (
                             <div className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-yellow-100 to-yellow-400 flex justify-center items-center">
                                <CrownIcon className="w-8 h-8 mr-2 text-yellow-400"/>
                                {pkg.title}
                            </div>
                        )}
                        <div className="text-gray-400 mt-2">Price: <span className="text-white font-bold text-xl">${pkg.price}</span></div>
                    </div>

                    <div className="flex space-x-2 mb-6 bg-black/40 p-1 rounded-lg">
                        <button onClick={() => setMethod('card')} className={`flex-1 py-2 rounded-md text-sm font-medium transition-colors ${method === 'card' ? 'bg-gray-700 text-white shadow' : 'text-gray-400 hover:text-white'}`}>Card / GPay</button>
                        <button onClick={() => setMethod('JazzCash')} className={`flex-1 py-2 rounded-md text-sm font-medium transition-colors ${method === 'JazzCash' ? 'bg-red-600 text-white shadow' : 'text-gray-400 hover:text-white'}`}>JazzCash</button>
                        <button onClick={() => setMethod('Easypaisa')} className={`flex-1 py-2 rounded-md text-sm font-medium transition-colors ${method === 'Easypaisa' ? 'bg-green-600 text-white shadow' : 'text-gray-400 hover:text-white'}`}>Easypaisa</button>
                    </div>

                    {method === 'card' && (
                        <div className="space-y-4 text-center">
                             {googlePayReady ? (
                                <button
                                    onClick={onGooglePay}
                                    className="w-full h-[44px] flex justify-center items-center bg-white rounded-full text-black font-semibold hover:bg-gray-200 transition-colors"
                                >
                                    <img src="https://pay.google.com/gp/p/img/gpay-logo-black.svg" alt="Google Pay" className="h-6" />
                                </button>
                            ) : (
                                <div className="p-4 bg-white/5 rounded-lg text-gray-300 text-sm border border-white/10">
                                    Google Pay is not available on this device.
                                </div>
                            )}
                        </div>
                    )}

                    {(method === 'JazzCash' || method === 'Easypaisa') && (
                        <form onSubmit={handleManualSubmit} className="space-y-4">
                            <div className="bg-white/5 p-4 rounded-lg border border-white/10 text-sm">
                                <p className="text-gray-300 mb-2">Send <strong>PKR {pkrPrice}</strong> to:</p>
                                <p className="text-white font-mono font-bold text-lg tracking-wider">03098290625</p>
                                <p className="text-gray-400 text-xs mt-1">(Account Title: LiveMeet Corp)</p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-400 mb-1">Transaction ID (TID)</label>
                                <input 
                                    type="text" 
                                    value={tid} 
                                    onChange={e => setTid(e.target.value)}
                                    placeholder="e.g. 892341..."
                                    required
                                    className="w-full px-3 py-2 bg-black/30 border border-gray-600 rounded-md text-white focus:ring-2 focus:ring-purple-500 focus:outline-none placeholder-gray-500"
                                />
                            </div>
                            <button 
                                type="submit" 
                                disabled={submitting}
                                className="w-full py-3 bg-purple-600 hover:bg-purple-700 rounded-md font-bold transition-colors disabled:opacity-50 shadow-lg text-white"
                            >
                                {submitting ? 'Verifying...' : 'Submit Request'}
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
};

const VipSubscriptionModal: React.FC<{
    settings: Partial<AppSettings>;
    onSelect: (type: 'vip_monthly' | 'vip_yearly', price: number, title: string) => void;
    onClose: () => void;
}> = ({ settings, onSelect, onClose }) => {
    const monthlyPrice = settings.vipPlanMonthly || 9.99;
    const yearlyPrice = settings.vipPlanYearly || 89.99;

    return (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
            <div className="bg-[#161625] rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl border border-yellow-600/30 relative animate-fade-in-up">
                <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-white"><XIcon className="w-6 h-6"/></button>
                
                <div className="text-center pt-8 pb-4 px-6">
                     <div className="inline-block p-3 bg-gradient-to-br from-yellow-300 to-yellow-600 rounded-full shadow-lg mb-4">
                        <CrownIcon className="w-10 h-10 text-white" />
                     </div>
                    <h2 className="text-3xl font-bold text-white">Upgrade to <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 to-yellow-500">VIP</span></h2>
                    <p className="text-gray-400 mt-2">Unlock exclusive features and stand out from the crowd.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-8">
                    {/* Monthly Plan */}
                    <div className="bg-white/5 border border-white/10 rounded-2xl p-6 hover:border-yellow-500/50 transition-all cursor-pointer relative group" onClick={() => onSelect('vip_monthly', monthlyPrice, 'Monthly VIP')}>
                        <h3 className="text-xl font-bold text-white">Monthly</h3>
                        <div className="text-3xl font-bold text-yellow-400 mt-2">${monthlyPrice}</div>
                        <div className="text-gray-500 text-sm">per month</div>
                        <ul className="mt-4 space-y-2 text-sm text-gray-300">
                            <li className="flex items-center"><CheckCircleIcon className="w-4 h-4 text-green-400 mr-2"/> Special Profile Badge</li>
                            <li className="flex items-center"><CheckCircleIcon className="w-4 h-4 text-green-400 mr-2"/> Priority Matching</li>
                            <li className="flex items-center"><CheckCircleIcon className="w-4 h-4 text-green-400 mr-2"/> Ad-Free Experience</li>
                        </ul>
                    </div>

                    {/* Yearly Plan */}
                     <div className="bg-gradient-to-b from-gray-800 to-gray-900 border border-yellow-500 rounded-2xl p-6 transform scale-105 shadow-xl shadow-yellow-900/20 cursor-pointer relative group" onClick={() => onSelect('vip_yearly', yearlyPrice, 'Yearly VIP')}>
                        <div className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-yellow-500 text-black text-xs font-bold px-3 py-1 rounded-full">BEST VALUE</div>
                        <h3 className="text-xl font-bold text-white">Yearly</h3>
                        <div className="text-3xl font-bold text-yellow-400 mt-2">${yearlyPrice}</div>
                        <div className="text-gray-500 text-sm">per year</div>
                         <ul className="mt-4 space-y-2 text-sm text-gray-300">
                            <li className="flex items-center"><CheckCircleIcon className="w-4 h-4 text-green-400 mr-2"/> All Monthly Benefits</li>
                            <li className="flex items-center"><CheckCircleIcon className="w-4 h-4 text-green-400 mr-2"/> 2 Months Free</li>
                            <li className="flex items-center"><CheckCircleIcon className="w-4 h-4 text-green-400 mr-2"/> Exclusive Gold Border</li>
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
};


const Main: React.FC<MainProps> = ({ user, setUser, onStartChat, onReconnect, onLogout, initialView, setView, countryFilter, setCountryFilter }) => {
    const [selectedPaymentItem, setSelectedPaymentItem] = useState<{
        type: 'coins' | 'vip_monthly' | 'vip_yearly';
        amount: number;
        bonus?: number;
        price: number;
        title: string;
    } | null>(null);
    
    const [showVipModal, setShowVipModal] = useState(false);
    const [appSettings, setAppSettings] = useState<Partial<AppSettings>>({});

    // Auto-show VIP modal for non-VIP users immediately on load, but only once
    useEffect(() => {
        if (!user.isVip) {
             const hasSeenVipModal = sessionStorage.getItem('vipModalShown');
             if(!hasSeenVipModal) {
                setShowVipModal(true);
                sessionStorage.setItem('vipModalShown', 'true');
             }
        }
    }, []); 

    // Fetch App Settings for VIP Prices
    useEffect(() => {
        const fetchSettings = async () => {
            try {
                const snap = await getDoc(doc(db, 'settings', 'appConfig'));
                if(snap.exists()) setAppSettings(snap.data() as AppSettings);
            } catch (e) { console.error("Failed to load settings", e); }
        };
        fetchSettings();
    }, []);
    
    // Google Pay logic placeholder
    const googlePayReady = false;
    const handleGooglePay = () => {
        alert("Google Pay integration would start here.");
    };

    const handleCoinPackageSelect = (pkg: typeof COIN_PACKAGES[0]) => {
        setSelectedPaymentItem({
            type: 'coins',
            amount: pkg.amount,
            bonus: pkg.bonus,
            price: pkg.price,
            title: `${pkg.amount} Coins`
        });
    };

    const handleVipSelect = (type: 'vip_monthly' | 'vip_yearly', price: number, title: string) => {
        setShowVipModal(false);
        setSelectedPaymentItem({
            type,
            amount: 0,
            price,
            title
        });
    };

    const renderContent = () => {
        switch(initialView) {
            case 'history':
                return <HistoryView onReconnect={onReconnect} />;
            case 'settings':
                return <SettingsView countryFilter={countryFilter} setCountryFilter={setCountryFilter} />;
            case 'coins':
                return (
                    <div className="p-4 pb-20 overflow-y-auto h-full custom-scrollbar">
                        {/* New Enhanced VIP Section */}
                        <div className="mb-8">
                            <div className="bg-gradient-to-br from-gray-900/80 to-black/80 backdrop-blur-md rounded-3xl p-1 border border-yellow-500/30 relative overflow-hidden shadow-2xl">
                                <div className="absolute top-0 left-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-20"></div>
                                <div className="absolute top-0 right-0 w-48 h-48 bg-yellow-500/10 rounded-full blur-3xl transform translate-x-10 -translate-y-10"></div>
                                
                                <div className="bg-white/5 backdrop-blur-sm rounded-[22px] p-6 relative z-10">
                                    <div className="flex items-center justify-between mb-6">
                                        <div>
                                            <h3 className="text-2xl font-extrabold text-white flex items-center">
                                                <CrownIcon className="w-8 h-8 text-yellow-400 mr-3 drop-shadow-[0_0_10px_rgba(250,204,21,0.5)]" />
                                                VIP Access
                                            </h3>
                                            <p className="text-gray-400 text-sm mt-1 font-medium">Unlock premium features & limits</p>
                                        </div>
                                        {user.isVip && (
                                            <div className="px-4 py-1.5 bg-gradient-to-r from-yellow-500 to-yellow-600 text-black shadow-lg shadow-yellow-500/20 rounded-full text-xs font-bold uppercase tracking-wide">
                                                Active
                                            </div>
                                        )}
                                    </div>

                                    {/* Benefits Grid */}
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-8">
                                        {[
                                            { icon: <CheckCircleIcon className="w-5 h-5 text-green-400" />, text: "Ad-Free Experience" },
                                            { icon: <StarIcon className="w-5 h-5 text-blue-400" />, text: "Exclusive Profile Badge" },
                                            { icon: <VideoCameraIcon className="w-5 h-5 text-purple-400" />, text: "Priority Matching" }
                                        ].map((benefit, i) => (
                                            <div key={i} className="flex items-center p-3 bg-white/5 rounded-xl border border-white/5">
                                                <div className="mr-3 p-1.5 bg-white/10 rounded-lg">{benefit.icon}</div>
                                                <span className="text-sm font-medium text-gray-200">{benefit.text}</span>
                                            </div>
                                        ))}
                                    </div>

                                    {!user.isVip ? (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            {/* Monthly Card */}
                                            <button 
                                                onClick={() => handleVipSelect('vip_monthly', appSettings.vipPlanMonthly || 9.99, 'Monthly VIP')}
                                                className="group relative overflow-hidden rounded-2xl transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
                                            >
                                                <div className="absolute inset-0 bg-gray-800/80 group-hover:bg-gray-700/80 transition-colors"></div>
                                                <div className="relative p-5 flex flex-col h-full border border-gray-600 group-hover:border-gray-500 rounded-2xl">
                                                    <div className="flex justify-between items-start">
                                                        <div>
                                                            <span className="text-gray-300 font-medium text-sm">Monthly</span>
                                                            <div className="text-3xl font-bold text-white mt-1">${appSettings.vipPlanMonthly || 9.99}</div>
                                                        </div>
                                                        <div className="p-2 bg-white/5 rounded-lg group-hover:bg-white/10 transition-colors">
                                                            <CoinIcon className="w-5 h-5 text-gray-400" />
                                                        </div>
                                                    </div>
                                                    <div className="mt-4 pt-4 border-t border-white/10 flex items-center justify-between text-sm text-gray-400 group-hover:text-white">
                                                        <span>Choose Plan</span>
                                                        <NextIcon className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
                                                    </div>
                                                </div>
                                            </button>

                                            {/* Yearly Card */}
                                            <button 
                                                onClick={() => handleVipSelect('vip_yearly', appSettings.vipPlanYearly || 89.99, 'Yearly VIP')}
                                                className="group relative overflow-hidden rounded-2xl transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-yellow-500/20"
                                            >
                                                <div className="absolute inset-0 bg-gradient-to-br from-yellow-600 to-yellow-500 opacity-90"></div>
                                                <div className="relative p-5 flex flex-col h-full rounded-2xl border-t border-white/20">
                                                    <div className="absolute top-0 right-0 bg-black/30 text-white text-[10px] font-bold px-3 py-1 rounded-bl-xl backdrop-blur-md">
                                                        BEST VALUE
                                                    </div>
                                                    <div className="flex justify-between items-start text-black">
                                                        <div>
                                                            <span className="font-bold opacity-80 text-sm">Yearly</span>
                                                            <div className="text-3xl font-extrabold mt-1">${appSettings.vipPlanYearly || 89.99}</div>
                                                        </div>
                                                        <div className="p-2 bg-black/20 rounded-lg">
                                                            <CrownIcon className="w-5 h-5 text-black" />
                                                        </div>
                                                    </div>
                                                    <div className="mt-4 pt-4 border-t border-black/10 flex items-center justify-between text-sm font-bold text-black/80">
                                                        <span>Best Value</span>
                                                        <NextIcon className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
                                                    </div>
                                                </div>
                                            </button>
                                        </div>
                                    ) : (
                                         <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-4 flex items-center justify-center text-yellow-200 text-sm font-medium">
                                            <CheckCircleIcon className="w-5 h-5 mr-2 text-yellow-400" />
                                            Your VIP membership is currently active.
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        <h2 className="text-2xl font-bold mb-4 text-center flex items-center justify-center text-white">
                            <CoinIcon className="w-6 h-6 mr-2 text-yellow-500" />
                            Coin Packages
                        </h2>
                        <div className="grid grid-cols-2 gap-4">
                            {COIN_PACKAGES.map((pkg, idx) => (
                                <div key={idx} onClick={() => handleCoinPackageSelect(pkg)} className="bg-white/5 backdrop-blur-md p-4 rounded-xl border border-white/10 hover:border-purple-500 cursor-pointer transition-all transform hover:scale-105 relative shadow-lg">
                                    {pkg.tag && (
                                        <span className="absolute -top-2 -right-2 bg-gradient-to-r from-yellow-400 to-orange-500 text-black text-xs font-bold px-2 py-1 rounded-full shadow-md z-10">
                                            {pkg.tag}
                                        </span>
                                    )}
                                    <div className="flex items-center justify-center mb-2">
                                        <CoinIcon className="w-8 h-8 text-yellow-400 mr-2"/>
                                        <span className="text-2xl font-bold text-white">{pkg.amount}</span>
                                    </div>
                                    {pkg.bonus > 0 && <p className="text-center text-green-400 text-sm font-medium mb-2">+{pkg.bonus} Bonus</p>}
                                    <div className="text-center mt-2 pt-2 border-t border-white/10">
                                        <span className="text-lg font-semibold text-gray-200">${pkg.price}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                );
            case 'main':
            default:
                return (
                    <div className="flex flex-col items-center justify-center h-full p-6 text-center space-y-8">
                        <div className="space-y-2 animate-fade-in-up">
                            <h2 className="text-3xl font-bold text-white">Start Matching</h2>
                            <p className="text-gray-300 font-light">Meet new people from around the world instantly.</p>
                            {countryFilter !== 'All' && (
                                <div className="inline-block px-3 py-1 rounded-full bg-purple-900/30 border border-purple-500/50 text-purple-200 text-xs font-medium backdrop-blur-sm">
                                    Region: {countryFilter}
                                </div>
                            )}
                        </div>
                        
                        <div className="w-full max-w-sm space-y-4 animate-fade-in-up animation-delay-200">
                            <button onClick={() => onStartChat(Gender.Any)} className="group w-full py-4 px-6 bg-gradient-to-r from-purple-600 to-blue-600 rounded-2xl shadow-lg shadow-purple-500/20 hover:shadow-purple-500/40 transform hover:scale-105 transition-all duration-300 flex items-center justify-between border border-white/10">
                                <span className="text-lg font-bold text-white">Random Match</span>
                                <VideoCameraIcon className="w-8 h-8 text-white/80 group-hover:text-white" />
                            </button>
                            
                            <div className="grid grid-cols-2 gap-4">
                                <button onClick={() => onStartChat(Gender.Male)} className="py-3 px-4 bg-white/10 hover:bg-white/20 rounded-xl border border-white/10 backdrop-blur-sm transition-all flex flex-col items-center hover:scale-105">
                                    <span className="text-blue-400 font-semibold">Male</span>
                                    <span className="text-xs text-gray-400 mt-1">{GENDER_FILTER_COST} coins</span>
                                </button>
                                <button onClick={() => onStartChat(Gender.Female)} className="py-3 px-4 bg-white/10 hover:bg-white/20 rounded-xl border border-white/10 backdrop-blur-sm transition-all flex flex-col items-center hover:scale-105">
                                    <span className="text-pink-400 font-semibold">Female</span>
                                    <span className="text-xs text-gray-400 mt-1">{GENDER_FILTER_COST} coins</span>
                                </button>
                            </div>
                        </div>
                        
                        <div className="bg-black/30 p-4 rounded-xl max-w-xs w-full backdrop-blur-sm border border-white/10">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-sm text-gray-400">Your Balance</span>
                                <span className="text-yellow-400 font-bold flex items-center">
                                    <CoinIcon className="w-4 h-4 mr-1"/> {user.coins}
                                </span>
                            </div>
                            <button onClick={() => setView('coins')} className="w-full py-2 bg-yellow-600/20 hover:bg-yellow-600/30 text-yellow-400 text-sm font-semibold rounded-lg transition-colors">
                                Get More Coins
                            </button>
                        </div>
                    </div>
                );
        }
    };

    return (
        <div className="flex flex-col h-screen bg-black/30 backdrop-blur-sm">
            {/* Header */}
            <header className="bg-[#161625]/80 p-4 flex items-center justify-between shadow-md shrink-0 z-10 backdrop-blur-md border-b border-white/5">
                <div className="flex items-center space-x-3">
                    <div className="relative">
                        <img src={user.profilePhotoUrl} alt={user.name} className={`w-10 h-10 rounded-full object-cover border-2 ${user.isVip ? 'border-yellow-400' : 'border-purple-500'}`}/>
                        {user.isVip && (
                            <div className="absolute -top-2 -right-1">
                                <CrownIcon className="w-5 h-5 text-yellow-400 drop-shadow-md"/>
                            </div>
                        )}
                    </div>
                    <div>
                        <h1 className={`font-bold leading-tight flex items-center ${user.isVip ? 'text-yellow-400' : 'text-white'}`}>
                            {user.name}
                        </h1>
                        <div className="flex items-center text-yellow-400 text-xs font-bold">
                            <CoinIcon className="w-3 h-3 mr-1"/> {user.coins}
                        </div>
                    </div>
                </div>
                <div className="flex items-center space-x-4">
                     {!user.isVip && (
                        <button onClick={() => setShowVipModal(true)} className="px-3 py-1 bg-gradient-to-r from-yellow-500 to-orange-500 text-black text-xs font-bold rounded-full flex items-center hover:scale-105 transition-transform shadow-lg shadow-yellow-500/20">
                            <CrownIcon className="w-3 h-3 mr-1"/> Go VIP
                        </button>
                    )}
                    <button onClick={() => setView('settings')} className={`p-2 transition-colors ${initialView === 'settings' ? 'text-purple-500' : 'text-gray-400 hover:text-white'}`}>
                        <SettingsIcon className="w-6 h-6"/>
                    </button>
                </div>
            </header>

            {/* Main Content Area */}
            <main className="flex-1 overflow-hidden relative">
                {renderContent()}
            </main>

            {/* Bottom Nav */}
            <nav className="bg-[#161625]/90 border-t border-white/5 p-2 shrink-0 backdrop-blur-lg">
                <div className="flex justify-around items-center">
                    <button onClick={() => setView('main')} className={`flex flex-col items-center p-2 rounded-lg ${initialView === 'main' ? 'text-purple-500' : 'text-gray-500 hover:text-gray-300'}`}>
                        <VideoCameraIcon className="w-6 h-6"/>
                        <span className="text-[10px] mt-1 font-medium">Match</span>
                    </button>
                    <button onClick={() => setView('history')} className={`flex flex-col items-center p-2 rounded-lg ${initialView === 'history' ? 'text-purple-500' : 'text-gray-500 hover:text-gray-300'}`}>
                        <HistoryIcon className="w-6 h-6"/>
                        <span className="text-[10px] mt-1 font-medium">History</span>
                    </button>
                    <button onClick={() => setView('coins')} className={`flex flex-col items-center p-2 rounded-lg ${initialView === 'coins' ? 'text-purple-500' : 'text-gray-500 hover:text-gray-300'}`}>
                        <CoinIcon className="w-6 h-6"/>
                        <span className="text-[10px] mt-1 font-medium">Shop</span>
                    </button>
                     <button onClick={onLogout} className="flex flex-col items-center p-2 rounded-lg text-gray-500 hover:text-red-400">
                        <LogoutIcon className="w-6 h-6"/>
                        <span className="text-[10px] mt-1 font-medium">Logout</span>
                    </button>
                </div>
            </nav>

            {showVipModal && (
                <VipSubscriptionModal 
                    settings={appSettings} 
                    onSelect={handleVipSelect} 
                    onClose={() => setShowVipModal(false)}
                />
            )}

            {selectedPaymentItem && (
                <PaymentModal 
                    pkg={selectedPaymentItem} 
                    user={user} 
                    onClose={() => setSelectedPaymentItem(null)}
                    onGooglePay={handleGooglePay}
                    googlePayReady={googlePayReady}
                />
            )}
        </div>
    );
};

export default Main;