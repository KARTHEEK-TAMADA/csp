import ProfilePage from '../../pages/ProfilePage';
import { ShieldCheck } from 'lucide-react';

export default function AdminSettingsPage() {
  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
        <div className="flex items-center gap-2 text-navy-800 font-bold text-base">
          <ShieldCheck className="w-5 h-5" />
          Security & Governance Policy
        </div>
        <ul className="text-sm text-slate-600 space-y-1.5 list-disc pl-5">
          <li>Public registration creates Citizen accounts only; Staff accounts are provisioned by Admin.</li>
          <li>Admin accounts are seeded via environment configuration and cannot be created publicly.</li>
          <li>Staff access is restricted at the API layer to their assigned Grama Sachivalayam village.</li>
          <li>All passwords use bcrypt hashing; sessions use signed JWT tokens and auth rate limiting.</li>
        </ul>
      </div>

      <ProfilePage />
    </div>
  );
}
