import React from 'react';
import { FileText, Upload, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';

const UploadView = ({ handleFileUpload, loading, fileName }) => {
    return (
        <div className="flex-1 flex flex-col items-center justify-center text-center h-full min-h-[500px]">

            {/* Top Tabs (Visual only for now) */}
            <div className="absolute top-8 flex items-center gap-1 bg-neutral-900/50 p-1 rounded-full border border-neutral-800">
                <div className="px-4 py-1.5 rounded-full bg-brand-primary text-white text-xs font-bold flex items-center gap-2">
                    <Upload size={14} /> Upload
                </div>
                <div className="px-4 py-1.5 rounded-full text-neutral-500 text-xs font-bold">Configure</div>
                <div className="px-4 py-1.5 rounded-full text-neutral-500 text-xs font-bold">Practice</div>
                <div className="px-4 py-1.5 rounded-full text-neutral-500 text-xs font-bold">Results</div>
            </div>

            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="max-w-md w-full"
            >
                <div className="mb-8 relative inline-block">
                    <div className="absolute inset-0 bg-brand-primary/30 blur-3xl rounded-full" />
                    <div className="w-24 h-24 bg-gradient-to-br from-brand-primary to-brand-secondary rounded-2xl flex items-center justify-center shadow-xl relative z-10 mx-auto transform rotate-3">
                        <FileText size={40} className="text-white" />
                    </div>
                </div>

                <h1 className="text-4xl md:text-5xl font-bold text-white mb-4 tracking-tight">
                    Welcome to <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-primary to-brand-secondary">cram.ai</span>
                </h1>

                <p className="text-neutral-400 text-lg mb-10 leading-relaxed">
                    Upload your study material and let our AI generate practice questions to test your knowledge.
                </p>

                <div className="relative group">
                    <input
                        type="file"
                        accept=".pdf"
                        onChange={handleFileUpload}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                        disabled={loading}
                    />
                    <div className="p-10 border-2 border-dashed border-neutral-700 rounded-3xl bg-neutral-900/50 group-hover:border-brand-primary/50 group-hover:bg-neutral-800/50 transition-all duration-300">
                        {loading ? (
                            <div className="flex flex-col items-center gap-3">
                                <div className="w-8 h-8 border-2 border-brand-primary border-t-transparent rounded-full animate-spin" />
                                <p className="text-brand-primary font-medium animate-pulse">Processing PDF...</p>
                            </div>
                        ) : fileName ? (
                            <div className="flex flex-col items-center gap-3">
                                <div className="w-12 h-12 bg-green-500/20 text-green-500 rounded-full flex items-center justify-center">
                                    <CheckIcon />
                                </div>
                                <p className="text-white font-medium">{fileName}</p>
                                <p className="text-xs text-neutral-500">Click to change file</p>
                            </div>
                        ) : (
                            <div className="flex flex-col items-center gap-3">
                                <div className="w-12 h-12 bg-brand-primary/10 text-brand-primary rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                                    <Upload size={24} />
                                </div>
                                <p className="text-neutral-200 font-medium group-hover:text-white transition-colors">
                                    Click to upload or drag & drop
                                </p>
                                <p className="text-xs text-neutral-500">Supported format: PDF</p>
                            </div>
                        )}
                    </div>
                </div>

                <div className="mt-8">
                    <button className="text-sm text-neutral-500 hover:text-white transition-colors flex items-center gap-1 mx-auto">
                        Or try demo mode <span className="text-lg">→</span>
                    </button>
                </div>
            </motion.div>
        </div>
    );
};

// Helper for check icon
const CheckIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
);

export default UploadView;
