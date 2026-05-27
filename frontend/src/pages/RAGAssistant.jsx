import React, { useState, useEffect, useRef } from 'react';
import { 
  Send, 
  MessageSquareCode, 
  Sparkles, 
  Loader2, 
  FileText,
  AlertCircle,
  Database,
  Search,
  BookOpen,
  Info
} from 'lucide-react';
import { ragService, resumeService } from '../services/api';

const RAGAssistant = () => {
  const [latestResume, setLatestResume] = useState(null);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([]);
  const [baseLoading, setBaseLoading] = useState(true);
  const [selectedCitation, setSelectedCitation] = useState(null);
  
  const chatBottomRef = useRef(null);

  const suggestionPrompts = [
    "Why is my ATS score low?",
    "What core tools am I missing?",
    "Summarize my backend experience in 3 bullets.",
    "List my top technical domains."
  ];

  useEffect(() => {
    const fetchLatest = async () => {
      try {
        const resumeData = await resumeService.getLatest();
        if (resumeData && resumeData.resume) {
          setLatestResume(resumeData.resume);
          setMessages([
            {
              sender: 'ai',
              text: `Hello! I am your **Resume Knowledge Assistant**. I have parsed your document **"${resumeData.resume.file_name}"** and fully indexed its contexts into a local semantic RAG vector database.
              
You can query specific sections, request formatting suggestions, or analyze JD skill alignments. What would you like to investigate?`,
              source: 'System-Init',
              chunks: 0
            }
          ]);
        }
      } catch (err) {
        console.error('No previous upload parsed:', err);
      } finally {
        setBaseLoading(false);
      }
    };
    fetchLatest();
  }, []);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async (customQuery) => {
    const activeQuery = customQuery || query;
    if (!activeQuery.trim() || !latestResume) return;

    setMessages(prev => [...prev, { sender: 'user', text: activeQuery }]);
    setQuery('');
    setLoading(true);

    try {
      const customApiKey = localStorage.getItem('custom_gemini_key') || '';
      const response = await ragService.chat({
        resume_id: latestResume.id,
        query: activeQuery,
        custom_api_key: customApiKey
      });

      setMessages(prev => [...prev, {
        sender: 'ai',
        text: response.response,
        source: response.source,
        chunks: response.retrieved_chunks_count
      }]);
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, {
        sender: 'ai',
        text: 'Failed to retrieve context. Please check if the FastAPI AI service is active.',
        source: 'Error-Gate',
        chunks: 0
      }]);
    } finally {
      setLoading(false);
    }
  };

  if (baseLoading) {
    return (
      <div className="flex flex-col items-center justify-center flex-1 py-20 space-y-4">
        <Loader2 size={36} className="text-indigo-500 animate-spin" />
        <p className="text-slate-400 text-xs font-semibold tracking-wider uppercase shimmer px-4 py-1.5 rounded-full bg-slate-900/60 border border-slate-800">
          Syncing Vector Indexes...
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-hidden px-6 py-6 lg:px-10 flex flex-col h-[calc(100vh-100px)]">
      
      {/* Header */}
      <div className="border-b border-slate-900 pb-4 mb-4 flex-shrink-0">
        <h2 className="text-lg font-bold text-white tracking-tight flex items-center space-x-2">
          <MessageSquareCode size={18} className="text-indigo-400" />
          <span>Resume Knowledge Assistant</span>
        </h2>
        <p className="text-[10px] text-slate-500 mt-0.5">Perform context-driven natural language queries on your uploaded resume files</p>
      </div>

      {!latestResume ? (
        /* Empty State */
        <div className="max-w-xl mx-auto my-auto premium-card p-10 text-center space-y-6">
          <div className="bg-amber-500/10 w-16 h-16 rounded-2xl inline-flex items-center justify-center text-amber-500 border border-amber-500/10">
            <AlertCircle size={28} />
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Index Payload Required</h3>
            <p className="text-xs text-slate-400 leading-relaxed max-w-sm mx-auto">
              You must upload a PDF resume first to enable the semantic vector search RAG chat engine.
            </p>
          </div>
          <a
            href="/resume"
            className="btn-primary inline-flex items-center space-x-2 px-5 py-3 text-xs"
          >
            <span>Upload Resume</span>
            <ArrowRight size={14} />
          </a>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 flex-1 min-h-0">
          
          {/* Left Console: Chat stream */}
          <div className="lg:col-span-3 flex flex-col h-full premium-card overflow-hidden">
            
            {/* Messages Scroll Panel */}
            <div className="flex-1 p-6 overflow-y-auto space-y-4 min-h-0 scrollbar">
              {messages.map((msg, idx) => (
                <div 
                  key={idx} 
                  className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`
                    max-w-[85%] rounded-2xl px-5 py-4 border shadow-sm text-xs leading-relaxed
                    ${msg.sender === 'user' 
                      ? 'bg-indigo-600 border-indigo-500 text-white rounded-tr-none' 
                      : 'bg-slate-900/40 border-slate-900 text-slate-200 rounded-tl-none whitespace-pre-wrap'
                    }
                  `}>
                    
                    {/* Render helper support basic markdown bullets */}
                    <div>
                      {msg.text.split('\n').map((line, lIdx) => {
                        if (line.trim().startsWith('*') || line.trim().startsWith('-')) {
                          return (
                            <li key={lIdx} className="ml-4 list-disc my-1 text-slate-300">
                              {line.replace(/^[\*\-]\s*/, '')}
                            </li>
                          );
                        }
                        if (line.trim().startsWith('###')) {
                          return (
                            <h4 key={lIdx} className="font-bold text-white mt-4 mb-2 text-xs uppercase tracking-wider">
                              {line.replace(/^###\s*/, '')}
                            </h4>
                          );
                        }
                        if (line.trim().startsWith('**') && line.trim().endsWith('**')) {
                          return (
                            <p key={lIdx} className="font-bold text-white my-1">
                              {line.replace(/\*\*/g, '')}
                            </p>
                          );
                        }
                        return <p key={lIdx} className="my-1.5">{line}</p>;
                      })}
                    </div>

                    {/* Metadata Footer */}
                    {msg.sender === 'ai' && (
                      <div className="mt-4 pt-3 border-t border-slate-900 flex items-center justify-between text-[9px] font-mono text-slate-500">
                        <span className="flex items-center space-x-1.5">
                          <Database size={10} className="text-slate-600" />
                          <span>Context: {msg.source}</span>
                        </span>
                        {msg.chunks > 0 && (
                          <button 
                            onClick={() => setSelectedCitation({ text: `RAG search retrieved ${msg.chunks} distinct chunks matching context. Index models are highly optimized.` })}
                            className="text-indigo-400 hover:underline font-bold"
                          >
                            Retrieve Citations ({msg.chunks})
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              
              {loading && (
                <div className="flex justify-start">
                  <div className="bg-slate-900/30 border border-slate-900 rounded-2xl rounded-tl-none px-5 py-4 flex items-center space-x-3 text-xs text-slate-400">
                    <Loader2 size={12} className="animate-spin text-indigo-500" />
                    <span className="shimmer">Querying local vector database...</span>
                  </div>
                </div>
              )}
              <div ref={chatBottomRef} />
            </div>

            {/* Suggetions Area */}
            {messages.length < 3 && (
              <div className="px-6 py-3 border-t border-slate-900/60 bg-slate-950/20 flex flex-wrap gap-2 flex-shrink-0">
                {suggestionPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    onClick={() => handleSend(prompt)}
                    className="text-[10px] font-semibold bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-slate-200 px-3.5 py-2 rounded-full transition-all"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {/* Send Message Input form */}
            <div className="p-4 border-t border-slate-900 bg-slate-950/40 flex-shrink-0">
              <form 
                onSubmit={(e) => { e.preventDefault(); handleSend(); }}
                className="flex items-center space-x-3"
              >
                <input
                  type="text"
                  placeholder="Ask a question about your parsed details or skill coverage gaps..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="flex-1 px-4 py-3 rounded-xl premium-input text-xs"
                  disabled={loading}
                />
                <button
                  type="submit"
                  disabled={!query.trim() || loading}
                  className="btn-primary p-3 rounded-xl flex items-center justify-center"
                >
                  <Send size={14} />
                </button>
              </form>
            </div>

          </div>

          {/* Right Column: RAG context index explanations (1/4 width) */}
          <div className="lg:col-span-1 space-y-4 h-full hidden lg:flex flex-col min-h-0">
            
            <div className="premium-card p-5 space-y-4 flex flex-col flex-1 min-h-0 overflow-y-auto scrollbar">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-2">
                <BookOpen size={14} className="text-indigo-400" />
                <span>Vector Index Specs</span>
              </h4>
              
              <div className="space-y-3.5 text-[11px] text-slate-400 flex-1">
                <div className="bg-slate-950/30 border border-slate-900 p-3.5 rounded-xl space-y-2">
                  <span className="font-bold text-slate-300 block">Ingestion Window</span>
                  <p className="text-[10px] leading-relaxed">
                    Documents are parsed, cleaned, and split into sliding fragments of **300 tokens** with **50 token overlap** windows to maintain context boundary integrity.
                  </p>
                </div>

                <div className="bg-slate-950/30 border border-slate-900 p-3.5 rounded-xl space-y-2">
                  <span className="font-bold text-slate-300 block">Local Embedding Grid</span>
                  <p className="text-[10px] leading-relaxed font-mono">
                    sentence-transformers<br />all-MiniLM-L6-v2
                  </p>
                </div>

                {selectedCitation ? (
                  <div className="bg-indigo-950/15 border border-indigo-900/30 p-3.5 rounded-xl space-y-2 animate-fade-in">
                    <span className="font-bold text-indigo-400 flex items-center space-x-1">
                      <Info size={12} />
                      <span>Citation Log</span>
                    </span>
                    <p className="text-[10px] leading-relaxed text-slate-300">
                      {selectedCitation.text}
                    </p>
                    <button 
                      onClick={() => setSelectedCitation(null)}
                      className="text-[9px] text-indigo-400 hover:underline font-bold block"
                    >
                      Clear Log
                    </button>
                  </div>
                ) : (
                  <div className="bg-slate-950/30 border border-slate-900 p-3.5 rounded-xl space-y-2">
                    <span className="font-bold text-slate-300 block">LLM Processing</span>
                    <p className="text-[10px] leading-relaxed">
                      Utilizes Google Gemini 1.5 Flash pipelines, seamlessly falling back to local rule-based synthesizers if key is not active.
                    </p>
                  </div>
                )}
              </div>
            </div>

          </div>

        </div>
      )}

    </div>
  );
};

export default RAGAssistant;
