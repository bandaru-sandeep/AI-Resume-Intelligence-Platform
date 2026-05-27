import React, { useState, useEffect } from 'react';
import { 
  FileCheck2, 
  Loader2, 
  HelpCircle, 
  CheckCircle2, 
  AlertCircle,
  Briefcase,
  Layers,
  ArrowRight,
  TrendingUp,
  Target,
  Sparkles,
  GitBranch
} from 'lucide-react';
import { jobService, resumeService } from '../services/api';

const JobMatch = () => {
  const [latestResume, setLatestResume] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState('');
  const [customJd, setCustomJd] = useState('');
  const [matching, setMatching] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBaseData = async () => {
      try {
        const resumeData = await resumeService.getLatest();
        if (resumeData && resumeData.resume) {
          setLatestResume(resumeData.resume);
        }
        
        const jobsList = await jobService.getJobs();
        setJobs(jobsList);
      } catch (err) {
        console.error('Error fetching base job data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchBaseData();
  }, []);

  const handleMatchSubmit = async (e) => {
    e.preventDefault();
    if (!latestResume) {
      setError('You must upload a resume before you can perform job matches.');
      return;
    }

    if (!selectedJobId && !customJd) {
      setError('Please select a registered job or paste a custom description.');
      return;
    }

    setError('');
    setMatching(true);
    setResult(null);

    const payload = {
      resume_id: latestResume.id,
      job_id: selectedJobId ? parseInt(selectedJobId, 10) : null,
      job_description: selectedJobId ? null : customJd
    };

    try {
      const matchResult = await jobService.matchResume(payload);
      setResult(matchResult);
    } catch (err) {
      setError('Failed to compute semantic match. Verify Python FastAPI is running.');
      console.error(err);
    } finally {
      setMatching(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center flex-1 py-20 space-y-4">
        <Loader2 size={36} className="text-indigo-500 animate-spin" />
        <p className="text-slate-400 text-xs font-semibold tracking-wider uppercase shimmer px-4 py-1.5 rounded-full bg-slate-900/60 border border-slate-800">
          Loading Matching Models...
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-6 py-8 lg:px-10 space-y-8">
      
      {/* Header */}
      <div className="border-b border-slate-900 pb-6">
        <h2 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
          <Target size={18} className="text-indigo-400" />
          <span>Semantic Job Description Matcher</span>
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Perform a semantic vector comparison between your resume and job requirements to generate metric coverage
        </p>
      </div>

      {!latestResume ? (
        /* Empty State */
        <div className="max-w-xl mx-auto my-12 premium-card p-10 text-center space-y-6">
          <div className="bg-amber-500/10 w-16 h-16 rounded-2xl inline-flex items-center justify-center text-amber-500 border border-amber-500/10">
            <AlertCircle size={28} />
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Resume Required</h3>
            <p className="text-xs text-slate-400 leading-relaxed max-w-sm mx-auto">
              You must upload and parse a PDF resume first to construct your technical skills profile before executing comparative job matches.
            </p>
          </div>
          <a
            href="/resume"
            className="btn-primary inline-flex items-center space-x-2 px-5 py-3 text-xs"
          >
            <span>Go to Upload Panel</span>
            <ArrowRight size={14} />
          </a>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left Column: Input Form (1/3 width) */}
          <div className="lg:col-span-1 space-y-6">
            <div className="premium-card p-5 space-y-5">
              <div className="flex items-center space-x-2 text-indigo-400">
                <Briefcase size={16} />
                <h3 className="font-bold text-xs uppercase tracking-wider text-white">Target Job Specs</h3>
              </div>

              <form onSubmit={handleMatchSubmit} className="space-y-4">
                {/* Preschool Preset template select */}
                <div>
                  <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-widest mb-2">Preset Role Templates</label>
                  <select
                    value={selectedJobId}
                    onChange={(e) => {
                      setSelectedJobId(e.target.value);
                      if (e.target.value) setCustomJd('');
                    }}
                    className="w-full px-3.5 py-3 rounded-xl premium-input text-xs font-semibold"
                  >
                    <option value="">-- Custom Description Pasted --</option>
                    {jobs.map((job) => (
                      <option key={job.id} value={job.id}>
                        {job.title} ({job.company})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Paste custom requirements */}
                {!selectedJobId && (
                  <div>
                    <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-widest mb-2">Paste Requirements</label>
                    <textarea
                      rows={10}
                      placeholder="Paste the target job description requirements, skills, and qualifications here..."
                      value={customJd}
                      onChange={(e) => setCustomJd(e.target.value)}
                      className="w-full px-3.5 py-3 rounded-xl premium-input text-xs font-sans leading-relaxed resize-none"
                      required={!selectedJobId}
                    />
                  </div>
                )}

                {error && (
                  <div className="p-3 rounded-xl bg-red-950/10 border border-red-900/20 text-red-400 text-xs flex items-start space-x-2">
                    <AlertCircle size={14} className="flex-shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={matching || (!selectedJobId && !customJd)}
                  className="btn-primary w-full py-3.5 text-xs flex items-center justify-center space-x-2"
                >
                  {matching ? (
                    <>
                      <Loader2 size={12} className="animate-spin" />
                      <span>Matching Vectors...</span>
                    </>
                  ) : (
                    <span>Calculate Alignment</span>
                  )}
                </button>
              </form>
            </div>
          </div>

          {/* Right Column: Comparative result analytics (2/3 width) */}
          <div className="lg:col-span-2 space-y-6">
            {!result ? (
              /* Waiting state */
              <div className="premium-card p-12 text-center text-slate-500 flex flex-col items-center justify-center space-y-3 min-h-[350px]">
                <FileCheck2 size={36} className="text-slate-700" />
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Awaiting Analysis Parameters</p>
                <p className="text-[11px] text-slate-600 max-w-xs leading-relaxed">
                  Submit a preset role or paste a custom description to run dense vector cosine similarity parsing.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                
                {/* Cosine Circular similarity wheel header */}
                <div className="premium-card p-6 flex flex-col sm:flex-row items-center gap-6">
                  {/* Gauge */}
                  <div className="relative w-28 h-28 flex items-center justify-center flex-shrink-0">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r="40" stroke="#0F1322" strokeWidth="6" fill="none" />
                      <circle 
                        cx="50" 
                        cy="50" 
                        r="40" 
                        stroke="#6366F1" 
                        strokeWidth="6" 
                        fill="none" 
                        strokeDasharray={2 * Math.PI * 40}
                        strokeDashoffset={2 * Math.PI * 40 * (1 - result.match_percentage / 100)}
                        strokeLinecap="round"
                        className="transition-all duration-1000 ease-out"
                      />
                    </svg>
                    <div className="absolute text-center">
                      <span className="text-2xl font-extrabold text-white tracking-tight">{result.match_percentage}%</span>
                      <span className="text-[7px] font-bold text-slate-500 uppercase tracking-widest block mt-0.5">Match Index</span>
                    </div>
                  </div>

                  <div className="space-y-2 flex-1">
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center space-x-2">
                      <TrendingUp size={16} className="text-indigo-400" />
                      <span>Mathematical Similarity</span>
                    </h3>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      Dense text representation comparison generated via dense `all-MiniLM-L6-v2` transformer layers matching contextual syntax distance.
                    </p>
                    <div className="text-[10px] font-mono text-indigo-400 bg-slate-950/45 border border-slate-900 px-3 py-1.5 rounded-lg inline-block">
                      Cosine Distance Metric: {result.semantic_similarity}
                    </div>
                  </div>
                </div>

                {/* Metric breakdown cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* F1 */}
                  <div className="premium-card p-4 space-y-2.5">
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block">F1-Score Balance</span>
                    <div className="flex justify-between items-baseline">
                      <span className="text-base font-bold text-white tracking-tight">{Math.round(result.f1_score * 100)}%</span>
                      <span className="text-[10px] text-slate-500 font-mono">({result.f1_score})</span>
                    </div>
                    <p className="text-[10px] text-slate-400 leading-relaxed">Harmonic balance of matching keywords versus profile noise.</p>
                  </div>

                  {/* Precision */}
                  <div className="premium-card p-4 space-y-2.5">
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block">Precision Density</span>
                    <div className="flex justify-between items-baseline">
                      <span className="text-base font-bold text-white tracking-tight">{Math.round(result.precision * 100)}%</span>
                      <span className="text-[10px] text-slate-500 font-mono">({result.precision})</span>
                    </div>
                    <p className="text-[10px] text-slate-400 leading-relaxed">Proportion of your resume skills that overlap with required targets.</p>
                  </div>

                  {/* Recall */}
                  <div className="premium-card p-4 space-y-2.5">
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block">Recall Coverage</span>
                    <div className="flex justify-between items-baseline">
                      <span className="text-base font-bold text-white tracking-tight">{Math.round(result.recall * 100)}%</span>
                      <span className="text-[10px] text-slate-500 font-mono">({result.recall})</span>
                    </div>
                    <p className="text-[10px] text-slate-400 leading-relaxed">Coverage percentage of total required skills listed in the target JD.</p>
                  </div>
                </div>

                {/* Skill overlap tags clouds */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  
                  <div className="premium-card p-5 space-y-3">
                    <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest flex items-center space-x-1.5">
                      <CheckCircle2 size={14} />
                      <span>Taxonomic Matches ({result.matched_skills.length})</span>
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {result.matched_skills.length > 0 ? (
                        result.matched_skills.map((s) => (
                          <span 
                            key={s} 
                            className="text-[9px] font-semibold bg-emerald-950/15 border border-emerald-900/20 text-emerald-400 px-2 py-0.5 rounded-md"
                          >
                            {s}
                          </span>
                        ))
                      ) : (
                        <span className="text-[10px] text-slate-500 italic">No exact overlaps detected.</span>
                      )}
                    </div>
                  </div>

                  <div className="premium-card p-5 space-y-3">
                    <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest flex items-center space-x-1.5">
                      <GitBranch size={14} />
                      <span>Missing Skill Gaps ({result.missing_skills.length})</span>
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {result.missing_skills.length > 0 ? (
                        result.missing_skills.map((s) => (
                          <span 
                            key={s} 
                            className="text-[9px] font-semibold bg-indigo-950/15 border border-indigo-900/20 text-indigo-400 px-2 py-0.5 rounded-md"
                          >
                            {s}
                          </span>
                        ))
                      ) : (
                        <span className="text-[10px] text-slate-500 italic">Perfect skills coverage! Zero gaps.</span>
                      )}
                    </div>
                  </div>

                </div>

              </div>
            )}
          </div>

        </div>
      )}
    </div>
  );
};

export default JobMatch;
