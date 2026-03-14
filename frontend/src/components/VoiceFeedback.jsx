import { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Volume2, Loader2 } from 'lucide-react';

/**
 * VoiceFeedback Component
 * 
 * Features:
 * - Generates voice feedback automatically
 * - Shows loading animation while generating
 * - Highlights words as they're spoken
 * - Leaves a subtle yellow highlight on spoken words
 */
const VoiceFeedback = ({
    feedback,
    onComplete,
    autoPlay = true,
    speakText // API function to generate speech
}) => {
    const [isLoading, setIsLoading] = useState(true);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentWordIndex, setCurrentWordIndex] = useState(-1);
    const [spokenWords, setSpokenWords] = useState(new Set());
    const [audioReady, setAudioReady] = useState(false);
    const [error, setError] = useState(null);

    const audioRef = useRef(null);
    const startTimeRef = useRef(null);
    const animationFrameRef = useRef(null);

    // Split feedback into words for highlighting
    const words = useMemo(() => {
        if (!feedback) return [];
        // Split by spaces but keep punctuation attached to words
        return feedback.split(/\s+/).filter(word => word.length > 0);
    }, [feedback]);

    // Calculate estimated duration per word (will be calibrated with actual audio duration)
    const wordsPerSecond = 2.8; // Slightly faster speaking rate for Edge-TTS
    const [audioDuration, setAudioDuration] = useState(0);
    const [autoplayBlocked, setAutoplayBlocked] = useState(false);

    // Calculate ms per word based on actual audio duration or estimate
    const msPerWord = audioDuration > 0
        ? (audioDuration * 1000) / words.length
        : 1000 / wordsPerSecond;

    // Load audio on mount
    useEffect(() => {
        if (!feedback || !speakText) return;

        let isMounted = true;
        let timeoutId = null;

        const loadAudio = async () => {
            setIsLoading(true);
            setError(null);

            console.log('🔊 VoiceFeedback: Starting TTS for', feedback.length, 'chars');
            const startTime = Date.now();

            // Set a timeout to prevent infinite loading
            timeoutId = setTimeout(() => {
                if (isMounted) {
                    console.warn('⚠️ VoiceFeedback: TTS timeout after 15 seconds');
                    setError('Audio generation timed out. Showing text feedback.');
                    setIsLoading(false);
                }
            }, 15000); // 15 second timeout

            try {
                const audioBlob = await speakText(feedback);
                const elapsed = Date.now() - startTime;
                console.log('✅ VoiceFeedback: TTS completed in', elapsed, 'ms, blob size:', audioBlob?.size);

                if (!isMounted) return;
                clearTimeout(timeoutId);

                if (!audioBlob || audioBlob.size < 1000) {
                    console.error('❌ Audio blob too small:', audioBlob?.size);
                    setError('Audio file is empty or too small');
                    setIsLoading(false);
                    return;
                }

                const audioUrl = URL.createObjectURL(audioBlob);
                console.log('🎵 Created audio URL:', audioUrl);

                const audio = new Audio(audioUrl);
                audio.preload = 'auto';
                audio.playsInline = true;

                // Get actual audio duration for accurate word sync
                audio.onloadedmetadata = () => {
                    if (!isMounted) return;
                    console.log('📊 Audio duration:', audio.duration, 'seconds');
                    setAudioDuration(audio.duration);
                };

                // Use oncanplay - fires when enough data is loaded to play
                audio.oncanplay = async () => {
                    if (!isMounted) return;
                    console.log('🎵 VoiceFeedback: Audio canplay event fired');

                    // Store reference FIRST
                    audioRef.current = audio;
                    setAudioReady(true);
                    setIsLoading(false);

                    // Auto-play if enabled
                    if (autoPlay) {
                        try {
                            console.log('▶️ Attempting autoplay...');
                            await audio.play();
                            console.log('✅ Autoplay started successfully');
                            setIsPlaying(true);
                            setAutoplayBlocked(false);
                            setCurrentWordIndex(0);
                            setSpokenWords(new Set());
                            // Start word highlighting using audio.currentTime for accuracy
                            const updateHighlight = () => {
                                if (!audio || audio.paused || audio.ended) return;
                                // Use actual audio position for accurate sync
                                const currentTime = audio.currentTime * 1000; // ms
                                const totalDuration = (audio.duration || 30) * 1000; // ms
                                const wordIndex = Math.floor((currentTime / totalDuration) * words.length);
                                if (wordIndex < words.length && wordIndex >= 0) {
                                    setCurrentWordIndex(wordIndex);
                                    setSpokenWords(prev => {
                                        const newSet = new Set(prev);
                                        for (let i = 0; i <= wordIndex; i++) newSet.add(i);
                                        return newSet;
                                    });
                                }
                                if (!audio.ended) {
                                    animationFrameRef.current = requestAnimationFrame(updateHighlight);
                                }
                            };
                            animationFrameRef.current = requestAnimationFrame(updateHighlight);
                        } catch (playError) {
                            console.warn('⚠️ Autoplay blocked by browser:', playError.message);
                            setAutoplayBlocked(true); // Show prominent play button
                        }
                    }
                };

                audio.onerror = (e) => {
                    if (!isMounted) return;
                    console.error('❌ VoiceFeedback: Audio error event:', e);
                    setError('Failed to load audio file');
                    setIsLoading(false);
                };

                audio.onended = () => {
                    if (!isMounted) return;
                    console.log('🏁 Audio playback ended');
                    setIsPlaying(false);
                    setCurrentWordIndex(-1);
                    setSpokenWords(new Set(words.map((_, i) => i)));
                    if (animationFrameRef.current) {
                        cancelAnimationFrame(animationFrameRef.current);
                    }
                    if (onComplete) onComplete();
                };

                // Start loading
                audio.load();
                console.log('📥 Audio load() called');

            } catch (err) {
                if (!isMounted) return;
                clearTimeout(timeoutId);
                console.error('❌ VoiceFeedback: TTS API error:', err);
                setError('Could not generate audio: ' + (err.message || 'Unknown error'));
                setIsLoading(false);
            }
        };

        loadAudio();

        return () => {
            isMounted = false;
            if (timeoutId) clearTimeout(timeoutId);
            if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current = null;
            }
            if (animationFrameRef.current) {
                cancelAnimationFrame(animationFrameRef.current);
            }
        };
    }, [feedback, speakText]);

    // Manual play function (for replay button)
    const playAudio = async () => {
        if (!audioRef.current) {
            console.warn('⚠️ playAudio: No audio element');
            return;
        }

        try {
            console.log('▶️ Manual play requested');
            audioRef.current.currentTime = 0;
            await audioRef.current.play();

            setIsPlaying(true);
            setAutoplayBlocked(false);
            setCurrentWordIndex(0);
            setSpokenWords(new Set());

            // Start word highlighting using audio.currentTime for accuracy
            const audio = audioRef.current;
            const updateHighlight = () => {
                if (!audio || audio.paused || audio.ended) return;
                // Use actual audio position for accurate sync
                const currentTime = audio.currentTime * 1000; // ms
                const totalDuration = (audio.duration || 30) * 1000; // ms
                const wordIndex = Math.floor((currentTime / totalDuration) * words.length);
                if (wordIndex < words.length && wordIndex >= 0) {
                    setCurrentWordIndex(wordIndex);
                    setSpokenWords(prev => {
                        const newSet = new Set(prev);
                        for (let i = 0; i <= wordIndex; i++) newSet.add(i);
                        return newSet;
                    });
                }
                if (!audio.ended) {
                    animationFrameRef.current = requestAnimationFrame(updateHighlight);
                }
            };
            animationFrameRef.current = requestAnimationFrame(updateHighlight);
            console.log('✅ Manual play started');
        } catch (err) {
            console.error('❌ Play failed:', err);
            setError('Could not play audio: ' + err.message);
        }
    };

    // Render loading state with animated dots
    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center py-12 space-y-6">
                {/* Animated loading visualization */}
                <div className="relative">
                    {/* Outer rotating ring */}
                    <motion.div
                        className="w-24 h-24 rounded-full border-4 border-transparent border-t-brand-primary border-r-brand-accent"
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                    />

                    {/* Inner pulsing circle */}
                    <motion.div
                        className="absolute inset-4 rounded-full bg-gradient-to-br from-brand-primary/20 to-brand-accent/20 flex items-center justify-center"
                        animate={{
                            scale: [1, 1.1, 1],
                            opacity: [0.5, 1, 0.5]
                        }}
                        transition={{ duration: 1.5, repeat: Infinity }}
                    >
                        <Volume2 className="text-brand-primary" size={28} />
                    </motion.div>
                </div>

                {/* Loading text with animated dots */}
                <div className="text-center">
                    <motion.h3
                        className="text-lg font-bold text-white mb-2"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                    >
                        Generating Feedback
                    </motion.h3>
                    <div className="flex items-center justify-center gap-1 text-neutral-400">
                        <span>Please wait</span>
                        <motion.span
                            animate={{ opacity: [0, 1, 0] }}
                            transition={{ duration: 0.5, repeat: Infinity, delay: 0 }}
                        >.</motion.span>
                        <motion.span
                            animate={{ opacity: [0, 1, 0] }}
                            transition={{ duration: 0.5, repeat: Infinity, delay: 0.2 }}
                        >.</motion.span>
                        <motion.span
                            animate={{ opacity: [0, 1, 0] }}
                            transition={{ duration: 0.5, repeat: Infinity, delay: 0.4 }}
                        >.</motion.span>
                    </div>
                </div>

                {/* Animated waveform */}
                <div className="flex items-center gap-1 h-8">
                    {[...Array(7)].map((_, i) => (
                        <motion.div
                            key={i}
                            className="w-1 bg-gradient-to-t from-brand-primary to-brand-accent rounded-full"
                            animate={{
                                height: [8, 24, 8],
                            }}
                            transition={{
                                duration: 0.8,
                                repeat: Infinity,
                                delay: i * 0.1,
                                ease: "easeInOut"
                            }}
                        />
                    ))}
                </div>
            </div>
        );
    }

    // Render error state with fallback text display
    if (error) {
        return (
            <div className="space-y-4">
                {/* Error banner */}
                <div className="flex items-center gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/30">
                    <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center">
                        <Volume2 className="text-red-400" size={20} />
                    </div>
                    <div className="flex-1">
                        <p className="text-red-400 font-medium">{error}</p>
                        <p className="text-neutral-500 text-sm">Displaying feedback as text instead</p>
                    </div>
                    <button
                        onClick={() => {
                            setError(null);
                            setIsLoading(true);
                            // Trigger reload
                            window.location.reload();
                        }}
                        className="px-4 py-2 rounded-lg bg-red-500/20 border border-red-500/30 text-red-400 hover:bg-red-500/30 transition-colors text-sm font-medium"
                    >
                        Retry
                    </button>
                </div>

                {/* Fallback text display */}
                <div className="bg-neutral-950/50 rounded-xl p-5 border border-neutral-800 relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-1 h-full bg-brand-success" />
                    <p className="pl-4 leading-relaxed text-lg text-neutral-300 whitespace-pre-line">{feedback}</p>
                </div>
            </div>
        );
    }

    // Render feedback with word highlighting
    return (
        <div className="space-y-4">
            {/* Speaking indicator */}
            <AnimatePresence>
                {isPlaying && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="flex items-center justify-center gap-3 py-3"
                    >
                        <div className="flex items-center gap-1 h-6">
                            {[...Array(5)].map((_, i) => (
                                <motion.div
                                    key={i}
                                    className="w-1 bg-brand-primary rounded-full"
                                    animate={{
                                        height: [4, 20, 4],
                                    }}
                                    transition={{
                                        duration: 0.5,
                                        repeat: Infinity,
                                        delay: i * 0.1,
                                        ease: "easeInOut"
                                    }}
                                />
                            ))}
                        </div>
                        <span className="text-brand-primary font-medium text-sm">Speaking...</span>
                    </motion.div>
                )}
            </AnimatePresence>


            {/* Highlighted feedback text */}
            <div className="bg-neutral-950/50 rounded-xl p-5 border border-neutral-800 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-1 h-full bg-brand-success" />
                <p className="pl-4 leading-relaxed text-lg">
                    {words.map((word, index) => {
                        const isCurrent = index === currentWordIndex;
                        const isSpoken = spokenWords.has(index);

                        return (
                            <span key={index}>
                                <motion.span
                                    className={`
                                        inline transition-all duration-200 rounded-sm px-0.5 py-0.5
                                        ${isCurrent
                                            ? 'bg-yellow-400 text-neutral-900 font-semibold shadow-lg shadow-yellow-400/40'
                                            : isSpoken
                                                ? 'bg-amber-600/40 text-neutral-100'
                                                : 'text-neutral-400'
                                        }
                                    `}
                                    animate={isCurrent ? {
                                        scale: [1, 1.03, 1],
                                    } : {}}
                                    transition={{ duration: 0.12 }}
                                >
                                    {word}
                                </motion.span>
                                {' '}
                            </span>
                        );
                    })}
                </p>
            </div>

            {/* Single Play/Replay button */}
            {audioReady && !isPlaying && (
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex justify-center pt-3"
                >
                    <motion.button
                        onClick={playAudio}
                        className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-brand-secondary to-brand-primary text-white font-bold shadow-lg shadow-brand-primary/20"
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                    >
                        <Volume2 size={20} />
                        {spokenWords.size === 0 ? 'Play Feedback' : 'Play Again'}
                    </motion.button>
                </motion.div>
            )}
        </div>
    );
};

export default VoiceFeedback;
