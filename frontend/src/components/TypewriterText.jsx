import { useState, useEffect } from 'react';

const TypewriterText = ({ text = '', onComplete }) => {
    const safeText = text || '';
    const [displayedText, setDisplayedText] = useState('');
    const [charIndex, setCharIndex] = useState(0);

    useEffect(() => {
        // Reset when text changes
        setDisplayedText('');
        setCharIndex(0);
    }, [text]);

    useEffect(() => {
        if (!safeText || charIndex >= safeText.length) {
            if (charIndex >= safeText.length && onComplete) {
                onComplete();
            }
            return;
        }

        const timer = setTimeout(() => {
            setDisplayedText(prev => prev + safeText[charIndex]);
            setCharIndex(prev => prev + 1);
        }, 30);

        return () => clearTimeout(timer);
    }, [safeText, charIndex, onComplete]);

    return (
        <div className="font-mono text-lg md:text-xl leading-relaxed">
            {displayedText}
            <span className="animate-pulse text-brand-primary drop-shadow-[0_0_8px_rgba(6,182,212,0.8)]">|</span>
        </div>
    );
};

export default TypewriterText;
