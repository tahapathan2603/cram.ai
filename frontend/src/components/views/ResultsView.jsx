import React, { useEffect } from 'react';
import { Trophy, CheckCircle, BarChart3, RefreshCw } from 'lucide-react';
import confetti from 'canvas-confetti';

const ResultsView = ({ answers, questions, startNewExam }) => {
    const score = answers.length > 0 ? answers.reduce((acc, curr) => acc + (curr.score ?? 0), 0) / answers.length : 0;

    useEffect(() => {
        // Small delay for clean entrance
        setTimeout(() => {
            confetti({
                particleCount: 100,
                spread: 70,
                origin: { y: 0.6 }
            });
        }, 500);
    }, []);

    return (
        <div className="flex flex-col items-center justify-center h-full max-w-2xl mx-auto text-center">
            <div className="mb-6 relative">
                <div className="absolute inset-0 bg-brand-primary/30 blur-3xl rounded-full" />
                <div className="w-24 h-24 bg-neutral-900 border-2 border-brand-primary rounded-full flex items-center justify-center relative z-10 shadow-xl shadow-brand-primary/20 mx-auto">
                    <Trophy size={40} className="text-brand-primary" />
                </div>
            </div>

            <h1 className="text-4xl font-bold text-white mb-2">Session Complete!</h1>
            <p className="text-neutral-400 mb-8">You've completed your practice session. Here's how you did.</p>

            <div className="grid grid-cols-2 gap-4 w-full mb-8">
                <div className="card bg-neutral-900/50 border-neutral-800 p-6 flex flex-col items-center">
                    <span className="text-neutral-500 text-xs font-bold uppercase mb-2">Average Score</span>
                    <span className={`text-4xl font-black ${score >= 80 ? 'text-brand-success' : 'text-brand-primary'}`}>
                        {Math.round(score)}%
                    </span>
                </div>
                <div className="card bg-neutral-900/50 border-neutral-800 p-6 flex flex-col items-center">
                    <span className="text-neutral-500 text-xs font-bold uppercase mb-2">Questions</span>
                    <span className="text-4xl font-bold text-white">
                        {answers.length} <span className="text-lg text-neutral-600 font-normal">/ {questions.length}</span>
                    </span>
                </div>
            </div>

            <div className="w-full card bg-neutral-900 border-neutral-800 p-0 mb-8 overflow-hidden">
                <div className="p-4 border-b border-neutral-800 bg-neutral-800/30 flex justify-between items-center">
                    <span className="text-sm font-bold text-white">Question Breakdown</span>
                    <BarChart3 size={16} className="text-neutral-500" />
                </div>
                <div className="max-h-[200px] overflow-y-auto">
                    {answers.map((ans, i) => (
                        <div key={i} className="p-4 border-b border-neutral-800 last:border-0 hover:bg-neutral-800/30 transition-colors flex justify-between items-center text-left">
                            <div className="flex-1 pr-4">
                                <p className="text-xs text-neutral-500 mb-1">Question {i + 1}</p>
                                <p className="text-sm text-neutral-300 truncate">{ans.questionText}</p>
                            </div>
                            <div className={`text-sm font-bold ${(ans.score ?? 0) >= 80 ? 'text-brand-success' : (ans.score ?? 0) >= 50 ? 'text-yellow-500' : 'text-red-500'}`}>
                                {ans.score ?? 0}%
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <button onClick={startNewExam} className="btn-secondary w-full py-4 font-bold hover:bg-white hover:text-black transition-all">
                <RefreshCw size={18} /> Start New Session
            </button>
        </div>
    );
};

export default ResultsView;
