import React, { useState, useEffect } from 'react';
import { 
  Sliders, 
  Key, 
  HelpCircle, 
  CheckCircle2, 
  Sparkles,
  Info,
  Terminal,
  Calculator
} from 'lucide-react';

const Settings = () => {
  const [apiKey, setApiKey] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const savedKey = localStorage.getItem('custom_gemini_key') || '';
    setApiKey(savedKey);
  }, []);

  const handleSaveKey = (e) => {
    e.preventDefault();
    if (apiKey.trim()) {
      localStorage.setItem('custom_gemini_key', apiKey.trim());
    } else {
      localStorage.removeItem('custom_gemini_key');
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="flex-1 overflow-y-auto px-6 py-8 lg:px-10 space-y-8">
      
      {/* Header */}
      <div className="border-b border-slate-900 pb-6">
        <h2 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
          <Sliders size={18} className="text-indigo-400" />
          <span>Platform Configurations</span>
        </h2>
        <p className="text-xs text-slate-500 mt-1">Configure credentials and review underlying mathematical NLP pipeline architectures</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Configurations Column (1/3) */}
        <div className="lg:col-span-1 space-y-6">
          <div className="premium-card p-5 space-y-4">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">AI Credentials</h3>
            
            <form onSubmit={handleSaveKey} className="space-y-4">
              <div>
                <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-widest mb-2">Google Gemini API Key</label>
                <div className="relative">
                  <Key size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type="password"
                    placeholder="AIzaSy..."
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 premium-input text-xs font-mono"
                  />
                </div>
                <span className="text-[10px] text-slate-500 mt-2 block leading-relaxed">
                  If left blank, the platform automatically switches to a robust local offline NLP rule synthesizer.
                </span>
              </div>

              {saved && (
                <div className="p-3 rounded-xl bg-emerald-950/15 border border-emerald-900/20 text-emerald-400 text-xs flex items-center space-x-2 animate-fade-in">
                  <CheckCircle2 size={12} />
                  <span>API Key saved locally!</span>
                </div>
              )}

              <button
                type="submit"
                className="btn-primary w-full py-3 text-xs"
              >
                Save Configuration
              </button>
            </form>
          </div>
        </div>

        {/* Underlying Math Column (2/3) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="premium-card p-6 space-y-6">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-2">
              <Calculator size={14} className="text-indigo-400" />
              <span>NLP & Vector Pipeline Mathematical Benchmarks</span>
            </h3>

            <div className="space-y-5 text-xs text-slate-400">
              
              {/* Formula 1 */}
              <div className="bg-slate-950/30 border border-slate-900 p-5 rounded-xl space-y-3">
                <span className="font-semibold text-white flex items-center space-x-2">
                  <span className="text-indigo-400 font-mono">01.</span>
                  <span className="text-xs uppercase tracking-wider">Skills Matching F1-Score Blueprint</span>
                </span>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  F1 score operates as the harmonic mean balancing candidate profile Precision (density of relevant skills) against Recall (overall requested tool coverage).
                </p>
                <div className="bg-slate-950/80 p-4 rounded-lg border border-slate-900 font-mono text-[10px] text-indigo-400 leading-relaxed">
                  Precision = |S_match| / |S_resume|
                  <br />
                  Recall = |S_match| / |S_jd|
                  <br />
                  F1 = 2 * (Precision * Recall) / (Precision + Recall)
                </div>
              </div>

              {/* Formula 2 */}
              <div className="bg-slate-950/30 border border-slate-900 p-5 rounded-xl space-y-3">
                <span className="font-semibold text-white flex items-center space-x-2">
                  <span className="text-indigo-400 font-mono">02.</span>
                  <span className="text-xs uppercase tracking-wider">Semantic Vector Cosine Similarity</span>
                </span>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Vectors represent full text contents transformed into a dense 384-dimensional floating point manifold using local <code>all-MiniLM-L6-v2</code> models.
                </p>
                <div className="bg-slate-950/80 p-4 rounded-lg border border-slate-900 font-mono text-[10px] text-indigo-400 leading-relaxed">
                  Similarity = (A · B) / (||A|| * ||B||)
                </div>
              </div>

              {/* Formula 3 */}
              <div className="bg-slate-950/30 border border-slate-900 p-5 rounded-xl space-y-3">
                <span className="font-semibold text-white flex items-center space-x-2">
                  <span className="text-indigo-400 font-mono">03.</span>
                  <span className="text-xs uppercase tracking-wider">Taxonomic NLP Token Scanner</span>
                </span>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Input pdfs bypass text segmentation using <code>PyMuPDF</code>. Mapped words flow into custom N-gram boundary-sensitive regex models before running POS/NER validations using <code>spaCy</code> token tags.
                </p>
              </div>

            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Settings;
