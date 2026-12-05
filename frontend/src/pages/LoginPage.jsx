import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, LogIn, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROLE_DASHBOARD_PATH } from '../utils/constants';
import { AlertMessage } from '../components/LoadingState';

export default function LoginPage() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(identifier, password);
      navigate(ROLE_DASHBOARD_PATH[user.role] || '/', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to sign in. Check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (email, pass) => {
    setIdentifier(email);
    setPassword(pass);
    setError('');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-6 px-4">
      <div className="max-w-sm w-full mx-auto">
        <Link to="/" className="flex items-center justify-center gap-2 mb-4">
          <div className="w-8 h-8 rounded-lg bg-navy-800 text-white flex items-center justify-center">
            <Building2 className="w-4 h-4" />
          </div>
          <span className="text-base font-bold text-slate-900">Civic Issue Reporter</span>
        </Link>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <h1 className="text-lg font-bold text-slate-900">Sign In</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Sign in with your email or mobile number.
          </p>

          {error && (
            <div className="mt-3">
              <AlertMessage type="error" message={error} onClose={() => setError('')} />
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Email or Mobile Number
              </label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Email or 10-digit mobile"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-navy-600 focus:border-navy-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full px-3 py-2 pr-9 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-navy-600 focus:border-navy-600"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 rounded-lg bg-navy-800 text-white font-semibold text-sm hover:bg-navy-900 disabled:opacity-60 transition-colors"
            >
              <LogIn className="w-4 h-4" />
              {submitting ? 'Signing in...' : 'Login'}
            </button>
          </form>

          <p className="mt-3.5 text-center text-xs text-slate-600">
            New villager?{' '}
            <Link to="/register" className="font-semibold text-navy-700 hover:underline">
              Create Citizen Account
            </Link>
          </p>

          {/* Seeded Demo Quick-Fill */}
          <div className="mt-4 pt-3.5 border-t border-slate-200">
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2">
              Demo Accounts
            </p>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <button
                type="button"
                onClick={() => fillDemo('ravi.citizen@example.com', 'Citizen@123')}
                className="px-2 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-sky-50 font-medium text-slate-700"
              >
                Citizen
              </button>
              <button
                type="button"
                onClick={() => fillDemo('staff.mangalagiri@gramaseva.gov.in', 'Staff@12345')}
                className="px-2 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-sky-50 font-medium text-slate-700"
              >
                Staff
              </button>
              <button
                type="button"
                onClick={() => fillDemo('admin@gramaseva.gov.in', 'Admin@12345')}
                className="px-2 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-sky-50 font-medium text-slate-700"
              >
                Admin
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
