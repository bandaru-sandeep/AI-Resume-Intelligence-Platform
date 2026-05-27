import React, { useState, useEffect } from 'react';
import { 
  Upload, 
  FileText, 
  Loader2, 
  Award, 
  User, 
  Mail, 
  Phone, 
  Calendar,
  CheckCircle,
  AlertCircle,
  Layers,
  Terminal,
  Activity,
  UserCheck
} from 'lucide-react';
import { resumeService } from '../services/api';

const ResumeUpload = () => {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [uploadStep, setUploadStep] = useState(0); // 0: idle, 1: reading pdf, 2: mapping spacy ner, 3: compiling scores
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('score'); // score, profile, diagnostics

  // Load existing analysis if available on mount
  useEffect(() => {
    const loadLatest = async () => {
      try {
        const latest = await resumeService.getLatest();
        if (latest && latest.resume) {
          setData(latest);
        }
      } catch (err) {
        console.log('No previous resume upload found.');
      }
    };
    loadLatest();
  }, []);

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files[0];
    validateAndSetFile(droppedFile);
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    validateAndSetFile(selectedFile);
  };

  const validateAndSetFile = (selectedFile) => {
    setError('');
    if (!selectedFile) return;

    if (!selectedFile.name.toLowerCase().endsWith('.pdf')) {
      setError('Only PDF resume files are supported.');
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      setError('File size must be less than 5MB.');
      return;
    }

    setFile(selectedFile);
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!file) return;

    setError('');
    setLoading(true);
    setUploadStep(1);
    
    const formData = new FormData();
    formData.append('resume', file);

    // Simulate animated extraction steps for high-end SaaS feel
    const stepInterval = setInterval(() => {
      setUploadStep(prev => (prev < 3 ? prev + 1 : prev));
    }, 1800);

    try {
      const response = await resumeService.uploadResume(formData);
      clearInterval(stepInterval);
      setUploadStep(3);
      setTimeout(() => {
        setData(response);
        setFile(null);
        setLoading(false);
        setUploadStep(0);
      }, 800);
    } catch (err) {
      clearInterval(stepInterval);
      setError(err.response?.data?.error || 'Failed to analyze resume. Verify the python microservice is running.');
      setLoading(false);
      setUploadStep(0);
      console.error(err);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto px-6 py-8 lg:px-10 space-y-8">
      
      {/* Header */}
      <div className="border-b border-slate-900 pb-6">
        <h2 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
          <Layers size={18} className="text-indigo-400" />
          <span>Resume Parser & ATS Analyzer</span>
        </h2>
        <p className="text-xs text-slate-500 mt-1">Upload PDF to execute taxonomic extraction and formatting quality diagnostics</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Side: Upload console */}
        <div className="lg:col-span-1 space-y-6">
          <div className="premium-card p-5 space-y-4">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">Upload Stream</h3>
            
            <form onSubmit={handleUploadSubmit} className="space-y-4">
              <div
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                onClick={() => !loading && document.getElementById('resumeFileInput').click()}
                className={`
                  border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer transition-all bg-slate-950/10
                  ${loading ? 'opacity-40 pointer-events-none border-slate-800' : 'border-slate-800 hover:border-indigo-500/50 hover:bg-slate-950/20'}
                `}
              >
                <input
                  id="resumeFileInput"
                  type="file"
                  accept=".pdf"
                  className="hidden"
                  onChange={handleFileChange}
                  disabled={loading}
                />
                
                <Upload size={28} className="text-slate-500 mb-3" />
                <span className="text-xs font-bold text-slate-300 text-center truncate max-w-full px-2">
                  {file ? file.name : 'Select or drag PDF here'}
                </span>
                <span className="text-[10px] text-slate-600 mt-1">PDF format only (Max 5MB)</span>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-950/10 border border-red-900/20 text-red-400 text-xs flex items-start space-x-2">
                  <AlertCircle size={14} className="flex-shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{error}</span>
                </div>
              )}

              {loading && (
                <div className="space-y-2 py-1">
                  <div className="flex justify-between items-center text-[10px] font-bold text-indigo-400 uppercase tracking-widest px-1">
                    <span>
                      {uploadStep === 1 && "Reading PDF byte streams..."}
                      {uploadStep === 2 && "SPA Cy taxonomic NER classifier..."}
                      {uploadStep === 3 && "Calculating parameter scores..."}
                    </span>
                    <span>{uploadStep * 33}%</span>
                  </div>
                  {/* Linear animated progress bar */}
                  <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                    <div 
                      className="h-full bg-indigo-500 rounded-full transition-all duration-500 ease-out shimmer"
                      style={{ width: `${uploadStep * 33}%` }}
                    ></div>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={!file || loading}
                className="btn-primary w-full py-3 text-xs flex items-center justify-center space-x-2"
              >
                {loading ? (
                  <>
                    <Loader2 size={12} className="animate-spin" />
                    <span>Analyzing Document...</span>
                  </>
                ) : (
                  <span>Launch NLP Pipeline</span>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Right Side: Results console */}
        <div className="lg:col-span-2 space-y-6">
          {!data ? (
            /* Empty State */
            <div className="premium-card p-12 text-center text-slate-500 flex flex-col items-center justify-center space-y-3 min-h-[350px]">
              <FileText size={36} className="text-slate-700" />
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Awaiting Payload</p>
              <p className="text-[11px] text-slate-600 max-w-xs leading-relaxed">
                Extracted contact metadata, classified skill taxonomy clouds, and formatting quality scores will populate here.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              
              {/* Tab Navigation */}
              <div className="flex bg-slate-950 border border-slate-900 p-1 rounded-xl max-w-sm">
                {['score', 'profile', 'diagnostics'].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`
                      flex-1 py-2 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all
                      ${activeTab === tab 
                        ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-500/15' 
                        : 'text-slate-500 hover:text-slate-300'
                      }
                    `}
                  >
                    {tab === 'score' ? 'ATS Matrix' : tab === 'profile' ? 'Profile' : 'Diagnostics'}
                  </button>
                ))}
              </div>

              {/* Tab 1: ATS Matrix */}
              {activeTab === 'score' && (
                <div className="space-y-6">
                  
                  {/* Score KPI header */}
                  <div className="premium-card p-6 flex flex-col sm:flex-row items-center justify-between gap-6">
                    <div className="flex items-center space-x-4">
                      <div className="bg-indigo-600/10 p-3.5 rounded-2xl text-indigo-400 border border-indigo-500/10 flex-shrink-0">
                        <Award size={28} />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-white uppercase tracking-wider">ATS Score Grading</h3>
                        <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">Aggregate result generated from section weight breakdowns</p>
                      </div>
                    </div>
                    <div className="text-center sm:text-right">
                      <span className="text-4xl font-extrabold text-white leading-none tracking-tight">
                        {data.ats_evaluation?.ats_score || 0}
                      </span>
                      <span className="text-[9px] font-extrabold text-indigo-400 uppercase tracking-widest mt-1 block">
                        Platform Grade
                      </span>
                    </div>
                  </div>

                  {/* Grid cards for breakdown details */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {Object.entries(data.ats_evaluation?.breakdown || {}).map(([key, value]) => {
                      const label = key
                        .split('_')
                        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
                        .join(' ');
                      
                      return (
                        <div key={key} className="premium-card p-4 space-y-3">
                          <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block">{label}</span>
                          <div className="flex justify-between items-baseline">
                            <span className="text-lg font-bold text-white tracking-tight">{value}</span>
                            <span className="text-[10px] text-slate-600 font-bold">/ 100</span>
                          </div>
                          
                          {/* Mini Progress Bar */}
                          <div className="w-full bg-slate-950 h-1 rounded-full overflow-hidden border border-slate-900">
                            <div 
                              className={`h-full rounded-full ${value >= 80 ? 'bg-emerald-500' : value >= 50 ? 'bg-amber-500' : 'bg-indigo-500'}`} 
                              style={{ width: `${value}%` }}
                            ></div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Diagnostic lists */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    
                    <div className="premium-card p-5 space-y-3">
                      <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest flex items-center space-x-1.5">
                        <CheckCircle size={14} />
                        <span>Strengths Discovered</span>
                      </span>
                      <div className="space-y-2">
                        {data.ats_evaluation?.strengths?.map((s, i) => (
                          <div key={i} className="text-[11px] text-slate-300 flex items-start space-x-2 bg-slate-950/20 border border-slate-900 p-2.5 rounded-xl">
                            <span className="text-emerald-500 flex-shrink-0 font-bold">✓</span>
                            <span>{s}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="premium-card p-5 space-y-3">
                      <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest flex items-center space-x-1.5">
                        <AlertCircle size={14} />
                        <span>Optimizations Suggested</span>
                      </span>
                      <div className="space-y-2">
                        {data.ats_evaluation?.improvements?.map((imp, i) => (
                          <div key={i} className="text-[11px] text-slate-300 flex items-start space-x-2 bg-slate-950/20 border border-slate-900 p-2.5 rounded-xl">
                            <span className="text-indigo-400 flex-shrink-0 font-bold">!</span>
                            <span>{imp}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                  </div>

                </div>
              )}

              {/* Tab 2: Extracted Profile */}
              {activeTab === 'profile' && (
                <div className="premium-card p-6 space-y-6">
                  
                  {/* Contact metadata grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-6 border-b border-slate-900">
                    <div className="flex items-center space-x-3 text-xs bg-slate-950/30 border border-slate-900 p-3 rounded-xl">
                      <UserCheck size={16} className="text-indigo-400 flex-shrink-0" />
                      <div className="min-w-0">
                        <span className="text-[9px] text-slate-500 uppercase tracking-wider block">Candidate</span>
                        <span className="font-semibold text-slate-200 truncate block">{data.resume?.parsed_profile?.name || 'N/A'}</span>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3 text-xs bg-slate-950/30 border border-slate-900 p-3 rounded-xl">
                      <Mail size={16} className="text-indigo-400 flex-shrink-0" />
                      <div className="min-w-0">
                        <span className="text-[9px] text-slate-500 uppercase tracking-wider block">Email Address</span>
                        <span className="font-semibold text-slate-200 truncate block">{data.resume?.parsed_profile?.email || 'N/A'}</span>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3 text-xs bg-slate-950/30 border border-slate-900 p-3 rounded-xl">
                      <Phone size={16} className="text-indigo-400 flex-shrink-0" />
                      <div className="min-w-0">
                        <span className="text-[9px] text-slate-500 uppercase tracking-wider block">Contact Phone</span>
                        <span className="font-semibold text-slate-200 truncate block">{data.resume?.parsed_profile?.phone || 'N/A'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Mapped domain skills clouds */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-2">
                      <Layers size={14} className="text-indigo-400" />
                      <span>Classified Skill Taxonomies</span>
                    </h4>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {Object.entries(data.resume?.parsed_profile?.skills_by_domain || {}).map(([domain, skills]) => (
                        <div key={domain} className="bg-slate-950/20 border border-slate-900 p-4 rounded-xl space-y-2">
                          <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider block">{domain}</span>
                          <div className="flex flex-wrap gap-1.5">
                            {skills.map((skill) => (
                              <span 
                                key={skill} 
                                className="text-[9px] font-semibold bg-slate-900 border border-slate-800 text-slate-400 px-2 py-0.5 rounded-md hover:text-indigo-400 hover:border-indigo-500/20 transition-all cursor-default"
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Work and Study contextual panels with timeline look */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-900">
                    <div className="space-y-2">
                      <h4 className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest block">Work History Extract</h4>
                      <div className="bg-slate-950/30 border border-slate-900 p-4 rounded-xl max-h-48 overflow-y-auto text-[11px] text-slate-400 whitespace-pre-line leading-relaxed scrollbar">
                        {data.resume?.parsed_profile?.experience || 'Not parsed'}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest block">Academic Credentials</h4>
                      <div className="bg-slate-950/30 border border-slate-900 p-4 rounded-xl max-h-48 overflow-y-auto text-[11px] text-slate-400 whitespace-pre-line leading-relaxed scrollbar">
                        {data.resume?.parsed_profile?.education || 'Not parsed'}
                      </div>
                    </div>
                  </div>

                </div>
              )}

              {/* Tab 3: Diagnostics */}
              {activeTab === 'diagnostics' && (
                <div className="premium-card p-6 space-y-6">
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-2">
                    <Terminal size={14} className="text-indigo-400" />
                    <span>Raw Parser Logs</span>
                  </h3>

                  {/* Quantitative telemetry */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="bg-slate-950/30 border border-slate-900 p-4 rounded-xl flex items-center justify-between">
                      <div>
                        <span className="text-xs text-slate-300 font-semibold">Metrics Density</span>
                        <p className="text-[10px] text-slate-500 mt-0.5">Numeric KPIs mapped in bullet points</p>
                      </div>
                      <span className="text-2xl font-extrabold text-indigo-400">{data.ats_evaluation?.quantifiable_metrics_count || 0}</span>
                    </div>

                    <div className="bg-slate-950/30 border border-slate-900 p-4 rounded-xl flex items-center justify-between">
                      <div>
                        <span className="text-xs text-slate-300 font-semibold">Active Action Verbs</span>
                        <p className="text-[10px] text-slate-500 mt-0.5">Spearheaded, designed, optimized, etc.</p>
                      </div>
                      <span className="text-2xl font-extrabold text-emerald-400">{data.ats_evaluation?.impact_verbs_count || 0}</span>
                    </div>
                  </div>

                  {/* Full Text area */}
                  <div className="space-y-2">
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block">Raw Parsed Unicode Text Stream</span>
                    <div className="bg-slate-950 border border-slate-900 p-4 rounded-xl text-[9px] font-mono text-slate-500 max-h-56 overflow-y-auto whitespace-pre-wrap leading-relaxed scrollbar">
                      {data.resume?.parsed_profile?.raw_text || 'No text extracted.'}
                    </div>
                  </div>

                </div>
              )}

            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default ResumeUpload;
