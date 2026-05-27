import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  FileText, 
  TrendingUp, 
  Award, 
  CheckCircle2, 
  AlertCircle,
  FileCheck2, 
  ShieldAlert, 
  PlusCircle, 
  ArrowRight,
  Loader2,
  Sparkles,
  Zap,
  Activity,
  FolderOpen
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar
} from 'recharts';
import { dashboardService } from '../services/api';

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const data = await dashboardService.getStats();
        setStats(data);
      } catch (err) {
        setError('Failed to load dashboard metrics. Ensure the backend gateway and AI services are running.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center flex-1 py-20 space-y-4">
        <Loader2 size={36} className="text-indigo-500 animate-spin" />
        <p className="text-slate-400 text-xs font-semibold tracking-wider uppercase shimmer px-4 py-1.5 rounded-full bg-slate-900/60 border border-slate-800">
          Syncing Telemetry Metrics...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-xl mx-auto mt-16 p-6 rounded-2xl bg-red-950/10 border border-red-900/20 text-red-400">
        <div className="flex items-center space-x-3 mb-3">
          <ShieldAlert size={22} className="text-red-500" />
          <h3 className="font-bold text-sm uppercase tracking-wider">Gateway Link Offline</h3>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed mb-4">{error}</p>
        <button 
          onClick={() => window.location.reload()} 
          className="px-4 py-2 text-xs font-bold bg-red-900/20 border border-red-800/40 text-red-200 rounded-xl hover:bg-red-900/30 transition-all"
        >
          Retry Gateway Handshake
        </button>
      </div>
    );
  }

  const { hasResume, latestResume, charts } = stats;

  let radarData = [];
  if (latestResume && latestResume.parsed_profile && latestResume.parsed_profile.skills_by_domain) {
    radarData = Object.entries(latestResume.parsed_profile.skills_by_domain).map(([domain, list]) => ({
      subject: domain.split(' ')[0],
      A: list.length,
      fullMark: 10
    }));
  }

  return (
    <div className="flex-1 overflow-y-auto px-6 py-8 lg:px-10 space-y-8">
      
      {/* Header Panel */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-900 pb-6">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
            <Zap size={18} className="text-indigo-400 animate-pulse" />
            <span>Workspace Terminal</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">Aggregated statistics derived from taxonomic parser evaluations</p>
        </div>
        
        {hasResume && (
          <Link
            to="/resume"
            className="btn-primary px-4 py-2.5 text-xs flex items-center space-x-2 w-fit"
          >
            <PlusCircle size={14} />
            <span>Upload New Resume</span>
          </Link>
        )}
      </div>

      {!hasResume ? (
        /* Vercel-like Minimalist Empty State */
        <div className="max-w-xl mx-auto my-12 premium-card p-10 text-center space-y-6">
          <div className="bg-indigo-600/10 w-16 h-16 rounded-2xl inline-flex items-center justify-center text-indigo-400 border border-indigo-500/10">
            <FileText size={28} />
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">No Profile Extracted</h3>
            <p className="text-xs text-slate-400 leading-relaxed max-w-sm mx-auto">
              Ready to construct your taxonomic profile? Upload a PDF resume to initialize the spacy NLP skill classifier and score diagnostics.
            </p>
          </div>
          <Link
            to="/resume"
            className="btn-primary inline-flex items-center space-x-2 px-5 py-3 text-xs"
          >
            <span>Analyze Resume Now</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      ) : (
        <>
          {/* KPI Dashboard Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            {/* KPI 1: Overall ATS Score */}
            <div className="premium-card p-5 flex items-center space-x-4">
              <div className="p-3 rounded-xl bg-indigo-600/10 text-indigo-400 border border-indigo-500/10">
                <Award size={20} />
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Latest ATS Score</span>
                <div className="flex items-baseline space-x-1.5 mt-1">
                  <span className="text-2xl font-bold text-white tracking-tight">{latestResume.ats_score || 0}</span>
                  <span className="text-[10px] text-slate-600 font-bold">/ 100</span>
                </div>
              </div>
            </div>

            {/* KPI 2: Skills Count */}
            <div className="premium-card p-5 flex items-center space-x-4">
              <div className="p-3 rounded-xl bg-emerald-600/10 text-emerald-400 border border-emerald-500/10">
                <FileCheck2 size={20} />
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Classified Skills</span>
                <div className="flex items-baseline space-x-1.5 mt-1">
                  <span className="text-2xl font-bold text-white tracking-tight">
                    {latestResume.parsed_profile?.skills?.length || 0}
                  </span>
                  <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-widest">Matched</span>
                </div>
              </div>
            </div>

            {/* KPI 3: Experience Years */}
            <div className="premium-card p-5 flex items-center space-x-4">
              <div className="p-3 rounded-xl bg-amber-600/10 text-amber-400 border border-amber-500/10">
                <Activity size={20} />
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Experience Level</span>
                <div className="flex items-baseline space-x-1.5 mt-1">
                  <span className="text-2xl font-bold text-white tracking-tight">
                    {latestResume.parsed_profile?.years_of_experience || 0}
                  </span>
                  <span className="text-[10px] text-amber-400 font-bold uppercase tracking-widest">Years</span>
                </div>
              </div>
            </div>

            {/* KPI 4: Skill Domains */}
            <div className="premium-card p-5 flex items-center space-x-4">
              <div className="p-3 rounded-xl bg-purple-600/10 text-purple-400 border border-purple-500/10">
                <FolderOpen size={20} />
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Skill Domains</span>
                <div className="flex items-baseline space-x-1.5 mt-1">
                  <span className="text-2xl font-bold text-white tracking-tight">
                    {Object.keys(latestResume.parsed_profile?.skills_by_domain || {}).length || 0}
                  </span>
                  <span className="text-[10px] text-purple-400 font-bold uppercase tracking-widest">Domains</span>
                </div>
              </div>
            </div>
          </div>

          {/* Charts section with minimalist, high-contrast borders */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Chart 1: ATS Trend */}
            <div className="premium-card p-6 lg:col-span-2 space-y-4">
              <div>
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">ATS Score Telemetry</h3>
                <p className="text-[10px] text-slate-500 mt-0.5">Tracking grading changes across the last 5 resume uploads</p>
              </div>
              
              <div className="h-64 mt-2">
                {charts.atsTrends.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={charts.atsTrends}>
                      <defs>
                        <linearGradient id="atsGlow" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#6366F1" stopOpacity={0.12}/>
                          <stop offset="95%" stopColor="#6366F1" stopOpacity={0.0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#121625" vertical={false} />
                      <XAxis dataKey="name" stroke="#475569" fontSize={9} tickLine={false} />
                      <YAxis stroke="#475569" fontSize={9} domain={[0, 100]} axisLine={false} tickLine={false} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#0B0E17', borderColor: '#1E293B', color: '#F8FAFC', borderRadius: '12px', fontSize: '10px' }}
                        itemStyle={{ color: '#818CF8' }}
                      />
                      <Area type="monotone" dataKey="score" stroke="#6366F1" strokeWidth={2} fillOpacity={1} fill="url(#atsGlow)" />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-full text-slate-500 text-xs font-semibold">
                    Not enough trend telemetry data available.
                  </div>
                )}
              </div>
            </div>

            {/* Chart 2: Domain strength */}
            <div className="premium-card p-6 space-y-4">
              <div>
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">Taxonomy Mapping</h3>
                <p className="text-[10px] text-slate-500 mt-0.5">Distribution density of skills across tech divisions</p>
              </div>
              
              <div className="h-64 flex items-center justify-center">
                {radarData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" radius="70%" data={radarData}>
                      <PolarGrid stroke="#1E293B" />
                      <PolarAngleAxis dataKey="subject" stroke="#64748B" fontSize={8} />
                      <PolarRadiusAxis angle={30} domain={[0, 10]} stroke="#475569" fontSize={7} />
                      <Radar name="Skills Profile" dataKey="A" stroke="#10B981" fill="#10B981" fillOpacity={0.06} />
                    </RadarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="text-slate-500 text-xs font-semibold">No taxonomic profile parsed.</div>
                )}
              </div>
            </div>
          </div>

          {/* AI Insights & Diagnostics Panel (Linear style side-by-side lists) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Left side: Strengths */}
            <div className="premium-card p-6 space-y-4">
              <div className="flex items-center space-x-2 text-emerald-400">
                <CheckCircle2 size={16} />
                <h3 className="font-bold text-xs uppercase tracking-wider text-white">Extracted Strengths</h3>
              </div>
              <div className="space-y-2">
                {latestResume.strengths && latestResume.strengths.length > 0 ? (
                  latestResume.strengths.map((str, idx) => (
                    <div 
                      key={idx} 
                      className="text-xs text-slate-300 flex items-start space-x-3 bg-slate-950/20 border border-slate-900 p-3 rounded-xl transition-all hover:bg-slate-950/40"
                    >
                      <span className="inline-flex w-4 h-4 rounded-md bg-emerald-500/10 text-emerald-400 text-[10px] font-bold items-center justify-center mt-0.5 border border-emerald-500/20 flex-shrink-0">✓</span>
                      <span className="leading-relaxed">{str}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500 italic">No specific strengths parsed. Include rich experience details.</p>
                )}
              </div>
            </div>

            {/* Right side: ATS Recommendations */}
            <div className="premium-card p-6 space-y-4">
              <div className="flex items-center space-x-2 text-indigo-400">
                <AlertCircle size={16} />
                <h3 className="font-bold text-xs uppercase tracking-wider text-white">AI Diagnostics & Gaps</h3>
              </div>
              <div className="space-y-2">
                {latestResume.improvements && latestResume.improvements.length > 0 ? (
                  latestResume.improvements.map((imp, idx) => (
                    <div 
                      key={idx} 
                      className="text-xs text-slate-300 flex items-start space-x-3 bg-slate-950/20 border border-slate-900 p-3 rounded-xl transition-all hover:bg-slate-950/40"
                    >
                      <span className="inline-flex w-4 h-4 rounded-md bg-indigo-500/10 text-indigo-400 text-[10px] font-bold items-center justify-center mt-0.5 border border-indigo-500/20 flex-shrink-0">!</span>
                      <span className="leading-relaxed">{imp}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500 italic">No diagnostic items reported. Your formatting is outstanding.</p>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Dashboard;
