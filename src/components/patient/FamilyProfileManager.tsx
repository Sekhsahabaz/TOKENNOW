import React, { useState } from 'react';
import {
  Users,
  Plus,
  Trash2,
  Edit2,
  Heart,
  ShieldCheck,
  CheckCircle2,
  X,
  User,
  AlertCircle
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { FamilyMember } from '../../types/index';

export const FamilyProfileManager: React.FC = () => {
  const { familyMembers, addFamilyMember, removeFamilyMember, currentUser, showToast } = useApp();

  const [isAdding, setIsAdding] = useState(false);
  const [name, setName] = useState('');
  const [relation, setRelation] = useState<FamilyMember['relation']>('parent');
  const [age, setAge] = useState<number>(55);
  const [gender, setGender] = useState<'male' | 'female' | 'other'>('female');
  const [bloodGroup, setBloodGroup] = useState('O+');
  const [medicalNotes, setMedicalNotes] = useState('');

  const handleSaveMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || age <= 0) {
      showToast('Validation Error', 'Please enter a valid family member name and age', 'warning');
      return;
    }

    addFamilyMember({
      name: name.trim(),
      relation,
      age: Number(age),
      gender,
      bloodGroup,
      medicalNotes: medicalNotes.trim() || undefined,
    });

    setIsAdding(false);
    setName('');
    setMedicalNotes('');
    showToast('Profile Saved', `${name.trim()} added to your family profiles for quick 1-click booking.`, 'success');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 pb-20" id="family-profile-manager">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            <Users className="w-7 h-7 text-blue-600" />
            <span>Family Health Profiles</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Store patient details for your parents, spouse, or kids for instant 1-click token booking
          </p>
        </div>

        <button
          onClick={() => setIsAdding(true)}
          className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm rounded-xl transition-all shadow-md shadow-blue-500/20 flex items-center gap-2 cursor-pointer self-start sm:self-auto"
          id="btn-add-family-member"
        >
          <Plus className="w-4 h-4" />
          <span>Add Family Member</span>
        </button>
      </div>

      {/* Add Member Form Modal / Drawer */}
      {isAdding && (
        <div className="p-6 bg-white rounded-3xl border border-blue-200 shadow-xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-base font-bold text-slate-900">New Family Profile</h3>
            <button
              onClick={() => setIsAdding(false)}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSaveMember} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Maya Mukherjee"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:bg-white focus:border-blue-500 focus:outline-none"
                  id="input-family-name"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Relationship *</label>
                <select
                  value={relation}
                  onChange={(e) => setRelation(e.target.value as FamilyMember['relation'])}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:bg-white focus:border-blue-500 focus:outline-none"
                >
                  <option value="parent">Parent (Father / Mother)</option>
                  <option value="spouse">Spouse</option>
                  <option value="child">Child (Son / Daughter)</option>
                  <option value="other">Other Relative</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Age *</label>
                <input
                  type="number"
                  required
                  min={1}
                  max={120}
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono focus:bg-white focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Gender *</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as 'male' | 'female' | 'other')}
                  className="w-full px-2.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-blue-500 focus:outline-none"
                >
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Blood Group</label>
                <select
                  value={bloodGroup}
                  onChange={(e) => setBloodGroup(e.target.value)}
                  className="w-full px-2.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-blue-500 focus:outline-none"
                >
                  <option value="A+">A+</option>
                  <option value="A-">A-</option>
                  <option value="B+">B+</option>
                  <option value="B-">B-</option>
                  <option value="O+">O+</option>
                  <option value="O-">O-</option>
                  <option value="AB+">AB+</option>
                  <option value="AB-">AB-</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Known Allergies / Medical Notes (Optional)
              </label>
              <input
                type="text"
                value={medicalNotes}
                onChange={(e) => setMedicalNotes(e.target.value)}
                placeholder="e.g. Diabetics, Penicillin allergy, Hypertension"
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsAdding(false)}
                className="px-4 py-2.5 border border-slate-200 text-slate-600 text-xs font-bold rounded-xl hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-md shadow-blue-500/20 cursor-pointer"
                id="btn-save-family-profile"
              >
                Save Family Profile
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Account Holder Profile Card */}
      {currentUser && (
        <div className="p-5 rounded-3xl bg-blue-50/60 border border-blue-200 flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-bold text-lg">
              {currentUser.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">{currentUser.name}</h3>
                <span className="px-2 py-0.5 bg-blue-600 text-white text-[10px] font-bold uppercase rounded">
                  Primary Account Holder
                </span>
              </div>
              <p className="text-xs text-slate-500 font-mono mt-0.5">+91 {currentUser.phone}</p>
            </div>
          </div>
          <div className="text-xs font-bold text-emerald-700 flex items-center gap-1">
            <CheckCircle2 className="w-4 h-4" />
            <span>Active</span>
          </div>
        </div>
      )}

      {/* Family Members Grid */}
      {familyMembers.length === 0 ? (
        <div className="p-10 text-center rounded-3xl bg-slate-50 border-2 border-dashed border-slate-200 space-y-3">
          <Heart className="w-10 h-10 text-slate-400 mx-auto" />
          <h3 className="text-base font-bold text-slate-900">No additional family profiles yet</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Add parents, children, or spouse so you don't need to re-type their medical info when booking doctor appointments in Purulia.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {familyMembers.map((fam) => (
            <div
              key={fam.id}
              className="p-5 rounded-3xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition-all flex items-start justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h4 className="text-base font-bold text-slate-900">{fam.name}</h4>
                  <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded capitalize">
                    {fam.relation}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  {fam.age} Years • {fam.gender} • Blood Group: <strong className="text-slate-800">{fam.bloodGroup || 'O+'}</strong>
                </p>
                {fam.medicalNotes && (
                  <p className="text-[11px] text-slate-600 bg-slate-50 p-2 rounded-xl border border-slate-100 mt-2">
                    <strong>Notes:</strong> {fam.medicalNotes}
                  </p>
                )}
              </div>

              <button
                onClick={() => {
                  removeFamilyMember(fam.id);
                  showToast('Profile Removed', `${fam.name} removed from your list`, 'info');
                }}
                className="p-2 text-slate-400 hover:text-rose-600 rounded-xl hover:bg-rose-50 transition-colors cursor-pointer"
                title="Remove Member"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
