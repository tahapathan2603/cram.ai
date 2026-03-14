import React from 'react';
import { Brain, FileText, CheckCircle, User, Sparkles, Moon, Sun, Monitor } from 'lucide-react';

const Sidebar = ({ phase, fileName, questionPlan, questions, currentQIndex, answers }) => {
    return (
        <aside className="w-80 bg-neutral-900 border-r border-neutral-800 flex flex-col h-full shrink-0">
            {/* Logo */}
            <div className="p-6 border-b border-neutral-800">
                <div className="flex items-center gap-3 mb-1">
                    <div className="w-8 h-8 rounded-lg bg-brand-primary flex items-center justify-center">
                        <Brain className="text-white" size={20} />
                    </div>
                    <span className="font-bold text-xl tracking-tight text-white">cram.ai</span>
                </div>
                <p className="text-xs text-neutral-500 font-medium">AI Study Coach</p>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-6">
                {/* Status Card */}
                <div className={`p-4 rounded-xl border transition-all ${fileName ? 'bg-neutral-800/50 border-brand-success/20' : 'bg-neutral-800/30 border-neutral-800'}`}>
                    <div className="flex items-start gap-3">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${fileName ? 'bg-brand-success/20 text-brand-success' : 'bg-neutral-700/50 text-neutral-500'}`}>
                            {fileName ? <CheckCircle size={16} /> : <FileText size={16} />}
                        </div>
                        <div>
                            <p className="text-sm font-bold text-neutral-200">
                                {fileName ? "Material loaded" : "No material loaded"}
                            </p>
                            <p className="text-xs text-neutral-500 mt-0.5 truncate max-w-[160px]">
                                {fileName || "Upload a PDF to start"}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Questions List (Only show during interview/results) */}
                {(phase === 'interview' || phase === 'summary') && (
                    <div className="space-y-2">
                        <div className="flex items-center justify-between px-2 mb-2">
                            <span className="text-xs font-bold text-neutral-500 uppercase tracking-wider">Questions</span>
                            <span className="text-xs text-brand-primary">{answers.length}/{questions.length} completed</span>
                        </div>

                        <div className="space-y-1">
                            {questions.map((q, idx) => {
                                const isCurrent = idx === currentQIndex;
                                const isAnswered = answers.some(a => a.questionId === q.id);

                                return (
                                    <div
                                        key={q.id}
                                        className={`p-3 rounded-lg text-sm border transition-all ${isCurrent
                                            ? 'bg-brand-primary/10 border-brand-primary/50 text-brand-primary font-medium'
                                            : isAnswered
                                                ? 'bg-neutral-800/50 border-transparent text-neutral-400'
                                                : 'bg-transparent border-transparent text-neutral-500'
                                            }`}
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className={`w-1.5 h-1.5 rounded-full ${isAnswered ? 'bg-brand-success' : isCurrent ? 'bg-brand-primary' : 'bg-neutral-700'
                                                }`} />
                                            <span className="truncate">Question {idx + 1}</span>
                                            {isAnswered && <span className="ml-auto text-xs font-mono text-brand-success">{answers.find(a => a.questionId === q.id)?.score ?? 0}%</span>}
                                        </div>
                                        {isCurrent && <p className="text-xs opacity-70 mt-1 pl-4.5 truncate">{q.text}</p>}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>

            {/* Footer / Appearance */}
            <div className="p-4 border-t border-neutral-800 space-y-4">
                <div>
                    <p className="text-xs font-bold text-neutral-500 uppercase tracking-wider mb-3">Appearance</p>
                    <div className="bg-neutral-800/50 p-1 rounded-lg flex">
                        <button className="flex-1 py-1.5 rounded-md text-neutral-400 hover:text-white hover:bg-neutral-700 transition-all flex justify-center"><Sun size={14} /></button>
                        <button className="flex-1 py-1.5 rounded-md bg-neutral-700 text-white shadow-sm flex justify-center"><Moon size={14} /></button>
                        <button className="flex-1 py-1.5 rounded-md text-neutral-400 hover:text-white hover:bg-neutral-700 transition-all flex justify-center"><Monitor size={14} /></button>
                    </div>
                </div>

                <div className="flex items-center gap-3 pt-2">
                    <div className="w-8 h-8 rounded-full bg-brand-primary/20 flex items-center justify-center text-brand-primary font-bold">
                        S
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-white truncate">Student</p>
                        <p className="text-xs text-neutral-500">Free Plan</p>
                    </div>
                </div>
            </div>
        </aside>
    );
};

export default Sidebar;
