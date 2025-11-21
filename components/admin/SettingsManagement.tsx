import React, { useState, useEffect, useCallback } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { AppSettings } from '../../types';

const SettingsManagement: React.FC = () => {
    const [settings, setSettings] = useState<Partial<AppSettings>>({});
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const settingsDocRef = doc(db, 'settings', 'appConfig');

    const fetchSettings = useCallback(async () => {
        setLoading(true);
        try {
            const docSnap = await getDoc(settingsDocRef);
            if (docSnap.exists()) {
                setSettings(docSnap.data() as AppSettings);
            } else {
                console.log("No settings document found, using defaults.");
            }
        } catch (error) {
            console.error("Error fetching settings:", error);
        } finally {
            setLoading(false);
        }
    }, [settingsDocRef]);

    useEffect(() => {
        fetchSettings();
    }, [fetchSettings]);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            await setDoc(settingsDocRef, settings, { merge: true });
            alert("Settings saved successfully!");
        } catch (error) {
            console.error("Error saving settings:", error);
            alert("Failed to save settings.");
        } finally {
            setSaving(false);
        }
    };
    
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setSettings(prev => ({ ...prev, [name]: Number(value) }));
    };

    const InputField: React.FC<{ name: keyof AppSettings; label: string; description: string }> = ({ name, label, description }) => (
        <div>
            <label htmlFor={name} className="block text-sm font-medium text-gray-300">{label}</label>
            <input
                type="number"
                name={name}
                id={name}
                value={settings[name] || ''}
                onChange={handleChange}
                className="mt-1 block w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md shadow-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 sm:text-sm"
            />
            <p className="mt-1 text-xs text-gray-500">{description}</p>
        </div>
    );

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="w-8 h-8 border-2 border-t-purple-500 border-gray-600 rounded-full animate-spin"></div>
            </div>
        );
    }

    return (
        <div>
            <form onSubmit={handleSave} className="bg-gray-800 p-6 rounded-lg shadow-lg space-y-6 max-w-2xl">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <InputField name="callRatePerMinute" label="Call Rate (Coins/min)" description="Cost in coins for one minute of video call." />
                    <InputField name="dailyLoginReward" label="Daily Login Reward" description="Coins given to users for logging in daily." />
                    <InputField name="referralReward" label="Referral Reward" description="Coins given for a successful user referral." />
                    <InputField name="adReward" label="Ad Watch Reward" description="Coins given for watching a rewarded video ad." />
                    <InputField name="vipPlanMonthly" label="VIP Price - Monthly ($)" description="Monthly subscription price for VIP status." />
                    <InputField name="vipPlanYearly" label="VIP Price - Yearly ($)" description="Yearly subscription price for VIP status." />
                </div>
                
                <div>
                    <button
                        type="submit"
                        disabled={saving}
                        className="w-full md:w-auto px-6 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-semibold rounded-md shadow-sm disabled:bg-gray-600 disabled:cursor-not-allowed"
                    >
                        {saving ? "Saving..." : "Save Settings"}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default SettingsManagement;