import React from 'react';
import { Settings, Sparkles, Plus, CheckCircle, Trash2 } from 'lucide-react';
import { motion } from 'framer-motion';

const ConfigureView = ({
    newConfig,
    setNewConfig,
    addToPlan,
    questionPlan,
    removeFromPlan,
    getTotalQuestions,
    getTotalMarks,
    startGenerating,
    loading
}) => {
    return (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-3xl mx-auto">
            {/* Header with Tabs */}
            <div className="flex flex-col items-center mb-10">
                <div className="flex items-center gap-1 bg-neutral-900/50 p-1 rounded-full border border-neutral-800 mb-6">
                    <div className="px-4 py-1.5 rounded-full text-brand-success text-xs font-bold flex items-center gap-2">
                        <CheckCircle size={14} /> Upload
                    </div>
                    <div className="px-4 py-1.5 rounded-full bg-brand-primary text-white text-xs font-bold flex items-center gap-2">
                        <Settings size={14} /> Configure
                    </div>
                    <div className="px-4 py-1.5 rounded-full text-neutral-500 text-xs font-bold">Practice</div>
                    <div className="px-4 py-1.5 rounded-full text-neutral-500 text-xs font-bold">Results</div>
                </div>

                <h2 className="text-3xl font-bold text-white text-center">Configure Exam</h2>
                <p className="text-neutral-400 mt-2 text-center">Customize the questions for your practice session.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Configuration Card */}
                <div className="card border-neutral-800 bg-neutral-900/50">
                    {/* Marks */}
                    <div className="mb-6">
                        <label className="text-xs font-bold text-neutral-400 uppercase mb-3 block tracking-wide">
                            Question Weight (Marks)
                        </label>
                        <div className="flex gap-2 flex-wrap">
                            {[1, 2, 3, 4, 5].map(m => (
                                <button
                                    key={m}
                                    onClick={() => setNewConfig(prev => ({ ...prev, marks: m }))}
                                    className={`w-12 h-12 rounded-lg font-bold text-lg transition-all border ${newConfig.marks === m
                                            ? 'bg-brand-primary text-white border-brand-primary shadow-lg shadow-brand-primary/20'
                                            : 'bg-neutral-800 text-neutral-400 border-neutral-700 hover:border-neutral-500 hover:text-white'
                                        }`}
                                >
                                    {m}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Count */}
                    <div className="mb-6">
                        <label className="text-xs font-bold text-neutral-400 uppercase mb-3 block tracking-wide">
                            Number of Questions
                        </label>
                        <div className="flex gap-2">
                            {[1, 2, 3, 4, 5].map(c => (
                                <button
                                    key={c}
                                    onClick={() => setNewConfig(prev => ({ ...prev, count: c }))}
                                    className={`w-10 h-10 rounded-lg font-bold transition-all ${newConfig.count === c
                                            ? 'bg-brand-secondary text-white shadow-lg'
                                            : 'bg-neutral-800 text-neutral-400 hover:bg-neutral-700 hover:text-white'
                                        }`}
                                >
                                    {c}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Difficulty */}
                    <div className="mb-6">
                        <label className="text-xs font-bold text-neutral-400 uppercase mb-3 block tracking-wide">
                            Difficulty
                        </label>
                        <div className="flex gap-2">
                            {[
                                { value: 'easy', label: 'Easy', color: 'text-green-400 bg-green-400/10 border-green-400/20' },
                                { value: 'medium', label: 'Medium', color: 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20' },
                                { value: 'hard', label: 'Hard', color: 'text-red-400 bg-red-400/10 border-red-400/20' }
                            ].map(d => (
                                <button
                                    key={d.value}
                                    onClick={() => setNewConfig(prev => ({ ...prev, difficulty: d.value }))}
                                    className={`flex-1 py-2 px-3 rounded-lg font-medium text-sm transition-all border ${newConfig.difficulty === d.value
                                            ? `${d.color} border-current`
                                            : 'bg-neutral-800 text-neutral-400 border-neutral-700 hover:bg-neutral-700'
                                        }`}
                                >
                                    {d.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <button onClick={addToPlan} className="btn-secondary w-full py-2.5 text-sm font-bold flex items-center justify-center gap-2 hover:bg-white hover:text-neutral-950 hover:border-white transition-all">
                        <Plus size={16} /> Add to Plan
                    </button>
                </div>

                {/* Plan Summary Card */}
                <div className="flex flex-col">
                    <div className="card border-neutral-800 bg-neutral-900/50 flex-1 flex flex-col">
                        <h4 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                            <Sparkles size={14} className="text-brand-accent" /> Your Session Plan
                        </h4>

                        <div className="flex-1 space-y-2 mb-4 overflow-y-auto max-h-[300px] pr-2">
                            {questionPlan.length === 0 ? (
                                <div className="flex flex-col items-center justify-center h-40 text-neutral-500 border border-dashed border-neutral-800 rounded-xl">
                                    <p className="text-sm">No questions added yet</p>
                                </div>
                            ) : (
                                questionPlan.map((p, i) => (
                                    <div key={i} className="flex items-center justify-between p-3 bg-neutral-800 rounded-lg group border border-transparent hover:border-neutral-700 transition-all">
                                        <div className="flex items-center gap-3">
                                            <span className="w-6 h-6 rounded bg-neutral-700 text-white flex items-center justify-center font-bold text-xs">
                                                {p.marks}m
                                            </span>
                                            <span className="text-neutral-300 text-sm">
                                                {p.count} × {p.marks}-mark {p.difficulty} q's
                                            </span>
                                        </div>
                                        <button
                                            onClick={() => removeFromPlan(p.marks)}
                                            className="opacity-0 group-hover:opacity-100 text-red-500 hover:bg-red-500/10 p-1.5 rounded-md transition-all"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>

                        <div className="pt-4 border-t border-neutral-800">
                            <div className="flex justify-between items-center mb-4 text-sm">
                                <span className="text-neutral-400">Total Questions: {getTotalQuestions()}</span>
                                <span className="text-white font-bold">{getTotalMarks()} Marks</span>
                            </div>

                            <button
                                onClick={startGenerating}
                                disabled={loading || questionPlan.length === 0}
                                className="btn-primary w-full py-3 shadow-lg shadow-brand-primary/20"
                            >
                                {loading ? "Generating..." : "Start Practice Session"}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </motion.div>
    );
};

export default ConfigureView;
