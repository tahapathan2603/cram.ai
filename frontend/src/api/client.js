import axios from 'axios';

// In production (Vercel), use the Cloudflare Tunnel URL from environment variable
// In development, use the local proxy (/api -> localhost:8000)
const API_URL = import.meta.env.VITE_BACKEND_URL || '/api';

const client = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});


export const api = {
    // Check backend health
    checkHealth: async () => {
        try {
            const res = await client.get('/');
            return res.data;
        } catch (error) {
            console.error('Backend health check failed:', error);
            return null;
        }
    },

    // Generate question from text chunk
    generateQuestion: async (chunk, marks = 5, difficulty = 'medium') => {
        const res = await client.post('/generate-question', {
            chunk,
            marks,
            difficulty,
        });
        return res.data.text;
    },

    // Get ideal answer
    getIdealAnswer: async (question, marks, context) => {
        const res = await client.post('/ideal-answer', {
            question,
            marks,
            context,
        });
        return res.data.text;
    },

    // Upload PDF and get chunks
    uploadPDF: async (file) => {
        const formData = new FormData();
        formData.append('file', file);

        // Note: Content-Type header is handled automatically by axios for FormData
        const res = await client.post('/process-pdf', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        return res.data; // { chunks: [], stats: {} }
    },

    // Get feedback on student answer
    getFeedback: async (question, studentAnswer, idealAnswer, marks) => {
        const res = await client.post('/feedback', {
            question,
            student_answer: studentAnswer,
            ideal_answer: idealAnswer,
            marks,
        });
        // Extract raw feedback (excluding semantic score section) for voice playback
        let feedbackText = res.data.text || '';
        let rawFeedback = feedbackText;

        // Remove the semantic score section for voice reading
        // The combined_feedback contains "---" separator followed by score details
        if (feedbackText.includes('---')) {
            rawFeedback = feedbackText.split('---')[0].trim();
        }

        return {
            text: feedbackText,
            rawFeedback: rawFeedback, // For voice playback without score
            score: res.data.semantic_score ? Math.round(res.data.semantic_score.percentage) : null
        };
    },

    // Check audio capabilities (STT/TTS)
    getAudioStatus: async () => {
        try {
            const res = await client.get('/audio-status');
            return res.data;
        } catch (error) {
            console.warn('Audio status check failed:', error);
            return { stt_available: false, tts_available: false };
        }
    },

    // Transcribe audio file to text
    transcribeAudio: async (audioBlob) => {
        const formData = new FormData();
        formData.append('file', audioBlob, 'recording.wav');

        const res = await client.post('/transcribe', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
        return res.data.text;
    },

    // Get TTS audio for text
    speakText: async (text) => {
        const res = await client.post('/speak', { text }, {
            responseType: 'blob',
        });
        return res.data; // Returns audio blob
    },
};
