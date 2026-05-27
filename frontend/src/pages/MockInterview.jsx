import React, { useState, useEffect } from 'react';
import { 
  Cpu, 
  Loader2, 
  Mic, 
  MicOff, 
  Send, 
  CheckCircle2, 
  AlertCircle,
  Award,
  ChevronRight,
  TrendingUp,
  FileText,
  Clock,
  Compass,
  MessageSquareCheck
} from 'lucide-react';
import { interviewService, resumeService } from '../services/api';

const MockInterview = () => {
  const [latestResume, setLatestResume] = useState(null);
  const [jobTitle, setJobTitle] = useState('Full Stack Software Engineer');
  const [loading, setLoading] = useState(false);
  const [baseLoading, setBaseLoading] = useState(true);
  
  // Interview state machine
  const [interviewId, setInterviewId] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [currentAnswer, setCurrentAnswer] = useState('');
  
  // Web Speech API states
  const [isRecording, setIsRecording] = useState(false);
  const [recognition, setRecognition] = useState(null);

  // Result grading state
  const [grading, setGrading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchLatest = async () => {
      try {
        const resumeData = await resumeService.getLatest();
        if (resumeData && resumeData.resume) {
          setLatestResume(resumeData.resume);
        }
      } catch (err) {
        console.error('Error loading latest resume:', err);
      } finally {
        setBaseLoading(false);
      }
    };
    fetchLatest();

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-US';
      
      rec.onresult = (event) => {
        let interimTranscript = '';
        let finalTranscript = '';
        
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript + ' ';
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }
        
        if (finalTranscript) {
          setCurrentAnswer(prev => prev + finalTranscript);
        }
      };

      rec.onerror = (e) => {
        console.error('Speech recognition error:', e);
        setIsRecording(false);
      };

      rec.onend = () => {
        setIsRecording(false);
      };

      setRecognition(rec);
    }
  }, []);

  const handleStartInterview = async (e) => {
    e.preventDefault();
    if (!latestResume) return;

    setError('');
    setLoading(true);
    setResult(null);

    try {
      const customApiKey = localStorage.getItem('custom_gemini_key') || '';
      const data = await interviewService.generateQuestions({
        resume_id: latestResume.id,
        job_title: jobTitle,
        custom_api_key: customApiKey
      });
      
      setInterviewId(data.interview_id);
      setQuestions(data.questions);
      setAnswers(new Array(data.questions.length).fill(''));
      setCurrentIdx(0);
      setCurrentAnswer('');
    } catch (err) {
      setError('Failed to generate mock questions. Verify Python FastAPI service is active.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSpeechToggle = () => {
    if (!recognition) {
      alert('Speech-to-Text is not supported by your current browser. Please use Chrome or Edge.');
      return;
    }

    if (isRecording) {
      recognition.stop();
      setIsRecording(false);
    } else {
      setIsRecording(true);
      recognition.start();
    }
  };

  const handleNext = () => {
    const updatedAnswers = [...answers];
    updatedAnswers[currentIdx] = currentAnswer;
    setAnswers(updatedAnswers);

    if (isRecording && recognition) {
      recognition.stop();
      setIsRecording(false);
    }

    if (currentIdx < questions.length - 1) {
      setCurrentIdx(prev => prev + 1);
      setCurrentAnswer(updatedAnswers[currentIdx + 1] || '');
    }
  };

  const handleBack = () => {
    const updatedAnswers = [...answers];
    updatedAnswers[currentIdx] = currentAnswer;
    setAnswers(updatedAnswers);

    if (isRecording && recognition) {
      recognition.stop();
      setIsRecording(false);
    }

    if (currentIdx > 0) {
      setCurrentIdx(prev => prev - 1);
      setCurrentAnswer(updatedAnswers[currentIdx - 1]);
    }
  };

  const handleSubmitEvaluation = async () => {
    const finalAnswers = [...answers];
    finalAnswers[currentIdx] = currentAnswer;
    setAnswers(finalAnswers);

    if (isRecording && recognition) {
      recognition.stop();
      setIsRecording(false);
    }

    setError('');
    setGrading(true);

    try {
      const customApiKey = localStorage.getItem('custom_gemini_key') || '';
      const evaluation = await interviewService.submitEvaluation({
        interview_id: interviewId,
        answers: finalAnswers,
        custom_api_key: customApiKey
      });
      setResult(evaluation);
      setInterviewId(null);
      setQuestions([]);
    } catch (err) {
      setError('Failed to grade mock responses. Verify Python FastAPI is active.');
      console.error(err);
    } finally {
      setGrading(false);
    }
  };

  if (baseLoading) {
    return (
      <div className="flex flex-col items-center justify-center flex-1 py-20 space-y-4">
        <Loader2 size={36} className="text-indigo-500 animate-spin" />
        <p className="text-slate-400 text-xs font-semibold tracking-wider uppercase shimmer px-4 py-1.5 rounded-full bg-slate-900/60 border border-slate-800">
          Constructing Interview Grid...
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-6 py-8 lg:px-10 space-y-8">
      
      {/* Header */}
      <div className="border-b border-slate-900 pb-6">
        <h2 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
          <Cpu size={18} className="text-indigo-400" />
          <span>Interactive AI Mock Interview</span>
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Attend tailored interviews with client-side Speech-to-Text dictation and detailed diagnostics summaries
        </p>
      </div>

      {!latestResume ? (
        /* Empty State */
        <div className="max-w-xl mx-auto my-12 premium-card p-10 text-center space-y-6">
          <div className="bg-amber-500/10 w-16 h-16 rounded-2xl inline-flex items-center justify-center text-amber-500 border border-amber-500/10">
            <AlertCircle size={28} />
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Profile Extract Required</h3>
            <p className="text-xs text-slate-400 leading-relaxed max-w-sm mx-auto">
              You must upload a PDF resume first so our generation engine can construct questions tailored to your skills.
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
        <div className="max-w-3xl mx-auto">
          
          {/* STATE 1: Start Panel */}
          {!interviewId && !result && !grading && (
            <div className="premium-card p-8 border border-slate-800 space-y-6">
              <div className="text-center max-w-md mx-auto space-y-3">
                <div className="bg-indigo-600/10 w-14 h-14 rounded-2xl inline-flex items-center justify-center text-indigo-400 border border-indigo-500/10">
                  <Compass size={24} />
                </div>
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">Start Interactive Session</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Generates exactly 5 structured questions (2 Technical core skills, 2 Project-Architectural design, and 1 HR behavioral) matching your resume taxonomy.
                </p>
              </div>

              <form onSubmit={handleStartInterview} className="space-y-4 max-w-md mx-auto">
                <div>
                  <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-widest mb-2">Target Job Title</label>
                  <input
                    type="text"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl premium-input text-xs font-semibold"
                    placeholder="e.g. Front End Developer / AWS Solution Architect"
                    required
                  />
                </div>

                {error && (
                  <div className="p-3 rounded-xl bg-red-950/10 border border-red-900/20 text-red-400 text-xs">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary w-full py-3.5 text-xs flex items-center justify-center space-x-2"
                >
                  {loading ? (
                    <>
                      <Loader2 size={12} className="animate-spin" />
                      <span>Generating Custom Questions...</span>
                    </>
                  ) : (
                    <span>Generate AI Interview Questions</span>
                  )}
                </button>
              </form>
            </div>
          )}

          {/* STATE 2: Grading Progress */}
          {grading && (
            <div className="premium-card p-10 text-center border border-slate-800 space-y-4">
              <Loader2 size={36} className="text-indigo-500 animate-spin mx-auto" />
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Processing Transcript Evaluation</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                Evaluating answers for semantic technical depth, impact keyword density, and overall structural logic. This may take a moment...
              </p>
            </div>
          )}

          {/* STATE 3: Active Question Cockpit */}
          {interviewId && questions.length > 0 && !grading && (
            <div className="premium-card p-6 md:p-8 space-y-6">
              
              {/* Progress */}
              <div className="flex items-center justify-between pb-4 border-b border-slate-900">
                <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">
                  Question {currentIdx + 1} of {questions.length}
                </span>
                
                <div className="flex space-x-1.5">
                  {questions.map((_, i) => (
                    <div 
                      key={i} 
                      className={`h-1.5 w-6 rounded-full transition-all duration-300 ${i <= currentIdx ? 'bg-indigo-500' : 'bg-slate-800'}`}
                    ></div>
                  ))}
                </div>
              </div>

              {/* Display prompt card */}
              <div className="space-y-2.5 bg-slate-950/40 p-5 rounded-2xl border border-slate-900">
                <span className="text-[8px] font-bold text-slate-500 uppercase tracking-widest block">AI Question Prompt</span>
                <p className="text-sm font-semibold text-slate-200 leading-relaxed">{questions[currentIdx]}</p>
              </div>

              {/* Textarea response */}
              <div className="space-y-2">
                
                <div className="flex items-center justify-between">
                  <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Your Response</label>
                  <span className="text-[9px] text-slate-500 font-mono">
                    Word count: {currentAnswer.trim() ? currentAnswer.trim().split(/\s+/).length : 0}
                  </span>
                </div>
                
                <div className="relative">
                  <textarea
                    rows={8}
                    className="w-full px-4 py-4 rounded-2xl premium-input text-xs font-sans leading-relaxed resize-none pr-12"
                    placeholder="Provide your technical response. Mention relevant patterns, databases, and metrics from your projects..."
                    value={currentAnswer}
                    onChange={(e) => setCurrentAnswer(e.target.value)}
                  />
                  
                  {/* Speech Dictation Button */}
                  <button
                    type="button"
                    onClick={handleSpeechToggle}
                    className={`absolute bottom-4 right-4 p-2.5 rounded-xl border transition-all ${isRecording ? 'bg-red-500/10 border-red-500/30 text-red-500 animate-pulse' : 'bg-slate-950 border-slate-900 text-slate-500 hover:text-slate-200'}`}
                    title={isRecording ? "Stop dictation" : "Speak your response"}
                  >
                    {isRecording ? <MicOff size={14} /> : <Mic size={14} />}
                  </button>
                </div>
                
                {isRecording && (
                  <span className="text-[9px] font-bold text-red-500 uppercase tracking-widest flex items-center space-x-1.5 pl-1 animate-pulse">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>
                    <span>Microphone dictation streaming... Speak clearly.</span>
                  </span>
                )}
              </div>

              {/* Navigation Bar */}
              <div className="flex justify-between items-center pt-4 border-t border-slate-900">
                <button
                  type="button"
                  onClick={handleBack}
                  disabled={currentIdx === 0}
                  className="btn-secondary px-5 py-2.5 text-xs disabled:opacity-30"
                >
                  Previous
                </button>

                {currentIdx < questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    disabled={!currentAnswer.trim()}
                    className="btn-primary px-5 py-2.5 text-xs flex items-center space-x-1.5 disabled:opacity-50"
                  >
                    <span>Next Question</span>
                    <ChevronRight size={14} />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSubmitEvaluation}
                    disabled={!currentAnswer.trim()}
                    className="btn-primary px-6 py-3 text-xs flex items-center space-x-1.5 disabled:opacity-50"
                  >
                    <span>Submit & Grade Interview</span>
                  </button>
                )}
              </div>

            </div>
          )}

          {/* STATE 4: Review Transcripts */}
          {result && !grading && (
            <div className="space-y-6">
              
              {/* Average score card */}
              <div className="premium-card p-6 flex flex-col sm:flex-row items-center justify-between gap-6">
                <div className="flex items-center space-x-4">
                  <div className="bg-indigo-600/10 p-3.5 rounded-2xl text-indigo-400 border border-indigo-500/10">
                    <Award size={28} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider">Evaluation complete</h3>
                    <p className="text-[10px] text-slate-500 mt-1">Aggregated average score compiled across 5 technical responses</p>
                  </div>
                </div>
                
                <div className="text-center sm:text-right">
                  <span className="text-4xl font-extrabold text-white leading-none tracking-tight">
                    {result.score}%
                  </span>
                  <span className="text-[9px] font-extrabold text-indigo-400 uppercase tracking-widest mt-1.5 block">
                    Mock Grade
                  </span>
                </div>
              </div>

              {/* Review loops */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-2">
                  <MessageSquareCheck size={14} className="text-indigo-400" />
                  <span>Individual Diagnostic Scores</span>
                </h4>

                <div className="space-y-4">
                  {result.evaluation_breakdown.map((item, idx) => (
                    <div key={idx} className="premium-card p-5 space-y-4 bg-slate-950/10">
                      
                      <div className="flex justify-between items-start gap-4">
                        <span className="text-xs font-bold text-indigo-400 uppercase tracking-widest">Question {idx + 1}</span>
                        <span className="text-[10px] font-mono font-bold bg-slate-950 border border-slate-900 text-emerald-400 px-2 py-0.5 rounded-full">
                          Grade: {item.score}
                        </span>
                      </div>

                      <div className="space-y-2">
                        <p className="text-xs text-slate-300 font-semibold italic">"{item.question}"</p>
                        
                        <div className="bg-slate-950/30 border border-slate-900 p-3 rounded-xl">
                          <span className="text-[8px] font-bold text-slate-500 uppercase tracking-widest block mb-1">Your Answer:</span>
                          <p className="text-[11px] text-slate-400 leading-relaxed whitespace-pre-wrap">{item.answer}</p>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-900 space-y-3">
                        <p className="text-xs text-slate-300 leading-relaxed">
                          <span className="font-bold text-slate-200 block mb-0.5">AI Technical Review:</span>
                          {item.review}
                        </p>
                        
                        <div className="space-y-1.5">
                          <span className="text-[9px] font-bold text-indigo-400 uppercase tracking-widest block">Refinement Recommendations:</span>
                          <ul className="text-xs text-slate-400 space-y-1 list-disc pl-4 leading-relaxed">
                            {item.improvements.map((imp, iIdx) => (
                              <li key={iIdx}>{imp}</li>
                            ))}
                          </ul>
                        </div>
                      </div>

                    </div>
                  ))}
                </div>
              </div>

              {/* Reset button */}
              <div className="text-center pt-2">
                <button
                  onClick={() => setResult(null)}
                  className="btn-secondary px-6 py-3 text-xs"
                >
                  Start New Session
                </button>
              </div>

            </div>
          )}

        </div>
      )}

    </div>
  );
};

export default MockInterview;
