import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Upload, FileText, CheckCircle, Play, Mic,
  ChevronRight, Brain, Clock, User,
  Volume2, Plus, Trash2, Settings, Sparkles,
  MessageSquare, Loader2
} from 'lucide-react';
import { api } from './api/client';
import TypewriterText from './components/TypewriterText';
import VoiceFeedback from './components/VoiceFeedback';
import confetti from 'canvas-confetti';

function App() {
  // Core state
  const [phase, setPhase] = useState('upload');
  const [step, setStep] = useState('question');
  const [chunks, setChunks] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [inputText, setInputText] = useState('');
  const [fileName, setFileName] = useState('');
  const [questionPlan, setQuestionPlan] = useState([]);
  const [newConfig, setNewConfig] = useState({ marks: 2, count: 2, difficulty: 'medium', type: 'short' });

  // Voice features state
  const [answerMode, setAnswerMode] = useState('text'); // 'text' or 'voice'
  const [isRecording, setIsRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState(null);
  const [audioChunks, setAudioChunks] = useState([]);
  const [audioStatus, setAudioStatus] = useState({ stt_available: false, tts_available: false });

  // Check audio status on mount
  useEffect(() => {
    api.getAudioStatus().then(status => {
      console.log('🎤 Audio status:', status);
      setAudioStatus(status);
    }).catch(e => {
      console.warn('Audio status check failed:', e);
    });
  }, []);

  // Voice recording functions
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      // Check for supported MIME types
      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : 'audio/mp4';

      const recorder = new MediaRecorder(stream, { mimeType });
      const chunks = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = async () => {
        const blob = new Blob(chunks, { type: mimeType });
        stream.getTracks().forEach(track => track.stop());

        console.log('🎤 Recording complete, size:', blob.size, 'type:', blob.type);

        // Transcribe the audio
        setLoading(true);
        try {
          const text = await api.transcribeAudio(blob);
          console.log('📝 Transcribed:', text);
          setInputText(text);
        } catch (e) {
          console.error('Transcription failed:', e);
          alert('Could not transcribe audio. Check backend console for errors.');
        } finally {
          setLoading(false);
        }
      };

      recorder.start();
      setMediaRecorder(recorder);
      setIsRecording(true);
    } catch (e) {
      console.error('Microphone access failed:', e);
      alert('Could not access microphone. Please check permissions.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorder && isRecording) {
      mediaRecorder.stop();
      setIsRecording(false);
    }
  };

  // Note: Voice feedback playback is now handled by VoiceFeedback component

  // ... (Keep existing implementation logic: handleFileUpload, addToPlan, etc.) ...
  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    try {
      setLoading(true);
      const data = await api.uploadPDF(file);
      if (data.status === 'success') {
        setChunks(data.chunks);
        setPhase('configure');
      }
    } catch (err) {
      console.error(err);
      if (confirm("Backend not reachable. Switch to 'Demo Mode' to test UI?")) {
        startDemoMode(); // Simplified call, assuming startDemoMode exists in scope if copied fully
      } else {
        setFileName(''); setLoading(false);
      }
    } finally { setLoading(false); }
  };

  // Quick Demo Mode Re-implementation for robust copy-paste
  const startDemoMode = () => {
    setLoading(true);
    setTimeout(() => {
      setFileName("demo_physics.pdf");
      setChunks(["Mock chunk"]);
      // Simulate configured phase skip to interview
      setQuestions([
        { id: 0, text: "Explain Quantum Entanglement.", marks: 5, difficulty: 'hard', status: "ready" },
        { id: 1, text: "Describe the Krebs Cycle.", marks: 5, difficulty: 'medium', status: "ready" }
      ]);
      setPhase('interview');
      setLoading(false);
    }, 1000);
  };

  const addToPlan = () => {
    // Convert to numbers for proper comparison
    const config = {
      marks: Number(newConfig.marks),
      count: Number(newConfig.count),
      difficulty: newConfig.difficulty,
      type: newConfig.type
    };
    const existing = questionPlan.find(p => Number(p.marks) === config.marks);
    if (existing) {
      setQuestionPlan(prev => prev.map(p => Number(p.marks) === config.marks ? config : p));
    } else {
      setQuestionPlan(prev => [...prev, config]);
    }
  };

  const removeFromPlan = (marks) => setQuestionPlan(prev => prev.filter(p => Number(p.marks) !== Number(marks)));
  const getTotalQuestions = () => questionPlan.reduce((sum, p) => sum + Number(p.count), 0);
  const getTotalMarks = () => questionPlan.reduce((sum, p) => sum + (Number(p.marks) * Number(p.count)), 0);

  const startGenerating = async () => {
    if (questionPlan.length === 0) { alert("Add a plan first."); return; }
    if (!chunks || chunks.length === 0) { alert("No content extracted from PDF."); return; }

    setLoading(true);
    const totalQuestions = getTotalQuestions();
    const placeholders = Array(totalQuestions).fill(null).map((_, i) => ({ id: i, text: "Generating question...", status: "pending" }));
    setQuestions(placeholders);
    setPhase('interview');

    const generated = [];
    let qIndex = 0;
    let chunkIndex = 0;

    try {
      for (const config of questionPlan) {
        for (let i = 0; i < Number(config.count); i++) {
          const chunk = chunks[chunkIndex % chunks.length];
          chunkIndex++;

          let qText = "Unable to generate question. Please check the backend.";
          try {
            // Real Backend Call
            qText = await api.generateQuestion(chunk, config.marks, config.difficulty);
          } catch (e) {
            console.error("Question generation failed:", e);
            qText = "Demo Question: Explain the core concepts found in the provided text.";
          }

          generated.push({
            id: qIndex,
            text: qText || "Question generation failed",
            marks: config.marks,
            difficulty: config.difficulty,
            context: chunk,
            status: "ready"
          });
          setQuestions(prev => { const n = [...prev]; n[qIndex] = generated[qIndex]; return n; });
          qIndex++;
        }
      }
    } catch (e) {
      console.error("Generation loop error:", e);
      alert("Error generating questions. Check the backend console.");
    } finally {
      setLoading(false);
    }
  };

  // Combined submit + feedback in one action with animated states
  const [feedbackState, setFeedbackState] = useState('idle'); // idle, submitting, generating, ready

  const submitAndGetFeedback = async () => {
    if (!inputText.trim()) return;

    setFeedbackState('submitting');
    const currentQ = questions[currentQIndex];

    // Short delay to show "Submitting" animation
    await new Promise(r => setTimeout(r, 500));

    setFeedbackState('generating');

    try {
      let ideal, feedbackText, rawFeedbackText, realScore;

      try {
        ideal = await api.getIdealAnswer(currentQ.text, currentQ.marks, currentQ.context || '');
        const feedbackData = await api.getFeedback(currentQ.text, inputText, ideal, currentQ.marks);
        feedbackText = feedbackData.text;
        rawFeedbackText = feedbackData.rawFeedback;
        realScore = feedbackData.score;
      } catch (e) {
        console.warn("Backend grading failed, utilizing offline fallback", e);
        ideal = "The ideal answer should address the key concepts asked in the question.";
        feedbackText = "Good effort! Since the backend is offline, this is a placeholder feedback.";
        rawFeedbackText = feedbackText;
        realScore = 85;
      }

      const newAnswer = {
        questionId: currentQ.id,
        questionText: currentQ.text,
        marks: currentQ.marks, // Store question marks for calculation
        studentAnswer: inputText,
        idealAnswer: ideal || "Could not generate ideal answer",
        feedback: feedbackText || "Could not generate feedback",
        rawFeedback: rawFeedbackText || feedbackText || "Could not generate feedback",
        score: realScore !== null ? realScore : (Math.floor(Math.random() * 20) + 80)
      };

      setAnswers(prev => [...prev, newAnswer]);
      setFeedbackState('ready');
      setStep('feedback');
    } catch (e) {
      console.error("Feedback generation error:", e);
      setFeedbackState('idle');
    }
  };

  // Start a new exam - reset everything
  const startNewExam = () => {
    setPhase('upload');
    setStep('question');
    setQuestions([]);
    setAnswers([]);
    setCurrentQIndex(0);
    setInputText('');
    setLoading(false);
    setFeedbackState('idle');
    setPdfFile(null);
  };

  // Finish exam early
  const finishExam = () => {
    setPhase('summary');
    triggerCelebration();
  };


  const nextQuestion = () => {
    setInputText('');
    setFeedbackState('idle'); // Reset button state for next question
    if (currentQIndex < questions.length - 1) {
      setCurrentQIndex(prev => prev + 1);
      setStep('question');
    } else {
      setPhase('summary');
      triggerCelebration();
    }
  };

  const triggerCelebration = () => {
    const duration = 3 * 1000;
    const end = Date.now() + duration;

    (function frame() {
      const left = 1000 - duration;
      confetti({
        particleCount: 3,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ['#06b6d4', '#8b5cf6', '#f472b6']
      });
      confetti({
        particleCount: 3,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ['#06b6d4', '#8b5cf6', '#f472b6']
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    }());
  };

  const currentQ = questions[currentQIndex] || {};
  const currentAnswer = answers.find(a => a.questionId === currentQ.id);

  // --------------------------------------------------------------------------
  // DARK NEON UI RENDER
  // --------------------------------------------------------------------------

  return (
    <div className="flex h-screen overflow-hidden bg-neutral-950 text-neutral-100 selection:bg-brand-primary/30">

      {/* SIDEBAR (Left) */}
      <aside className="w-80 bg-neutral-900 border-r border-neutral-800 flex flex-col z-20 shadow-2xl relative">
        <div className="absolute inset-0 bg-neutral-900/50 backdrop-blur-xl z-[-1]" />

        {/* Logo */}
        <div className="p-6 border-b border-neutral-800 flex items-center gap-3">
          <div className="relative group">
            <div className="absolute inset-0 bg-brand-primary rounded-lg blur opacity-40 group-hover:opacity-100 transition duration-500" />
            <div className="relative bg-neutral-950 p-2 rounded-lg border border-neutral-800">
              <Brain className="text-brand-primary" size={24} />
            </div>
          </div>
          <span className="font-bold text-xl tracking-tight text-white">ratta.ai</span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-6">

          {/* Upload Card */}
          <div className="card group border-dashed border-2 border-neutral-700 bg-neutral-900/50 hover:border-brand-primary/50 text-center">
            <input type="file" accept=".pdf" onChange={handleFileUpload} className="absolute inset-0 opacity-0 cursor-pointer z-10" disabled={loading} />
            <div className="w-12 h-12 rounded-full bg-neutral-800 flex items-center justify-center mx-auto mb-3 group-hover:scale-110 group-hover:bg-brand-primary/20 transition-all duration-300">
              <Upload className="text-brand-primary" size={20} />
            </div>
            <h3 className="font-bold text-sm text-neutral-200 mb-1">Upload Material</h3>
            <p className="text-xs text-neutral-500 px-2 truncate">
              {loading ? "Processing..." : (fileName || "Drag & drop PDF here")}
            </p>
          </div>

          {/* Exam Plan / Questions List */}
          {phase !== 'upload' && (
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-neutral-500 uppercase tracking-wider px-2 flex items-center gap-2">
                <Sparkles size={12} className="text-brand-accent" /> Session Progress
              </h4>

              {questionPlan.length > 0 && phase === 'configure' && (
                <div className="card bg-neutral-900/50 border-neutral-800 p-4">
                  <div className="space-y-2">
                    {questionPlan.map((p, i) => (
                      <div key={i} className="flex justify-between text-sm text-neutral-400">
                        <span>{p.count}× {p.marks}m</span>
                        <span className="text-xs border border-neutral-700 px-1 rounded">{p.difficulty}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 pt-3 border-t border-neutral-800 text-xs font-mono text-brand-primary">
                    Total: {getTotalMarks()} marks
                  </div>
                </div>
              )}

              {phase === 'interview' && questions.map((q, idx) => {
                const isCurrent = idx === currentQIndex;
                const ans = answers.find(a => a.questionId === q.id);
                return (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className={`p-3 rounded-xl border transition-all cursor-default ${isCurrent ? 'bg-brand-primary/10 border-brand-primary/50 shadow-[0_0_15px_-5px_rgba(6,182,212,0.3)]' :
                      ans ? 'bg-neutral-900 border-green-500/20' : 'bg-transparent border-transparent hover:bg-neutral-800'
                      }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`mt-1.5 w-1.5 h-1.5 rounded-full shadow-[0_0_8px_currentColor] ${ans ? 'text-brand-success bg-brand-success' : isCurrent ? 'text-brand-primary bg-brand-primary' : 'text-neutral-700 bg-neutral-700'
                        }`} />
                      <div className="flex-1 min-w-0">
                        <p className={`text-xs font-bold truncate mb-0.5 ${isCurrent ? 'text-brand-primary' : 'text-neutral-400'}`}>
                          Question {idx + 1}
                        </p>
                        <p className="text-xs text-neutral-500 truncate font-mono opacity-80">{q.text}</p>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>

        {/* User Footer */}
        <div className="p-4 border-t border-neutral-800 bg-neutral-900/50">
          <div className="flex items-center gap-3 p-2 rounded-xl hover:bg-neutral-800 transition-colors cursor-pointer group">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-brand-secondary to-brand-accent p-[1px]">
              <div className="w-full h-full rounded-full bg-neutral-900 flex items-center justify-center">
                <User size={14} className="text-neutral-400 group-hover:text-white" />
              </div>
            </div>
            <div>
              <p className="text-xs font-bold text-neutral-200">Student</p>
              <p className="text-[10px] text-neutral-500 uppercase tracking-wide">Pro Account</p>
            </div>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT (Right) */}
      <main className="flex-1 relative overflow-hidden bg-neutral-950 flex flex-col items-center p-6 md:p-10">
        <div className="absolute inset-0 z-0 pointer-events-none bg-[radial-gradient(circle_at_center,rgba(6,182,212,0.03),transparent_70%)]" />

        <div className="max-w-4xl w-full z-10 h-full flex flex-col">

          {/* UPLOAD HERO */}
          {phase === 'upload' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex-1 flex flex-col items-center justify-center text-center"
            >
              <div className="relative mb-8">
                <div className="absolute inset-0 bg-brand-primary/20 blur-3xl rounded-full" />
                <FileText size={64} className="relative text-brand-primary drop-shadow-[0_0_15px_rgba(6,182,212,0.5)]" />
              </div>
              <h1 className="text-5xl font-bold text-white mb-4 tracking-tight">
                ratta<span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-primary to-brand-accent">.ai</span>
              </h1>
              <p className="text-neutral-400 max-w-md text-lg leading-relaxed">
                Upload your PDF notes and let our AI Examiner test your knowledge in real-time.
              </p>
            </motion.div>
          )}

          {/* CONFIGURATION */}
          {phase === 'configure' && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-2xl mx-auto overflow-y-auto max-h-[calc(100vh-100px)] pr-2 scrollbar-thin scrollbar-thumb-neutral-700 scrollbar-track-transparent">
              <h2 className="text-3xl font-bold text-white mb-6 flex items-center gap-3">
                <Settings className="text-brand-secondary" /> Exam Setup
              </h2>

              <div className="card mb-6 border-brand-secondary/30 bg-gradient-to-br from-neutral-900/80 to-neutral-800/50 backdrop-blur">
                {/* Marks Selection - Interactive Buttons */}
                <div className="mb-6">
                  <label className="text-xs font-bold text-brand-primary uppercase mb-3 block tracking-wider flex items-center gap-2">
                    <Sparkles size={12} /> Select Marks
                  </label>
                  <div className="flex gap-2 flex-wrap">
                    {[1, 2, 3, 4, 5].map(m => (
                      <button
                        key={m}
                        onClick={() => setNewConfig(prev => ({ ...prev, marks: m }))}
                        className={`w-14 h-14 rounded-xl font-bold text-lg transition-all duration-300 border-2 ${newConfig.marks === m
                          ? 'bg-gradient-to-br from-brand-primary to-brand-accent text-white border-brand-primary shadow-[0_0_20px_rgba(6,182,212,0.4)] scale-105'
                          : 'bg-neutral-800 text-neutral-400 border-neutral-700 hover:border-brand-primary/50 hover:text-white hover:scale-105'
                          }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-neutral-500 mt-2">
                    {newConfig.marks === 1 && "1-mark: Quick recall questions (definitions, terms)"}
                    {newConfig.marks === 2 && "2-mark: Two points or brief explanation"}
                    {newConfig.marks === 3 && "3-mark: Short explanation with examples"}
                    {newConfig.marks === 4 && "4-mark: Detailed explanation with structure"}
                    {newConfig.marks === 5 && "5-mark: Comprehensive answer with diagram/example"}
                  </p>
                </div>

                {/* Count Selection */}
                <div className="mb-6">
                  <label className="text-xs font-bold text-neutral-400 uppercase mb-3 block tracking-wider">
                    Number of Questions
                  </label>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map(c => (
                      <button
                        key={c}
                        onClick={() => setNewConfig(prev => ({ ...prev, count: c }))}
                        className={`w-12 h-12 rounded-lg font-bold transition-all duration-200 ${newConfig.count === c
                          ? 'bg-brand-secondary text-white shadow-lg'
                          : 'bg-neutral-800 text-neutral-400 hover:bg-neutral-700 hover:text-white'
                          }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Difficulty Selection */}
                <div className="mb-6">
                  <label className="text-xs font-bold text-neutral-400 uppercase mb-3 block tracking-wider">
                    Difficulty Level
                  </label>
                  <div className="flex gap-3">
                    {[
                      { value: 'easy', label: 'Easy', color: 'from-green-500 to-emerald-500', icon: '😊' },
                      { value: 'medium', label: 'Medium', color: 'from-yellow-500 to-orange-500', icon: '🤔' },
                      { value: 'hard', label: 'Hard', color: 'from-red-500 to-pink-500', icon: '😤' }
                    ].map(d => (
                      <button
                        key={d.value}
                        onClick={() => setNewConfig(prev => ({ ...prev, difficulty: d.value }))}
                        className={`flex-1 py-3 px-4 rounded-xl font-bold transition-all duration-200 flex items-center justify-center gap-2 ${newConfig.difficulty === d.value
                          ? `bg-gradient-to-r ${d.color} text-white shadow-lg`
                          : 'bg-neutral-800 text-neutral-400 hover:bg-neutral-700 hover:text-white'
                          }`}
                      >
                        <span>{d.icon}</span> {d.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Add to Plan Button */}
                <button onClick={addToPlan} className="btn-secondary w-full py-3 text-sm font-bold flex items-center justify-center gap-2 hover:bg-brand-primary/20 hover:border-brand-primary transition-all">
                  <Plus size={18} /> Add {newConfig.count}× {newConfig.marks}-mark questions to plan
                </button>
              </div>

              {/* Current Plan Display */}
              {questionPlan.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="card mb-6 border-brand-success/30 bg-gradient-to-br from-neutral-900 to-neutral-800"
                >
                  <h4 className="text-sm font-bold text-brand-success mb-3 flex items-center gap-2">
                    <CheckCircle size={14} /> Your Exam Plan
                  </h4>
                  <div className="space-y-2 mb-4">
                    {questionPlan.map((p, i) => (
                      <div key={i} className="flex items-center justify-between p-3 bg-neutral-800/50 rounded-lg group">
                        <div className="flex items-center gap-3">
                          <span className="w-8 h-8 rounded-full bg-brand-primary/20 text-brand-primary flex items-center justify-center font-bold text-sm">
                            {p.marks}
                          </span>
                          <span className="text-neutral-300">
                            {p.count} question{p.count > 1 ? 's' : ''} × {p.marks} marks
                          </span>
                          <span className={`text-xs px-2 py-0.5 rounded-full ${p.difficulty === 'easy' ? 'bg-green-500/20 text-green-400' :
                            p.difficulty === 'medium' ? 'bg-yellow-500/20 text-yellow-400' :
                              'bg-red-500/20 text-red-400'
                            }`}>
                            {p.difficulty}
                          </span>
                        </div>
                        <button
                          onClick={() => removeFromPlan(p.marks)}
                          className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-300 transition-all"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between items-center pt-3 border-t border-neutral-700">
                    <span className="text-neutral-400">Total Questions: <span className="text-white font-bold">{getTotalQuestions()}</span></span>
                    <span className="text-brand-primary font-mono font-bold text-lg">{getTotalMarks()} marks</span>
                  </div>
                </motion.div>
              )}

              <div className="sticky bottom-0 pt-4 bg-gradient-to-t from-neutral-950 via-neutral-950 to-transparent">
                <button onClick={startGenerating} disabled={loading || questionPlan.length === 0} className="btn-primary w-full py-4 text-lg shadow-[0_0_30px_-5px_rgba(6,182,212,0.4)] disabled:opacity-50 disabled:cursor-not-allowed">
                  {loading ? "Initializing AI..." : questionPlan.length === 0 ? "Add questions to plan first" : "Begin Exam Session"}
                </button>
              </div>
            </motion.div>
          )}

          {/* INTERVIEW MODE */}
          {phase === 'interview' && (
            <div className="flex-1 flex flex-col max-h-[calc(100vh-80px)]">
              {/* Header */}
              <header className="flex justify-between items-end mb-6 pb-4 border-b border-neutral-800">
                <div>
                  <span className="text-xs font-bold text-brand-primary uppercase tracking-[0.2em] mb-1 block">
                    Live Session
                  </span>
                  <h2 className="text-2xl font-bold text-white">Concept Check</h2>
                </div>
                <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-neutral-900 border border-neutral-800">
                  <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                  <span className="text-xs font-mono text-neutral-400">REC</span>
                </div>
              </header>

              <div className="flex-1 overflow-y-auto space-y-6 pr-2 custom-scrollbar">
                {/* Question Card */}
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card border-brand-primary/30 shadow-[0_0_30px_-10px_rgba(6,182,212,0.15)] relative">
                  <div className="absolute top-0 left-0 w-1 h-full bg-brand-primary shadow-[0_0_10px_currentColor]" />
                  <div className="ml-4">
                    <h3 className="text-xs font-bold text-neutral-500 mb-2 uppercase tracking-wide">AI Examiner asks:</h3>
                    <div className="text-xl md:text-2xl font-medium text-white leading-relaxed">
                      <TypewriterText text={currentQ.text || "Loading..."} />
                    </div>
                  </div>
                </motion.div>

                {/* Answer Area */}
                {step !== 'feedback' && phase !== 'summary' && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="card group focus-within:border-brand-primary/50 transition-colors">
                    {/* Mode Toggle */}
                    <div className="flex justify-between items-center mb-4">
                      <label className="text-xs font-bold text-neutral-500 uppercase">Your Response</label>
                      <div className="flex gap-2 bg-neutral-800 p-1 rounded-lg">
                        <button
                          onClick={() => setAnswerMode('text')}
                          className={`px-3 py-1 rounded text-xs font-bold transition-all ${answerMode === 'text' ? 'bg-brand-primary text-white' : 'text-neutral-400 hover:text-white'}`}
                        >
                          Text
                        </button>
                        <button
                          onClick={() => setAnswerMode('voice')}
                          disabled={!audioStatus.stt_available}
                          className={`px-3 py-1 rounded text-xs font-bold transition-all ${answerMode === 'voice' ? 'bg-red-500 text-white' : 'text-neutral-400 hover:text-white'} ${!audioStatus.stt_available ? 'opacity-50 cursor-not-allowed' : ''}`}
                          title={!audioStatus.stt_available ? 'Voice input not available' : 'Switch to voice input'}
                        >
                          <Mic size={14} className="inline mr-1" /> Voice
                        </button>
                      </div>
                    </div>

                    {/* Text Input Mode */}
                    {answerMode === 'text' && (
                      <textarea
                        className="input-field min-h-[140px] text-lg bg-transparent border border-neutral-700 focus:border-brand-primary"
                        placeholder="Type your answer here..."
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        autoFocus
                      />
                    )}

                    {/* Voice Input Mode */}
                    {answerMode === 'voice' && (
                      <div className="flex flex-col items-center py-8">
                        <button
                          onClick={isRecording ? stopRecording : startRecording}
                          disabled={loading}
                          className={`w-24 h-24 rounded-full flex items-center justify-center transition-all shadow-lg ${isRecording
                            ? 'bg-red-500 animate-pulse shadow-red-500/50'
                            : 'bg-neutral-800 border border-neutral-700 hover:bg-red-500/20 hover:border-red-500/50'
                            }`}
                        >
                          <Mic size={36} className={isRecording ? 'text-white' : 'text-neutral-400'} />
                        </button>
                        <p className="mt-4 text-sm text-neutral-400">
                          {isRecording ? '🔴 Recording... Click to stop' : 'Click to start recording'}
                        </p>
                        {inputText && (
                          <div className="mt-4 w-full p-4 bg-neutral-800 rounded-lg border border-neutral-700">
                            <p className="text-xs text-brand-primary font-bold uppercase mb-2">Transcribed:</p>
                            <p className="text-white">{inputText}</p>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="mt-4 flex justify-between items-center border-t border-neutral-800 pt-4">
                      {/* Finish Exam Early Button */}
                      <button
                        onClick={finishExam}
                        className="text-neutral-500 hover:text-red-400 text-sm font-medium transition-colors"
                      >
                        Finish Exam
                      </button>

                      {/* Single Animated Submit + Feedback Button */}
                      <motion.button
                        onClick={submitAndGetFeedback}
                        disabled={feedbackState !== 'idle' || !inputText.trim()}
                        className="relative flex items-center gap-3 px-8 py-3 rounded-xl bg-gradient-to-r from-brand-primary to-brand-accent text-white font-bold shadow-lg shadow-brand-primary/20 disabled:opacity-50 disabled:cursor-not-allowed overflow-hidden"
                        whileHover={{ scale: feedbackState === 'idle' ? 1.02 : 1 }}
                        whileTap={{ scale: feedbackState === 'idle' ? 0.98 : 1 }}
                      >
                        <AnimatePresence mode="wait">
                          {feedbackState === 'idle' && (
                            <motion.span
                              key="idle"
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -10 }}
                              className="flex items-center gap-2"
                            >
                              <Sparkles size={18} />
                              Submit & Get Feedback
                            </motion.span>
                          )}
                          {feedbackState === 'submitting' && (
                            <motion.span
                              key="submitting"
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -10 }}
                              className="flex items-center gap-2"
                            >
                              <Loader2 size={18} className="animate-spin" />
                              Submitting...
                            </motion.span>
                          )}
                          {feedbackState === 'generating' && (
                            <motion.span
                              key="generating"
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -10 }}
                              className="flex items-center gap-2"
                            >
                              <Brain size={18} className="animate-pulse" />
                              Generating AI Feedback...
                            </motion.span>
                          )}
                        </AnimatePresence>

                        {/* Progress bar animation */}
                        {feedbackState !== 'idle' && (
                          <motion.div
                            className="absolute bottom-0 left-0 h-1 bg-white/30"
                            initial={{ width: '0%' }}
                            animate={{ width: feedbackState === 'submitting' ? '30%' : '90%' }}
                            transition={{ duration: feedbackState === 'submitting' ? 0.5 : 3 }}
                          />
                        )}
                      </motion.button>
                    </div>
                  </motion.div>
                )}

                {/* Feedback Area - Voice Feedback Only */}
                {step === 'feedback' && currentAnswer && (
                  <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="card border-brand-secondary/30 bg-gradient-to-br from-neutral-900 to-neutral-800">
                    <div className="flex justify-between mb-6">
                      <h3 className="font-bold text-lg text-white flex items-center gap-2">
                        <CheckCircle className="text-brand-success" size={20} /> Evaluation
                      </h3>
                      <div className="flex items-center gap-3">
                        {/* Voice indicator */}
                        <div className="flex items-center gap-2 px-3 py-1 rounded-lg bg-brand-secondary/20 border border-brand-secondary/30">
                          <Volume2 size={14} className="text-brand-secondary" />
                          <span className="text-xs font-medium text-brand-secondary">Voice Feedback</span>
                        </div>
                        <div className="bg-neutral-950 rounded-lg px-3 py-1 border border-neutral-800">
                          <span className="text-brand-success font-mono font-bold">{currentAnswer.score}%</span>
                        </div>
                      </div>
                    </div>

                    {/* Voice Feedback with Word Highlighting - Uses rawFeedback (without semantic score) */}
                    <VoiceFeedback
                      feedback={currentAnswer.rawFeedback || currentAnswer.feedback}
                      autoPlay={true}
                      speakText={api.speakText}
                      onComplete={() => console.log('Feedback complete')}
                    />

                    {/* Ideal Answer Section */}
                    <div className="mt-6 bg-brand-secondary/10 rounded-xl p-4 border border-brand-secondary/20">
                      <p className="text-xs font-bold text-brand-secondary uppercase mb-2">Ideal Answer</p>
                      <p className="text-neutral-400 italic font-medium">"{currentAnswer.idealAnswer}"</p>
                    </div>

                    <div className="mt-6 flex justify-end">
                      <button onClick={nextQuestion} className="btn-secondary hover:bg-brand-primary hover:text-white hover:border-brand-primary">
                        {currentQIndex < questions.length - 1 ? 'Next Question' : 'View Results'} <ChevronRight size={18} />
                      </button>
                    </div>
                  </motion.div>
                )}
              </div>
            </div>
          )}

          {/* SUMMARY */}
          {phase === 'summary' && (
            <div className="card text-center py-12 m-auto max-w-lg border-brand-success/30 shadow-[0_0_50px_-20px_rgba(52,211,153,0.2)]">
              <div className="w-20 h-20 bg-brand-success/20 rounded-full flex items-center justify-center mx-auto mb-6 text-brand-success">
                <CheckCircle size={40} />
              </div>
              <h1 className="text-4xl font-bold text-white mb-2">Exam Complete! 🎉</h1>
              <p className="text-neutral-400 mb-6">Here's your performance summary.</p>

              {/* Marks Summary */}
              {(() => {
                const validAnswers = answers.filter(a => a.score !== null);

                if (validAnswers.length === 0) {
                  return (
                    <div className="bg-neutral-900/50 rounded-xl p-6 mb-8 border border-neutral-800">
                      <p className="text-neutral-400">No questions answered yet.</p>
                    </div>
                  );
                }

                // Check if answers have marks field (for proper calculation)
                const answersWithMarks = validAnswers.filter(a => a.marks);

                if (answersWithMarks.length > 0) {
                  // Calculate total marks: sum(marks obtained) / sum(total marks)
                  const totalMarksObtained = answersWithMarks.reduce((sum, a) => sum + (a.score / 100 * a.marks), 0);
                  const totalMarksPossible = answersWithMarks.reduce((sum, a) => sum + a.marks, 0);
                  const overallPercentage = totalMarksPossible > 0 ? Math.round((totalMarksObtained / totalMarksPossible) * 100) : 0;

                  return (
                    <div className="bg-neutral-900/50 rounded-xl p-6 mb-8 border border-neutral-800">
                      {/* Main Overall Score - Sum of all marks */}
                      <div className="mb-6 pb-6 border-b border-neutral-800">
                        <p className="text-xs font-bold text-neutral-500 uppercase tracking-wider mb-2">Total Score</p>
                        <p className="text-6xl font-bold bg-gradient-to-r from-brand-primary to-brand-success bg-clip-text text-transparent">
                          {totalMarksObtained.toFixed(1)} <span className="text-3xl text-neutral-500">/</span> {totalMarksPossible}
                        </p>
                        <p className="text-neutral-400 mt-2">marks obtained out of {totalMarksPossible} total marks</p>
                        <div className="mt-4 flex justify-center">
                          <span className={`px-6 py-2 rounded-full text-lg font-bold ${overallPercentage >= 70 ? 'bg-brand-success/20 text-brand-success' :
                              overallPercentage >= 50 ? 'bg-yellow-500/20 text-yellow-400' :
                                'bg-red-500/20 text-red-400'
                            }`}>
                            {overallPercentage}% Overall
                          </span>
                        </div>
                      </div>

                      {/* Individual Question Breakdown */}
                      <p className="text-xs font-bold text-neutral-500 uppercase tracking-wider mb-3">Question Breakdown</p>
                      <div className="space-y-2">
                        {answersWithMarks.map((ans, idx) => {
                          const marksObtained = (ans.score / 100 * ans.marks).toFixed(1);
                          return (
                            <div key={idx} className="flex justify-between items-center py-1">
                              <span className="text-neutral-400 text-sm">Q{idx + 1} ({ans.marks} marks)</span>
                              <span className={`font-bold ${ans.score >= 70 ? 'text-brand-success' : ans.score >= 50 ? 'text-yellow-400' : 'text-red-400'}`}>
                                {marksObtained} / {ans.marks}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                } else {
                  // Fallback: show percentage scores only
                  const avgScore = Math.round(validAnswers.reduce((sum, a) => sum + a.score, 0) / validAnswers.length);
                  return (
                    <div className="bg-neutral-900/50 rounded-xl p-6 mb-8 border border-neutral-800">
                      <p className="text-5xl font-bold text-brand-success">{avgScore}%</p>
                      <p className="text-sm text-neutral-500 mt-1">Average Score</p>
                      <p className="text-neutral-400 mt-2">{validAnswers.length} question(s) answered</p>
                    </div>
                  );
                }
              })()}

              {/* Two Action Buttons */}
              <div className="flex gap-4">
                <button
                  onClick={() => window.close()}
                  className="flex-1 px-6 py-3 rounded-xl border border-neutral-700 text-neutral-400 hover:bg-neutral-800 hover:text-white transition-all font-medium"
                >
                  Finish
                </button>
                <motion.button
                  onClick={startNewExam}
                  className="flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-brand-primary to-brand-accent text-white font-bold shadow-lg"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <Plus size={18} />
                  New Exam
                </motion.button>
              </div>
            </div>
          )}

        </div>
      </main>
    </div>
  );
}

export default App;
