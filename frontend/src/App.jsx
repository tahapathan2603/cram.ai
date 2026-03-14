import { useState, useEffect } from 'react';
import { api } from './api/client';
import confetti from 'canvas-confetti';

// Layout & Views
import MainLayout from './components/layout/MainLayout';
import Sidebar from './components/layout/Sidebar';
import UploadView from './components/views/UploadView';
import ConfigureView from './components/views/ConfigureView';
import PracticeView from './components/views/PracticeView';
import ResultsView from './components/views/ResultsView';

function App() {
  // Core state
  const [phase, setPhase] = useState('upload'); // upload, configure, interview, summary
  const [step, setStep] = useState('question');
  const [chunks, setChunks] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [inputText, setInputText] = useState('');
  const [fileName, setFileName] = useState('');
  const [questionPlan, setQuestionPlan] = useState([]);
  const [newConfig, setNewConfig] = useState({ marks: 2, count: 2, difficulty: 'medium' });

  // Voice features state
  const [answerMode, setAnswerMode] = useState('text'); // 'text' or 'voice'
  const [isRecording, setIsRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState(null);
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
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4';
      const recorder = new MediaRecorder(stream, { mimeType });
      const chunks = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = async () => {
        const blob = new Blob(chunks, { type: mimeType });
        stream.getTracks().forEach(track => track.stop());

        setLoading(true);
        try {
          const text = await api.transcribeAudio(blob);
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
        startDemoMode();
      } else {
        setFileName('');
        setLoading(false);
      }
    } finally { setLoading(false); }
  };

  const startDemoMode = () => {
    setLoading(true);
    setTimeout(() => {
      setFileName("demo_physics.pdf");
      setChunks(["Mock chunk"]);
      // Pre-fill plan for demo
      setQuestionPlan([{ marks: 5, count: 2, difficulty: "hard" }]);
      setPhase('configure');
      setLoading(false);
    }, 1000);
  };

  const addToPlan = () => {
    const config = {
      marks: Number(newConfig.marks),
      count: Number(newConfig.count),
      difficulty: newConfig.difficulty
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

          let qText = "Unable to generate question.";
          try {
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
    } finally {
      setLoading(false);
    }
  };

  const [feedbackState, setFeedbackState] = useState('idle');

  const submitAndGetFeedback = async () => {
    if (!inputText.trim()) return;

    setFeedbackState('submitting');
    const currentQ = questions[currentQIndex];

    await new Promise(r => setTimeout(r, 500)); // Visual delay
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
        marks: currentQ.marks,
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

  const startNewExam = () => {
    setPhase('upload');
    setStep('question');
    setQuestions([]);
    setAnswers([]);
    setCurrentQIndex(0);
    setInputText('');
    setLoading(false);
    setFeedbackState('idle');
    setFileName('');
    setQuestionPlan([]);
  };

  const finishExam = () => {
    setPhase('summary');
    triggerCelebration();
  };

  const nextQuestion = () => {
    setInputText('');
    setFeedbackState('idle');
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
      confetti({ particleCount: 3, angle: 60, spread: 55, origin: { x: 0 }, colors: ['#7c3aed', '#38bdf8', '#f472b6'] });
      confetti({ particleCount: 3, angle: 120, spread: 55, origin: { x: 1 }, colors: ['#7c3aed', '#38bdf8', '#f472b6'] });
      if (Date.now() < end) requestAnimationFrame(frame);
    }());
  };

  const currentQ = questions[currentQIndex] || {};
  const currentAnswer = answers.find(a => a.questionId === currentQ.id);

  // Render sidebar
  const sidebar = (
    <Sidebar
      phase={phase}
      fileName={fileName}
      questionPlan={questionPlan}
      questions={questions}
      currentQIndex={currentQIndex}
      answers={answers}
    />
  );

  return (
    <MainLayout sidebar={sidebar}>
      {phase === 'upload' && (
        <UploadView
          handleFileUpload={handleFileUpload}
          loading={loading}
          fileName={fileName}
        />
      )}

      {phase === 'configure' && (
        <ConfigureView
          newConfig={newConfig}
          setNewConfig={setNewConfig}
          addToPlan={addToPlan}
          questionPlan={questionPlan}
          removeFromPlan={removeFromPlan}
          getTotalQuestions={getTotalQuestions}
          getTotalMarks={getTotalMarks}
          startGenerating={startGenerating}
          loading={loading}
        />
      )}

      {phase === 'interview' && (
        <PracticeView
          questions={questions}
          currentQIndex={currentQIndex}
          step={step}
          inputText={inputText}
          setInputText={setInputText}
          answerMode={answerMode}
          setAnswerMode={setAnswerMode}
          isRecording={isRecording}
          startRecording={startRecording}
          stopRecording={stopRecording}
          submitAndGetFeedback={submitAndGetFeedback}
          feedbackState={feedbackState}
          answers={answers}
          nextQuestion={nextQuestion}
          currentQ={currentQ}
          currentAnswer={currentAnswer}
          finishExam={finishExam}
          audioStatus={audioStatus}
          speakText={api.speakText}
        />
      )}

      {phase === 'summary' && (
        <ResultsView
          answers={answers}
          questions={questions}
          startNewExam={startNewExam}
        />
      )}
    </MainLayout>
  );
}

export default App;
