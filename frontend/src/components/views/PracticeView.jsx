import React from 'react';
import { Mic, CheckCircle, Volume2, CloudLightning, Brain, Loader2, Sparkles, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import TypewriterText from '../TypewriterText';
import VoiceFeedback from '../VoiceFeedback';

const PracticeView = ({
    questions,
    currentQIndex,
    step,
    inputText,
    setInputText,
    answerMode,
    setAnswerMode,
    isRecording,
    startRecording,
    stopRecording,
    submitAndGetFeedback,
    feedbackState,
    answers,
    nextQuestion,
    currentQ,
    currentAnswer,
    finishExam,
    audioStatus,
    speakText
}) => {
    const scrollRef = React.useRef(null);

    // Auto-scroll to bottom when feedback appears
    React.useEffect(() => {
        if (step === 'feedback' && scrollRef.current) {
            setTimeout(() => {
                // Scroll the feedback section into view
                scrollRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
            }, 300);
        }
    }, [step, currentAnswer]);

    // Unlock audio context on interaction to allow autoplay later
    const handleSubmit = () => {
        // Create a short silent sound to unlock audio on mobile/browsers
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (AudioContext) {
                const ctx = new AudioContext();
                const oscillator = ctx.createOscillator();
                const gain = ctx.createGain();
                gain.gain.value = 0.01; // Almost silent
                oscillator.connect(gain);
                gain.connect(ctx.destination);
                oscillator.start(0);
                oscillator.stop(0.1);
            }
        } catch (e) {
            console.warn("Could not unlock audio", e);
        }
        submitAndGetFeedback();
    };

    return (
        <div className="flex flex-col min-h-full max-w-4xl mx-auto w-full">
            {/* Top Progress Header */}
            <div className="flex justify-between items-center mb-6 pb-4 border-b border-neutral-800">
                <div>
                    <div className="flex items-center gap-2 mb-1">
                        <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
                        <span className="text-xs font-bold text-red-500 uppercase tracking-widest">Live Session</span>
                    </div>
                    <h2 className="text-2xl font-bold text-white">Concept Check</h2>
                </div>
                <div className="flex gap-1">
                    {questions.map((_, idx) => (
                        <div
                            key={idx}
                            className={`w-8 h-1 rounded-full transition-all duration-500 ${idx === currentQIndex ? 'bg-brand-primary w-12 shadow-[0_0_10px_rgba(124,58,237,0.5)]' :
                                idx < currentQIndex ? 'bg-brand-success' : 'bg-neutral-800'
                                }`}
                        />
                    ))}
                </div>
            </div>

            <div ref={scrollRef} className="flex-1 flex flex-col gap-6 pb-6 pr-2">
                {/* Question Card */}
                <motion.div
                    key={currentQ.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="card border-l-4 border-l-brand-primary bg-neutral-900 border-y border-r border-neutral-800 shadow-lg relative overflow-hidden"
                >
                    <div className="absolute top-0 right-0 p-4 opacity-10">
                        <Brain size={100} />
                    </div>
                    <div className="relative z-10">
                        <div className="flex justify-between items-start mb-4">
                            <span className="text-xs font-bold text-neutral-500 uppercase tracking-wide">AI Examiner asks:</span>
                            <span className="px-2 py-1 rounded bg-neutral-800 text-xs text-neutral-400 font-mono border border-neutral-700">
                                {currentQ.marks} marks
                            </span>
                        </div>
                        <div className="text-xl md:text-2xl font-medium text-white leading-relaxed">
                            <TypewriterText text={currentQ.text || "Loading..."} />
                        </div>
                    </div>
                </motion.div>

                {/* Answer Input Area */}
                {step !== 'feedback' && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="card bg-neutral-900/50 border-neutral-800 focus-within:border-brand-primary/50 transition-colors"
                    >
                        <div className="flex justify-between items-center mb-4">
                            <label className="text-sm font-bold text-neutral-300">Your Answer</label>
                            <div className="flex gap-2 bg-neutral-950 p-1 rounded-lg border border-neutral-800">
                                <button
                                    onClick={() => setAnswerMode('text')}
                                    className={`px-4 py-1.5 rounded-md text-xs font-bold transition-all ${answerMode === 'text' ? 'bg-neutral-800 text-white shadow-sm' : 'text-neutral-500 hover:text-neutral-300'
                                        }`}
                                >
                                    Text
                                </button>
                                <button
                                    onClick={() => setAnswerMode('voice')}
                                    disabled={!audioStatus.stt_available}
                                    className={`px-4 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-2 ${answerMode === 'voice' ? 'bg-red-500/10 text-red-500 shadow-sm border border-red-500/20' : 'text-neutral-500 hover:text-neutral-300'
                                        } ${!audioStatus.stt_available ? 'opacity-50 cursor-not-allowed' : ''}`}
                                >
                                    <Mic size={12} /> Voice
                                </button>
                            </div>
                        </div>

                        {answerMode === 'text' ? (
                            <textarea
                                className="w-full bg-neutral-950 border border-neutral-800 rounded-xl p-4 text-neutral-200 focus:outline-none focus:ring-1 focus:ring-brand-primary/50 min-h-[160px] resize-none text-lg transition-all"
                                placeholder="Type your explanation here..."
                                value={inputText}
                                onChange={(e) => setInputText(e.target.value)}
                                autoFocus
                            />
                        ) : (
                            <div className="h-[200px] flex flex-col items-center justify-center bg-neutral-950 rounded-xl border border-neutral-800 relative overflow-hidden group">
                                {/* Viz background */}
                                {isRecording && (
                                    <div className="absolute inset-0 flex items-center justify-center gap-1 opacity-20">
                                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => (
                                            <div key={i} className="w-2 bg-brand-primary animate-pulse" style={{ height: Math.random() * 100 + '%', animationDuration: Math.random() * 0.5 + 0.2 + 's' }} />
                                        ))}
                                    </div>
                                )}

                                <button
                                    onClick={isRecording ? stopRecording : startRecording}
                                    className={`w-20 h-20 rounded-full flex items-center justify-center transition-all z-10 border-4 ${isRecording
                                        ? 'bg-red-500 border-red-600 shadow-[0_0_30px_rgba(239,68,68,0.4)] scale-110'
                                        : 'bg-neutral-800 border-neutral-700 hover:border-brand-primary hover:text-brand-primary text-neutral-400'
                                        }`}
                                >
                                    <Mic size={isRecording ? 32 : 28} className={isRecording ? 'text-white animate-pulse' : ''} />
                                </button>
                                <p className="mt-4 text-sm font-medium z-10 text-neutral-400">
                                    {isRecording ? "Listening... Click to stop" : "Tap microphone to speak"}
                                </p>
                            </div>
                        )}

                        {/* Transcript if available in voice mode */}
                        {answerMode === 'voice' && inputText && (
                            <div className="mt-4 p-4 bg-neutral-950 rounded-xl border border-neutral-800 text-neutral-300 italic">
                                "{inputText}"
                            </div>
                        )}

                        <div className="mt-6 flex justify-between items-center pt-4 border-t border-neutral-800">
                            <button
                                onClick={finishExam}
                                className="text-neutral-500 text-sm hover:text-white transition-colors"
                            >
                                End Session Early
                            </button>

                            <button
                                onClick={handleSubmit}
                                disabled={feedbackState !== 'idle' || !inputText.trim()}
                                className="relative overflow-hidden group bg-white text-neutral-950 px-8 py-3 rounded-xl font-bold hover:shadow-[0_0_20px_rgba(255,255,255,0.3)] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <div className="relative z-10 flex items-center gap-2">
                                    {feedbackState === 'idle' && (
                                        <>Submit Answer <Sparkles size={16} className="text-brand-primary" /></>
                                    )}
                                    {feedbackState === 'submitting' && (
                                        <>Submitting <Loader2 size={16} className="animate-spin" /></>
                                    )}
                                    {feedbackState === 'generating' && (
                                        <>Analyzing <Brain size={16} className="animate-pulse" /></>
                                    )}
                                </div>

                                {feedbackState !== 'idle' && (
                                    <motion.div
                                        className="absolute bottom-0 left-0 h-1 bg-brand-primary"
                                        initial={{ width: 0 }}
                                        animate={{ width: feedbackState === 'submitting' ? '30%' : '100%' }}
                                        transition={{ duration: 2 }}
                                    />
                                )}
                            </button>
                        </div>
                    </motion.div>
                )}

                {/* Feedback View */}
                {step === 'feedback' && currentAnswer && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.98 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden shadow-2xl pb-4"
                    >
                        {/* Score Header */}
                        <div className="bg-neutral-800/50 p-6 flex justify-between items-center border-b border-neutral-800">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-brand-success/20 flex items-center justify-center text-brand-success">
                                    <CheckCircle size={20} />
                                </div>
                                <div>
                                    <h3 className="font-bold text-white">Evaluation Complete</h3>
                                    <p className="text-xs text-neutral-400">AI has analyzed your response</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-4">
                                <div className="text-right">
                                    <p className="text-xs text-neutral-500 uppercase font-bold">Score</p>
                                    <p className={`text-2xl font-black ${(currentAnswer.score ?? 0) >= 80 ? 'text-brand-success' : (currentAnswer.score ?? 0) >= 50 ? 'text-yellow-500' : 'text-red-500'}`}>
                                        {currentAnswer.score ?? 0}%
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="p-6 space-y-6 pb-8">
                            {/* Your Answer */}
                            <div>
                                <p className="text-xs font-bold text-neutral-500 uppercase mb-2">Your Answer</p>
                                <div className="p-4 bg-neutral-950 rounded-xl border border-neutral-800 text-neutral-300 leading-relaxed">
                                    {currentAnswer.studentAnswer}
                                </div>
                            </div>

                            {/* AI Audio Feedback */}
                            <div className="bg-brand-primary/5 border border-brand-primary/20 rounded-xl p-5">
                                <div className="flex items-center gap-2 mb-3 text-brand-primary">
                                    <Volume2 size={16} />
                                    <span className="text-xs font-bold uppercase">AI Voice Feedback</span>
                                </div>

                                <VoiceFeedback
                                    feedback={currentAnswer.rawFeedback || currentAnswer.feedback}
                                    autoPlay={true}
                                    speakText={speakText}
                                    onComplete={() => console.log('Feedback complete')}
                                />
                            </div>

                            {/* Ideal Answer */}
                            <div className="bg-neutral-800/30 rounded-xl p-5 border border-neutral-800">
                                <p className="text-xs font-bold text-brand-secondary/80 uppercase mb-2 flex items-center gap-2">
                                    <Sparkles size={12} className="text-brand-secondary" /> Ideal Answer
                                </p>
                                <div className="text-neutral-200 italic leading-relaxed border-l-2 border-brand-secondary/30 pl-4 py-1">
                                    "{currentAnswer.idealAnswer}"
                                </div>
                            </div>
                        </div>

                        <div className="px-6 py-4 bg-neutral-950/50 border-t border-neutral-800 flex justify-end">
                            <button
                                onClick={nextQuestion}
                                className="btn-primary"
                            >
                                {currentQIndex < questions.length - 1 ? 'Next Question' : 'View Results'} <ChevronRight size={18} />
                            </button>
                        </div>
                    </motion.div>
                )}
            </div>
        </div>
    );
};

export default PracticeView;
