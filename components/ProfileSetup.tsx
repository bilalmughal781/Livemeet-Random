import React, { useState, useRef } from 'react';
import { UserProfile, Gender } from '../types';
import { COUNTRIES } from '../constants';
import { UserIcon } from './Icons';

interface ProfileSetupProps {
  user: UserProfile;
  onSave: (profile: UserProfile) => void;
}

const ProfileSetupComponent: React.FC<ProfileSetupProps> = ({ user, onSave }) => {
  const [profile, setProfile] = useState<UserProfile>(user);
  const [photoPreview, setPhotoPreview] = useState<string | null>(user.profilePhotoUrl);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setProfile({ ...profile, [e.target.name]: e.target.value });
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result as string);
        setProfile({ ...profile, profilePhotoUrl: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(profile);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-lg p-8 space-y-6 bg-black/40 backdrop-blur-2xl rounded-3xl shadow-2xl border border-white/10 z-10">
        <h2 className="text-3xl font-bold text-center text-white">Complete Your Profile</h2>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="flex flex-col items-center space-y-4">
            <div className="relative group">
              <div className="w-32 h-32 rounded-full bg-gray-700/50 flex items-center justify-center overflow-hidden border-4 border-gray-600/50 group-hover:border-purple-500 transition-colors">
                {photoPreview ? (
                  <img src={photoPreview} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <UserIcon className="w-16 h-16 text-gray-500" />
                )}
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-0 right-0 p-2 bg-purple-600 rounded-full hover:bg-purple-700 transition-colors shadow-lg border-2 border-[#161625]"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.5L16.732 3.732z" />
                </svg>
              </button>
              <input type="file" ref={fileInputRef} onChange={handlePhotoChange} accept="image/*" className="hidden" />
            </div>
          </div>
          
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-400">Name</label>
            <input type="text" name="name" id="name" value={profile.name} onChange={handleChange} required className="mt-1 block w-full px-4 py-3 bg-black/20 border border-white/10 rounded-xl shadow-sm placeholder-gray-500 focus:outline-none focus:ring-purple-500 focus:border-purple-500 text-white" />
          </div>
          
          <div className="flex space-x-4">
            <div className="flex-1">
              <label htmlFor="age" className="block text-sm font-medium text-gray-400">Age</label>
              <input type="number" name="age" id="age" value={profile.age} onChange={handleChange} required className="mt-1 block w-full px-4 py-3 bg-black/20 border border-white/10 rounded-xl shadow-sm placeholder-gray-500 focus:outline-none focus:ring-purple-500 focus:border-purple-500 text-white" />
            </div>
            <div className="flex-1">
              <label htmlFor="gender" className="block text-sm font-medium text-gray-400">Gender</label>
              <select name="gender" id="gender" value={profile.gender} onChange={handleChange} required className="mt-1 block w-full px-4 py-3 bg-black/20 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-purple-500 focus:border-purple-500 appearance-none">
                <option value={Gender.Male} className="bg-gray-800">Male</option>
                <option value={Gender.Female} className="bg-gray-800">Female</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="country" className="block text-sm font-medium text-gray-400">Country</label>
            <select name="country" id="country" value={profile.country} onChange={handleChange} required className="mt-1 block w-full px-4 py-3 bg-black/20 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-purple-500 focus:border-purple-500 appearance-none">
              {COUNTRIES.map(c => <option key={c} value={c} className="bg-gray-800">{c}</option>)}
            </select>
          </div>
          
          <button type="submit" className="w-full py-3 px-4 text-lg font-semibold rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 transition-all duration-300 transform hover:scale-[1.02] shadow-lg hover:shadow-purple-500/30 text-white">
            Save & Continue
          </button>
        </form>
      </div>
    </div>
  );
};

export default ProfileSetupComponent;