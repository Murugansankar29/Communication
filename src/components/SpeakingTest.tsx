import { useState, useEffect, useRef } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { TestTimer } from './TestTimer';
import { Mic, MicOff, ArrowLeft, ArrowRight, CheckCircle, Volume2 } from 'lucide-react';
import { toast } from 'sonner';
import { generateSpeakingTopicWithGemini, evaluateSpeakingTaskWithGemini } from '@/services/gemini';
import { Textarea } from './ui/textarea';
import { groqSpeechService, checkMicrophonePermission, requestMicrophoneAccess, TranscriptionChunk } from '@/services/groq';

interface SpeakingTestProps {
  onBack: () => void;
  onComplete: (responses: string[], feedback?: TopicFeedback[]) => void;
}

interface Round {
  id: number;
  title: string;
  description: string;
  duration: number; // in seconds
  preparationTime?: number;
  task: string;
  topics?: string[];
  keyPoints?: string[];
  practiceGoals?: string[];
}

interface TopicFeedback {
  topic: string;
  timeSpoken: number;
  clarity: number;
  confidence: number;
  content: number;
  feedback: string;
  improvementTips: string[];
  completed: boolean;
  transcribedText?: string;
  accuracyScore?: number;
}

const rounds: Round[] = [
  {
    id: 1,
    title: "Self Introduction",
    description: "Introduce yourself as if you are in an interview",
    duration: 180, // 3 minutes
    task: "Present yourself professionally, covering your background, education, interests, and career aspirations. Speak clearly and confidently.",
    topics: [],
    keyPoints: [
      "Professional background and education",
      "Technical skills and expertise",
      "Career goals and aspirations",
      "Relevant projects or achievements",
      "Personal interests related to engineering"
    ],
    practiceGoals: [
      "Maintain eye contact",
      "Use confident body language",
      "Speak at a steady pace",
      "Highlight relevant achievements",
      "Connect experiences to job requirements"
    ]
  },
  {
    id: 2,
    title: "General Conversation",
    description: "Answer open-ended questions about yourself",
    duration: 300, // 5 minutes
    task: "I will ask you 2-3 questions about your interests, motivations, and experiences. Answer naturally and elaboratively.",
    topics: [
      "What is your favorite engineering subject and why?",
      "What motivates you to pursue engineering?",
      "Describe a challenging project you've worked on"
    ]
  },
  {
    id: 3,
    title: "Topic Presentation",
    description: "Present on a given topic",
    duration: 420, // 7 minutes (1 min prep + 6 min speaking)
    preparationTime: 60,
    task: "You'll have 1 minute to prepare, then speak for 5-6 minutes on the given topic.",
    topics: [
      "The importance of teamwork in engineering projects",
      "How technology is changing education",
      "Leadership skills for engineers",
      "The role of communication in project management"
    ]
  },
  {
    id: 4,
    title: "Situational Speaking",
    description: "Handle a workplace scenario",
    duration: 420, // 7 minutes
    task: "Analyze and respond to a real-world workplace situation. Explain your approach and reasoning.",
    topics: [
      "Your team is behind schedule on a critical project. How do you address this with your manager?",
      "A client is unhappy with a deliverable. How do you handle the situation?",
      "You need to explain a technical concept to non-technical stakeholders. How do you approach this?",
      "There's a conflict between team members affecting productivity. What steps do you take?"
    ]
  },
  {
    id: 5,
    title: "Extempore/JAM",
    description: "Speak spontaneously on a random topic",
    duration: 480, // 8 minutes
    task: "Speak continuously for 1-2 minutes on the given topic. Think aloud and keep talking without long pauses.",
    topics: [
      "Innovation",
      "Sustainability",
      "Future",
      "Collaboration",
      "Problem-solving",
      "Digital transformation"
    ]
  }
];

export const SpeakingTest = ({ onBack, onComplete }: SpeakingTestProps) => {
  const [currentRound, setCurrentRound] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [hasRecorded, setHasRecorded] = useState<boolean[]>(new Array(rounds.length).fill(false));
  const [responses, setResponses] = useState<string[]>(new Array(rounds.length).fill(''));
  const [transcription, setTranscription] = useState<string>('');
  const [liveTranscription, setLiveTranscription] = useState<string>('');
  const [isTimerActive, setIsTimerActive] = useState(false);
  const [currentTopic, setCurrentTopic] = useState<string>('');
  const [isPreparation, setIsPreparation] = useState(false);
  const [topicFeedback, setTopicFeedback] = useState<TopicFeedback[]>([]);
  const [recordingTime, setRecordingTime] = useState(0);
  const [practiceAttempts, setPracticeAttempts] = useState(0);
  const [isStarted, setIsStarted] = useState(false);
  
  // Audio-related state
  const [audioStream, setAudioStream] = useState<MediaStream | null>(null);
  const [volumeLevel, setVolumeLevel] = useState(0);
  const [hasSpeech, setHasSpeech] = useState(false);
  const [silenceDetected, setSilenceDetected] = useState(false);
  const [microphonePermission, setMicrophonePermission] = useState<'granted' | 'denied' | 'prompt'>('prompt');
  
  // Groq-specific state
  const [transcriptionChunks, setTranscriptionChunks] = useState<TranscriptionChunk[]>([]);
  const [isGroqTranscribing, setIsGroqTranscribing] = useState(false);
  const [accuracyScore, setAccuracyScore] = useState<number>(0);
  
  // Refs
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const recordingStartTimeRef = useRef<number>(0);

  const currentRoundData = rounds[currentRound];

  // Check microphone permissions on component mount
  useEffect(() => {
    const checkPermissions = async () => {
      const hasPermission = await checkMicrophonePermission();
      setMicrophonePermission(hasPermission ? 'granted' : 'prompt');
    };

    checkPermissions();
  }, []);

  // Load topic for current round
  useEffect(() => {
    let active = true;
    const load = async () => {
      if (currentRoundData.topics && currentRoundData.topics.length > 0) {
        try {
          const topic = await generateSpeakingTopicWithGemini({
            id: currentRound + 1,
            title: currentRoundData.title,
            description: currentRoundData.description
          });
          if (active && topic) {
            setCurrentTopic(topic);
          }
        } catch (error) {
          console.error('Error generating topic:', error);
          if (active) {
            setCurrentTopic(currentRoundData.topics[Math.floor(Math.random() * currentRoundData.topics.length)]);
          }
        }
      } else {
        setCurrentTopic('');
      }
    };
    load();
    return () => { active = false; };
  }, [currentRound, currentRoundData]);

  // Optimized Groq transcription callback with debouncing
  const handleTranscriptionChunk = (chunk: TranscriptionChunk) => {
    setTranscriptionChunks(prev => {
      // Optimize by limiting chunk history to last 50 chunks
      const newChunks = [...prev, chunk];
      return newChunks.length > 50 ? newChunks.slice(-50) : newChunks;
    });
    
    if (chunk.isFinal) {
      setTranscription(prev => {
        const newText = prev + ' ' + chunk.text;
        // Optimize by limiting transcription length to prevent memory issues
        return newText.length > 5000 ? newText.slice(-4000) : newText;
      });
      setLiveTranscription('');
    } else {
      // Debounce live transcription updates to reduce re-renders
      setLiveTranscription(chunk.text);
    }
    
    // Optimized speech detection
    if (chunk.text.trim().length > 2) {
      setHasSpeech(true);
      setSilenceDetected(false);
    }
  };

  // Cleanup function for audio resources
  const cleanupAudio = async () => {
    try {
      if (groqSpeechService.isTranscribingActive()) {
        await groqSpeechService.stopRealTimeTranscription();
      }
      
      if (audioStream) {
        audioStream.getTracks().forEach(track => track.stop());
      }
      
      if (audioContextRef.current) {
        await audioContextRef.current.close();
      }
      
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      
      groqSpeechService.cleanup();
      
      setAudioStream(null);
      setIsGroqTranscribing(false);
      setLiveTranscription('');
    } catch (error) {
      console.error('Error cleaning up audio resources:', error);
    }
  };

  const analyzeTextQuality = (text: string) => {
    const words = text.trim().split(/\s+/).filter(word => word.length > 0);
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const avgWordsPerSentence = sentences.length > 0 ? words.length / sentences.length : 0;
    
    // Check for filler words
    const fillerWords = ['um', 'uh', 'like', 'you know', 'so', 'basically', 'actually', 'really'];
    const fillerCount = words.filter(word => 
      fillerWords.includes(word.toLowerCase().replace(/[^a-z]/g, ''))
    ).length;
    const fillerRatio = words.length > 0 ? fillerCount / words.length : 0;
    
    // Check for repetition (detect repetitive transcription errors)
    const wordFreq = new Map();
    let repeatedSequences = 0;
    words.forEach((word, index) => {
      const clean = word.toLowerCase().replace(/[^a-z]/g, '');
      if (clean.length > 2) {
        wordFreq.set(clean, (wordFreq.get(clean) || 0) + 1);
      }
      
      // Check for repetitive patterns (like "Present yourself Present yourself")
      if (index > 0 && words[index] === words[index - 1]) {
        repeatedSequences++;
      }
    });
    
    const repeatedWords = Array.from(wordFreq.entries()).filter(([_, count]) => count > 3).length;
    const isRepetitiveTranscription = repeatedSequences > words.length * 0.3 || repeatedWords > 5;
    
    // Check vocabulary diversity
    const uniqueWords = new Set(words.map(w => w.toLowerCase().replace(/[^a-z]/g, '')));
    const vocabularyDiversity = words.length > 0 ? uniqueWords.size / words.length : 0;
    
    return {
      wordCount: words.length,
      sentenceCount: sentences.length,
      avgWordsPerSentence,
      fillerRatio,
      repeatedWords,
      vocabularyDiversity,
      isRepetitiveTranscription,
      repeatedSequences
    };
  };

  const analyzeContentRelevance = (text: string, task: string, keyPoints: string[] = []) => {
    const textLower = text.toLowerCase();
    const taskLower = task.toLowerCase();
    
    // Check if key points are covered
    const keyPointsCovered = keyPoints.filter(point => 
      textLower.includes(point.toLowerCase()) || 
      point.toLowerCase().split(' ').some(word => textLower.includes(word))
    ).length;
    
    // Check for task-related keywords
    const taskKeywords = taskLower.match(/\b\w{4,}\b/g) || [];
    const keywordMatches = taskKeywords.filter(keyword => 
      textLower.includes(keyword)
    ).length;
    
    // Analyze structure indicators
    const structureWords = ['first', 'second', 'third', 'finally', 'in conclusion', 'moreover', 'furthermore', 'however', 'therefore'];
    const structureCount = structureWords.filter(word => textLower.includes(word)).length;
    
    return {
      keyPointsCovered,
      totalKeyPoints: keyPoints.length,
      keywordMatches,
      totalKeywords: taskKeywords.length,
      structureCount,
      hasStructure: structureCount > 0
    };
  };

  const generateTopicFeedback = async (transcribedText: string, timeSpoken: number, silenceDetected: boolean): Promise<TopicFeedback> => {
    // Basic validation
    const actualTimeSpoken = Math.max(1, timeSpoken);
    const hasMinimalContent = transcribedText.trim().length > 10;
    
    if (!hasMinimalContent) {
      return {
        topic: currentRoundData.title,
        timeSpoken: actualTimeSpoken,
        clarity: 1,
        confidence: 1,
        content: 1,
        feedback: "No speech detected or transcription failed. Please try again with clearer speech and better microphone positioning.",
        improvementTips: [
          "Check your microphone settings and permissions",
          "Speak clearly and at a normal pace", 
          "Ensure stable internet connection",
          "Position yourself closer to the microphone"
        ],
        completed: false,
        transcribedText,
        accuracyScore: 5
      };
    }

    try {
      // Use Gemini AI for intelligent task-based evaluation
      toast.info("Analyzing your response with AI...");
      
      const geminiEvaluation = await evaluateSpeakingTaskWithGemini(
        currentRoundData.task,
        transcribedText,
        actualTimeSpoken,
        currentRoundData.duration,
        currentRoundData.keyPoints
      );

      // Apply additional context-aware adjustments
      let { clarity, confidence, content, overallScore } = geminiEvaluation;

      // Adjust for silence detection
      if (silenceDetected) {
        confidence = Math.max(1, confidence - 1);
        clarity = Math.max(1, clarity - 1);
      }

      // Adjust for time utilization
      const timeRatio = actualTimeSpoken / currentRoundData.duration;
      if (timeRatio < 0.3) {
        content = Math.max(1, content - 2);
        confidence = Math.max(1, confidence - 1);
      } else if (timeRatio > 0.8) {
        confidence = Math.min(10, confidence + 1);
      }

      // Recalculate overall score
      const finalOverallScore = Math.round((clarity + confidence + content) / 3);
      const accuracyScore = Math.min(100, Math.max(5, finalOverallScore * 10));

      const feedback: TopicFeedback = {
        topic: currentRoundData.title,
        timeSpoken: actualTimeSpoken,
        clarity,
        confidence,
        content,
        feedback: geminiEvaluation.feedback,
        improvementTips: geminiEvaluation.improvementTips,
        completed: content >= 6 && clarity >= 5 && confidence >= 5,
        transcribedText,
        accuracyScore
      };

      // Update feedback state
      const newFeedback = [...topicFeedback];
      newFeedback[currentRound] = feedback;
      setTopicFeedback(newFeedback);

      toast.success("AI analysis complete!");
      return feedback;

    } catch (error) {
      console.error('Error with Gemini evaluation:', error);
      toast.error("AI analysis failed, using basic evaluation");
      
      // Fallback to basic evaluation if Gemini fails
      const textAnalysis = analyzeTextQuality(transcribedText);
      const contentAnalysis = analyzeContentRelevance(
        transcribedText, 
        currentRoundData.task, 
        currentRoundData.keyPoints
      );
      
      const avgWordsPerMinute = textAnalysis.wordCount > 0 ? (textAnalysis.wordCount / actualTimeSpoken) * 60 : 0;
      
      // Basic scoring fallback
      let clarityScore = Math.min(8, Math.max(2, Math.round(textAnalysis.wordCount / 15)));
      let confidenceScore = Math.min(8, Math.max(2, Math.round((actualTimeSpoken / currentRoundData.duration) * 10)));
      let contentScore = Math.min(8, Math.max(2, Math.round(textAnalysis.wordCount / 20)));

      if (textAnalysis.fillerRatio > 0.15) clarityScore -= 2;
      if (silenceDetected) confidenceScore -= 1;
      if (avgWordsPerMinute < 60 || avgWordsPerMinute > 200) clarityScore -= 1;

      const fallbackFeedback: TopicFeedback = {
        topic: currentRoundData.title,
        timeSpoken: actualTimeSpoken,
        clarity: Math.max(1, clarityScore),
        confidence: Math.max(1, confidenceScore),
        content: Math.max(1, contentScore),
        feedback: `You spoke for ${Math.floor(actualTimeSpoken/60)}:${(actualTimeSpoken%60).toString().padStart(2,'0')} with ${textAnalysis.wordCount} words. ${
          contentScore >= 6 ? 'Good content coverage.' : 'Try to provide more detailed responses.'
        }`,
        improvementTips: [
          "Practice speaking for the full allocated time",
          "Include more specific details and examples", 
          "Work on reducing filler words and hesitations",
          "Structure your response with clear points"
        ],
        completed: contentScore >= 5 && clarityScore >= 4,
        transcribedText,
        accuracyScore: Math.min(100, Math.max(10, Math.round((clarityScore + confidenceScore + contentScore) / 3 * 10)))
      };

      const newFeedback = [...topicFeedback];
      newFeedback[currentRound] = fallbackFeedback;
      setTopicFeedback(newFeedback);

      return fallbackFeedback;
    }
  };

  const startAudioRecording = async () => {
    try {
      // Check microphone permission first
      const hasPermission = await checkMicrophonePermission();
      if (!hasPermission) {
        setMicrophonePermission('denied');
        toast.error('Microphone permission denied. Please allow microphone access and try again.');
        return;
      }

      // Request microphone access
      const stream = await requestMicrophoneAccess();
      setAudioStream(stream);
      setMicrophonePermission('granted');
      toast.success('Microphone access granted! Starting speech recognition...');

      // Set up audio context and analyzer for volume detection
      audioContextRef.current = new AudioContext();
      analyserRef.current = audioContextRef.current.createAnalyser();
      const source = audioContextRef.current.createMediaStreamSource(stream);
      source.connect(analyserRef.current);

      // Configure analyzer
      analyserRef.current.fftSize = 2048;
      const bufferLength = analyserRef.current.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      // Start Groq real-time transcription
      setIsGroqTranscribing(true);
      setTranscription(''); // Clear previous transcription
      setLiveTranscription(''); // Clear live transcription
      setTranscriptionChunks([]); // Clear previous chunks
      
      await groqSpeechService.startRealTimeTranscription(stream, handleTranscriptionChunk);
      toast.success('Speech recognition started!');

      // Optimized volume monitoring with reduced frequency
      let volumeCheckCount = 0;
      const checkVolume = () => {
        if (analyserRef.current && isRecording) {
          // Reduce frequency of volume checks to optimize performance
          volumeCheckCount++;
          if (volumeCheckCount % 3 === 0) {
            analyserRef.current.getByteFrequencyData(dataArray);
            const average = dataArray.reduce((a, b) => a + b) / bufferLength;
            setVolumeLevel(average);
            
            // Optimized speech detection with higher threshold
            if (average > 35) {
              setHasSpeech(true);
              setSilenceDetected(false);
            }
            
            // Optimized silence detection with longer timeout
            if (average < 15) {
              setTimeout(() => {
                if (isRecording && volumeLevel < 15) {
                  setSilenceDetected(true);
                  toast.warning("Long pause detected! Try to keep speaking.");
                }
              }, 5000); // Increased timeout to reduce false positives
            }
          }
          
          // Continue monitoring if still recording
          if (isRecording) {
            requestAnimationFrame(checkVolume);
          }
        }
      };
      
      requestAnimationFrame(checkVolume);

      // Update recording state
      setIsRecording(true);
      setIsTimerActive(true);
      recordingStartTimeRef.current = Date.now();
      
      // Track recording time
      timerRef.current = setInterval(() => {
        if (isRecording) {
          const elapsed = Math.floor((Date.now() - recordingStartTimeRef.current) / 1000);
          setRecordingTime(elapsed);
        }
      }, 1000);

    } catch (error) {
      console.error('Error starting audio recording:', error);
      setMicrophonePermission('denied');
      
      if (error instanceof Error) {
        toast.error(error.message);
      } else {
        toast.error('Could not access microphone. Please check your permissions and try again.');
      }
    }
  };

  const handleStart = () => {
    setIsStarted(true);
    if (currentRoundData.preparationTime && !isPreparation) {
      setIsPreparation(true);
      setIsTimerActive(true);
      toast.info("Preparation time started. Use this time to think about your response.");
    } else {
      startAudioRecording();
    }
  };

  const handleStop = () => {
    setIsStarted(false);
    if (isRecording) {
      handleStopRecording();
    } else {
      setIsTimerActive(false);
      setIsPreparation(false);
      toast.info("Stopped.");
    }
  };

  const handleStopRecording = async () => {
    if (!isRecording || !audioStream) {
      toast.error('No recording in progress');
      return;
    }

    try {
      // Stop Groq transcription
      const finalResult = await groqSpeechService.stopRealTimeTranscription();
      setIsGroqTranscribing(false);
      
      // Stop audio stream
      audioStream.getTracks().forEach(track => track.stop());
      
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      
      setIsRecording(false);
      setIsTimerActive(false);
      setIsPreparation(false);

      // Calculate actual recording time
      const actualRecordingTime = Math.floor((Date.now() - recordingStartTimeRef.current) / 1000);

      // Combine all transcription chunks for final text
      const allTranscribedText = transcriptionChunks
        .map(chunk => chunk.text)
        .join(' ')
        .trim();
      
      const finalTranscription = finalResult?.text || allTranscribedText || transcription;

      // Check if we have transcribed content
      const hasTranscribedContent = finalTranscription.length > 0;
      
      // Only evaluate if actual speech was detected
      if (!hasSpeech && !hasTranscribedContent) {
        toast.error("No speech detected. Please try again and make sure you're speaking into the microphone.");
        await cleanupAudio();
        return;
      }
      
      // Calculate accuracy score based on content analysis
      const wordCount = finalTranscription.split(/\s+/).filter(word => word.length > 0).length;
      const calculatedAccuracy = Math.min(100, Math.max(5, (wordCount / 100) * 70 + 10));
      setAccuracyScore(calculatedAccuracy);
      
      // Generate feedback based on transcribed text
      const feedback = await generateTopicFeedback(
        finalTranscription, 
        actualRecordingTime,
        silenceDetected
      );

      // Update responses array
      const newResponses = [...responses];
      newResponses[currentRound] = finalTranscription;
      setResponses(newResponses);

      // Mark this round as recorded
      const newHasRecorded = [...hasRecorded];
      newHasRecorded[currentRound] = true;
      setHasRecorded(newHasRecorded);

      toast.success(`Recording completed! Round ${currentRound + 1} finished.`);
      
    } catch (error) {
      console.error('Error stopping recording:', error);
      toast.error('Error processing recording. Please try again.');
    }

    await cleanupAudio();
  };

  const handleTimerComplete = () => {
    if (isPreparation) {
      setIsPreparation(false);
      setIsTimerActive(false);
      toast.success("Preparation time complete! Start speaking now.");
      // Small delay to ensure state updates before starting recording
      setTimeout(() => {
        startAudioRecording();
      }, 100);
    } else if (isRecording) {
      handleStopRecording();
      toast.info("Time's up! Your response has been recorded.");
    }
  };

  const nextRound = () => {
    if (currentRound < rounds.length - 1) {
      setCurrentRound(currentRound + 1);
      setRecordingTime(0);
      setTranscription('');
      setLiveTranscription('');
      setTranscriptionChunks([]);
      setAccuracyScore(0);
      setIsStarted(false);
      setIsPreparation(false);
      setIsTimerActive(false);
      setHasSpeech(false);
      setSilenceDetected(false);
    }
  };

  const prevRound = () => {
    if (currentRound > 0) {
      setCurrentRound(currentRound - 1);
      setRecordingTime(0);
      setTranscription('');
      setLiveTranscription('');
      setTranscriptionChunks([]);
      setAccuracyScore(0);
      setIsStarted(false);
      setIsPreparation(false);
      setIsTimerActive(false);
      setHasSpeech(false);
      setSilenceDetected(false);
    }
  };

  const handleComplete = () => {
    // Pass both responses and feedback data for comprehensive analysis
    onComplete(responses, topicFeedback);
  };

  const allRoundsCompleted = hasRecorded.every(recorded => recorded);
  const currentFeedback = topicFeedback[currentRound];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="outline" size="sm" onClick={onBack}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Dashboard
              </Button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Speaking Test</h1>
                <p className="text-gray-600">Round {currentRound + 1} of {rounds.length}</p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm text-gray-500">Progress</div>
              <div className="text-lg font-semibold">
                {hasRecorded.filter(Boolean).length}/{rounds.length} completed
              </div>
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Main Test Area */}
          <div className="space-y-6">
            {/* Round Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-sm font-medium">
                    Round {currentRound + 1}
                  </span>
                  {currentRoundData.title}
                  {hasRecorded[currentRound] && (
                    <CheckCircle className="w-5 h-5 text-green-500 ml-auto" />
                  )}
                </CardTitle>
                <CardDescription>
                  {currentRoundData.description}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h4 className="font-medium mb-2">Task:</h4>
                  <p className="text-sm text-gray-600">{currentRoundData.task}</p>
                </div>

                {currentTopic && (
                  <div>
                    <h4 className="font-medium mb-2">Your Topic:</h4>
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                      <p className="text-sm font-medium text-yellow-800">{currentTopic}</p>
                    </div>
                  </div>
                )}

                {currentRoundData.keyPoints && (
                  <div>
                    <h4 className="font-medium mb-2">Key Points to Cover:</h4>
                    <ul className="text-sm text-gray-600 space-y-1">
                      {currentRoundData.keyPoints.map((point, index) => (
                        <li key={index} className="flex items-start gap-2">
                          <span className="text-blue-500 mt-1">•</span>
                          {point}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Timer and Recording Controls */}
            <Card>
              <CardHeader>
                <CardTitle>
                  {isPreparation ? 'Preparation Time' : 'Recording'}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {(isTimerActive || isRecording) && (
                  <TestTimer
                    duration={isPreparation ? (currentRoundData.preparationTime || 60) : currentRoundData.duration}
                    isActive={isTimerActive}
                    onTimeUp={handleTimerComplete}
                  />
                )}

                <div className="flex flex-col items-center space-y-4">
                  {/* Microphone Permission Status */}
                  {microphonePermission === 'denied' && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-3 w-full">
                      <p className="text-red-800 text-sm">
                        Microphone access denied. Please allow microphone permissions and refresh the page.
                      </p>
                    </div>
                  )}

                  {/* Volume Level Indicator */}
                  {isRecording && (
                    <div className="flex items-center gap-2 w-full">
                      <Volume2 className="w-5 h-5 text-gray-500" />
                      <div className="flex-1 bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-green-500 h-2 rounded-full transition-all duration-200"
                          style={{ width: `${Math.min(100, (volumeLevel / 100) * 100)}%` }}
                        />
                      </div>
                      <span className="text-sm text-gray-500">
                        {volumeLevel > 30 ? '🎤' : '🔇'}
                      </span>
                    </div>
                  )}

                  {/* Start/Stop Buttons */}
                  <div className="flex gap-2 w-full">
                    <Button
                      size="lg"
                      onClick={handleStart}
                      disabled={microphonePermission === 'denied' || isStarted}
                      className="flex-1"
                    >
                      <Mic className="w-5 h-5 mr-2" />
                      Start
                    </Button>
                    <Button
                      size="lg"
                      variant="destructive"
                      onClick={handleStop}
                      disabled={!isStarted}
                      className="flex-1"
                    >
                      <MicOff className="w-5 h-5 mr-2" />
                      Stop {isRecording && `(${Math.floor(recordingTime / 60)}:${(recordingTime % 60).toString().padStart(2, '0')})`}
                    </Button>
                  </div>

                  {/* Groq Status */}
                  {isGroqTranscribing && (
                    <div className="text-sm text-blue-600 flex items-center gap-2">
                      <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                      Speech recognition active...
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Live Transcription and Feedback */}
          <div className="space-y-6">
            {/* Live Speech Transcription */}
            <Card>
              <CardHeader>
                <CardTitle>Live Speech Recognition</CardTitle>
                <CardDescription>
                  See your speech converted to text in real-time
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="min-h-[200px] max-h-[300px] overflow-y-auto">
                  {/* Final transcription */}
                  {transcription && (
                    <div className="mb-4">
                      <h4 className="text-sm font-medium text-gray-700 mb-2">Transcribed Text:</h4>
                      <div className="bg-gray-50 rounded-lg p-3 text-sm">
                        {transcription}
                      </div>
                    </div>
                  )}
                  
                  {/* Live transcription */}
                  {liveTranscription && (
                    <div className="mb-4">
                      <h4 className="text-sm font-medium text-blue-700 mb-2">Speaking now:</h4>
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-800">
                        {liveTranscription}
                        <span className="inline-block w-2 h-4 bg-blue-500 ml-1 animate-pulse"></span>
                      </div>
                    </div>
                  )}

                  {/* Accuracy Score */}
                  {accuracyScore > 0 && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                      <h4 className="text-sm font-medium text-green-700 mb-1">Accuracy Score:</h4>
                      <div className="text-2xl font-bold text-green-800">{Math.round(accuracyScore)}%</div>
                    </div>
                  )}

                  {!transcription && !liveTranscription && !isRecording && (
                    <div className="text-center text-gray-500 py-8">
                      <Mic className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p>Start recording to see live transcription</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Progress Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                  Round Progress
                </CardTitle>
                <CardDescription>
                  Complete all rounds to see your comprehensive assessment
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {rounds.map((round, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className={`w-3 h-3 rounded-full ${
                          index === currentRound
                            ? 'bg-blue-500'
                            : hasRecorded[index]
                            ? 'bg-green-500'
                            : 'bg-gray-300'
                        }`} />
                        <span className="font-medium">{round.title}</span>
                      </div>
                      <div className="text-sm text-gray-600">
                        {hasRecorded[index] ? (
                          <span className="flex items-center gap-1 text-green-600">
                            <CheckCircle className="w-4 h-4" />
                            Completed
                          </span>
                        ) : index === currentRound ? (
                          <span className="text-blue-600">Current</span>
                        ) : (
                          <span className="text-gray-400">Pending</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                {allRoundsCompleted && (
                  <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                    <p className="text-green-800 text-sm font-medium text-center">
                      🎉 All rounds completed! Click "Complete Test" to see your comprehensive feedback.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Navigation */}
        <div className="bg-white rounded-lg shadow-sm p-6 mt-6">
          <div className="flex justify-between items-center">
            <Button
              variant="outline"
              onClick={prevRound}
              disabled={currentRound === 0}
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Previous Round
            </Button>

            <div className="flex gap-2">
              {rounds.map((_, index) => (
                <div
                  key={index}
                  className={`w-3 h-3 rounded-full ${
                    index === currentRound
                      ? 'bg-blue-500'
                      : hasRecorded[index]
                      ? 'bg-green-500'
                      : 'bg-gray-300'
                  }`}
                />
              ))}
            </div>

            {currentRound === rounds.length - 1 ? (
              <Button
                onClick={handleComplete}
                disabled={!allRoundsCompleted}
                className="bg-green-600 hover:bg-green-700"
              >
                Complete Test
                <CheckCircle className="w-4 h-4 ml-2" />
              </Button>
            ) : (
              <Button
                onClick={nextRound}
                disabled={currentRound >= rounds.length - 1}
              >
                Next Round
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
