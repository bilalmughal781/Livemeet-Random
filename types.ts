
export enum Gender {
  Male = 'Male',
  Female = 'Female',
  Any = 'Any',
}

export interface UserProfile {
  id: string; // Corresponds to Firebase Auth UID
  name: string;
  gender: Gender;
  age: number;
  country: string;
  profilePhotoUrl: string;
  coins: number;
  isVip: boolean;
  vipExpiry?: number; // Timestamp
  isBlocked: boolean;
  createdAt: number; // Timestamp
  lastLogin: number; // Timestamp
  rating: number;
  ratingCount: number;
}

export interface ChatMessage {
  id:string;
  senderId: string;
  text: string;
  timestamp: number;
}

export interface ChatSession {
  id: string;
  partner: UserProfile;
  startTime: number;
  messages: ChatMessage[];
}

export interface Report {
    id: string;
    reportedUserId: string;
    reporterId: string;
    reason: string;
    timestamp: number;
}

export interface LikeEvent {
    id: string;
    likerId: string;
    likedUserId: string;
    timestamp: number;
}

export interface CallLog {
    id: string;
    callerId: string;
    receiverId: string;
    startTime: number;
    endTime: number;
    durationSeconds: number;
    cost: number;
    status: 'active' | 'ended' | 'missed';
}

export interface Transaction {
    id: string;
    userId: string;
    type: 'purchase' | 'call_fee' | 'daily_reward' | 'referral_reward' | 'ad_reward' | 'admin_add' | 'admin_deduct' | 'vip_subscription';
    amount: number; // Can be positive or negative
    timestamp: number;
    details?: string;
}

export interface Withdrawal {
    id: string;
    userId: string;
    amount: number;
    method: 'JazzCash' | 'Easypaisa';
    accountDetails: string;
    status: 'pending' | 'approved' | 'rejected';
    requestTimestamp: number;
    processedTimestamp?: number;
}

export interface PurchaseRequest {
    id: string;
    userId: string;
    userName: string;
    amount: number; // Coins amount (0 if VIP only)
    itemType: 'coins' | 'vip_monthly' | 'vip_yearly'; // Differentiate purchase type
    price: number; // USD price
    method: 'JazzCash' | 'Easypaisa' | 'card';
    transactionId: string;
    status: 'pending' | 'approved' | 'rejected';
    timestamp: number;
    processedTimestamp?: number;
}

export interface AppSettings {
    callRatePerMinute: number;
    dailyLoginReward: number;
    referralReward: number;
    adReward: number;
    vipPlanMonthly: number;
    vipPlanYearly: number;
}

export type View =
  | 'login'
  | 'profileSetup'
  | 'main'
  | 'searching'
  | 'videochat'
  | 'history'
  | 'settings'
  | 'coins'
  | 'adminLogin'
  | 'adminPanel';
