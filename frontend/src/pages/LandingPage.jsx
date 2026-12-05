import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  MapPin,
  Lightbulb,
  Droplets,
  Trash2,
  Zap,
  Construction,
  FileCheck2,
  ClipboardCheck,
  Wrench,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  PhoneCall,
  LogOut
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { ROLE_DASHBOARD_PATH } from '../utils/constants';

export default function LandingPage() {
  const { user, logout } = useAuth();
  const [stats, setStats] = useState({
    totalIssues: 0,
    completedIssues: 0,
    totalVillages: 0,
    totalCitizens: 0
  });

  useEffect(() => {
    api
      .get('/reports/public')
      .then((res) => {
        if (res.data?.data) setStats(res.data.data);
      })
      .catch(() => {});
  }, []);

  const steps = [
    {
      num: '01',
      title: 'Report an Issue',
      desc: 'Take a photo, pick the exact village location on the map, and submit in under a minute.',
      icon: MapPin
    },
    {
      num: '02',
      title: 'Staff Reviews the Complaint',
      desc: 'Your Grama Sachivalayam officer receives instant alerts and prioritizes emergencies first.',
      icon: ClipboardCheck
    },
    {
      num: '03',
      title: 'Work Gets Started',
      desc: 'Assigned field staff update progress notes, photos, and transparent fund expenditure.',
      icon: Wrench
    },
    {
      num: '04',
      title: 'Track the Resolution',
      desc: 'Follow live status timelines and verify completion photos once the work is done.',
      icon: FileCheck2
    }
  ];

  const categories = [
    {
      title: 'Roads',
      desc: 'Potholes, damaged village lanes, approach roads, and culverts.',
      icon: Construction,
      color: 'bg-sky-50 text-navy-700'
    },
    {
      title: 'Streetlights',
      desc: 'Non-working LED poles, dark junctions, and feeder faults.',
      icon: Lightbulb,
      color: 'bg-amber-50 text-amber-700'
    },
    {
      title: 'Drainage',
      desc: 'Blocked storm drains, waterlogging, and open canal repairs.',
      icon: Droplets,
      color: 'bg-cyan-50 text-cyan-700'
    },
    {
      title: 'Waste Management',
      desc: 'Garbage accumulation, irregular collection, and dump clearance.',
      icon: Trash2,
      color: 'bg-emerald-50 text-emerald-700'
    },
    {
      title: 'Drinking Water',
      desc: 'Pipeline leaks, contaminated water supply, and handpump repairs.',
      icon: Droplets,
      color: 'bg-blue-50 text-blue-700'
    },
    {
      title: 'Electricity',
      desc: 'Fallen wires, sparking transformers, and urgent power hazards.',
      icon: Zap,
      color: 'bg-red-50 text-red-700'
    }
  ];

  const dashboardPath = user ? ROLE_DASHBOARD_PATH[user.role] : '/register';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-12 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-navy-800 text-white flex items-center justify-center shadow-sm">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <span className="font-bold text-slate-900 text-sm sm:text-base block leading-tight">
                Civic Issue Reporter
              </span>
              <span className="text-[10px] font-medium text-sky-700 hidden sm:block">
                Grama Sachivalayam Citizen Portal
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-5 text-xs font-medium text-slate-600">
            <a href="#home" className="hover:text-navy-800 transition-colors">
              Home
            </a>
            <a href="#about" className="hover:text-navy-800 transition-colors">
              About
            </a>
            <a href="#how-it-works" className="hover:text-navy-800 transition-colors">
              How It Works
            </a>
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  to={dashboardPath}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-800 text-white text-xs font-semibold hover:bg-navy-900 transition-colors"
                >
                  Go to Dashboard
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 text-red-600 border border-red-200 text-xs font-semibold hover:bg-red-100 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Logout
                </button>
              </div>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-navy-800 hover:bg-slate-100 transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-navy-800 text-white hover:bg-navy-900 transition-colors shadow-sm"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="home" className="bg-white border-b border-slate-200">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 lg:py-10 text-center">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-50 text-navy-800 border border-sky-200 text-[11px] font-semibold mb-3">
            <ShieldCheck className="w-3.5 h-3.5 text-sky-600" />
            Transparent Village Governance & Public Services
          </span>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight">
            Your Village, Your Voice, Our Responsibility
          </h1>
          <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl mx-auto">
            Report village problems easily. Help your community become cleaner, safer, and better.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Link
              to={user?.role === 'citizen' ? '/citizen/report' : user ? dashboardPath : '/login'}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy-800 text-white font-semibold text-xs sm:text-sm hover:bg-navy-900 shadow-sm transition-colors"
            >
              Report an Issue
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              to={user ? dashboardPath : '/register'}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-sky-50 text-navy-800 border border-sky-200 font-semibold text-xs sm:text-sm hover:bg-sky-100 transition-colors"
            >
              Get Started
            </Link>
          </div>
        </div>
      </section>

      {/* Statistics Section */}
      <section id="about" className="max-w-6xl mx-auto px-4 sm:px-6 -mt-5 w-full">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'Issues Reported', value: stats.totalIssues, color: 'text-navy-800' },
            { label: 'Issues Resolved', value: stats.completedIssues, color: 'text-emerald-700' },
            { label: 'Connected Villages', value: stats.totalVillages, color: 'text-sky-700' },
            { label: 'Registered Citizens', value: stats.totalCitizens, color: 'text-slate-900' }
          ].map((stat) => (
            <div
              key={stat.label}
              className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm text-center"
            >
              <p className={`text-xl sm:text-2xl font-extrabold ${stat.color}`}>{stat.value}</p>
              <p className="text-[11px] sm:text-xs font-medium text-slate-600 mt-0.5">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="max-w-6xl mx-auto px-4 sm:px-6 py-10 w-full">
        <div className="text-center max-w-xl mx-auto mb-7">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">How It Works</h2>
          <p className="text-slate-600 mt-1 text-xs sm:text-sm">
            A simple four-step process built for every villager to raise and track civic improvements.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.num}
                className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="w-9 h-9 rounded-lg bg-navy-50 text-navy-800 flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-[11px] font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-full">
                    Step {step.num}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-slate-900">{step.title}</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{step.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Issue Categories */}
      <section className="bg-white border-t border-b border-slate-200 py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-xl mx-auto mb-7">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Reportable Village Issues</h2>
            <p className="text-slate-600 mt-1 text-xs sm:text-sm">
              Select the exact category so the responsible Grama Sachivalayam functionary acts immediately.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.map((cat) => {
              const Icon = cat.icon;
              return (
                <div
                  key={cat.title}
                  className="bg-slate-50 rounded-xl border border-slate-200 p-4 hover:bg-white hover:shadow-sm transition-all"
                >
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center mb-2.5 ${cat.color}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">{cat.title}</h3>
                  <p className="text-xs text-slate-600 mt-1">{cat.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-navy-900 text-slate-200 mt-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 grid sm:grid-cols-3 gap-6">
          <div>
            <div className="flex items-center gap-2.5 text-white font-bold text-lg">
              <Building2 className="w-5 h-5 text-sky-400" />
              Civic Issue Reporter
            </div>
            <p className="text-sm text-slate-300 mt-3 leading-relaxed">
              Empowering citizens and Grama Sachivalayam teams with transparent issue resolution and village fund accountability.
            </p>
          </div>

          <div>
            <h4 className="font-semibold text-white text-sm mb-3">Quick Links</h4>
            <ul className="space-y-2 text-sm text-slate-300">
              <li>
                <a href="#home" className="hover:text-white">
                  Home
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="hover:text-white">
                  How It Works
                </a>
              </li>
              <li>
                <Link to="/login" className="hover:text-white">
                  Login
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-white">
                  Citizen Registration
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-white text-sm mb-3">Public Helpline & Governance</h4>
            <p className="text-sm text-slate-300 flex items-center gap-2">
              <PhoneCall className="w-4 h-4 text-sky-400" />
              Grama Sachivalayam Desk: 1902 (Toll-Free)
            </p>
            <p className="text-xs text-slate-400 mt-3 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              Financial records are maintained strictly for local audit transparency.
            </p>
          </div>
        </div>
        <div className="border-t border-navy-800 py-4 text-center text-xs text-slate-400">
          © {new Date().getFullYear()} Civic Issue Reporter • Grama Sachivalayam Portal
        </div>
      </footer>
    </div>
  );
}
