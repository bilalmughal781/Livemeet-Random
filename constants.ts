import { ChatSession, Gender } from './types';

export const APP_NAME = "LiveMeet";

export const COUNTRIES = [
  'United States', 'India', 'Pakistan', 'United Kingdom', 'Canada', 'Australia', 'Germany', 'France'
];

export const GENDER_FILTER_COST = 10;

// Fix: Added missing MOCK_CHAT_HISTORY constant.
export const MOCK_CHAT_HISTORY: ChatSession[] = [
    {
        id: 'session-1',
        partner: {
            id: 'user-3',
            name: 'Chloe',
            gender: Gender.Female,
            age: 22,
            country: 'United Kingdom',
            profilePhotoUrl: 'https://picsum.photos/seed/chloe/200',
            coins: 150,
            isVip: true,
            isBlocked: false,
            createdAt: Date.now() - 86400000 * 2,
            lastLogin: Date.now() - 3600000,
            rating: 4.8,
            ratingCount: 42,
        },
        startTime: Date.now() - 86400000,
        messages: [],
    },
    {
        id: 'session-2',
        partner: {
            id: 'user-4',
            name: 'David',
            gender: Gender.Male,
            age: 31,
            country: 'Australia',
            profilePhotoUrl: 'https://picsum.photos/seed/david/200',
            coins: 20,
            isVip: false,
            isBlocked: false,
            createdAt: Date.now() - 86400000 * 5,
            lastLogin: Date.now() - 86400000,
            rating: 3.5,
            ratingCount: 12,
        },
        startTime: Date.now() - 86400000 * 3,
        messages: [],
    },
];

// Fix: Added missing COIN_PACKAGES constant.
export const COIN_PACKAGES = [
    { amount: 100, bonus: 0, price: 0.99, tag: null },
    { amount: 550, bonus: 50, price: 4.99, tag: 'Popular' },
    { amount: 1200, bonus: 200, price: 9.99, tag: null },
    { amount: 2500, bonus: 500, price: 19.99, tag: 'Best Value' },
    { amount: 6500, bonus: 1500, price: 49.99, tag: null },
    { amount: 15000, bonus: 5000, price: 99.99, tag: null },
];