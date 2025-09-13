// Groq service for speech-to-text using Whisper model
// Handles real-time audio transcription with Web Speech API fallback

// Replace this with your actual Groq API key
const GROQ_API_KEY = 'YOUR_GROQ_API_KEY_HERE';
const GROQ_BASE_URL = 'https://api.groq.com/openai/v1';

export interface TranscriptionResult {
  text: string;
  confidence?: number;
  timestamp?: number;
}

export interface TranscriptionChunk {
  text: string;
  isFinal: boolean;
  timestamp: number;
}

// Web Speech API fallback
declare global {
  interface Window {
    webkitSpeechRecognition: any;
    SpeechRecognition: any;
  }
}

export class GroqSpeechService {
  private apiKey: string;
  private isTranscribing: boolean = false;
  private mediaRecorder: MediaRecorder | null = null;
  private audioChunks: Blob[] = [];
  private onTranscriptionCallback?: (chunk: TranscriptionChunk) => void;
  private transcriptionInterval?: NodeJS.Timeout;
  private speechRecognition: any = null;
  private useWebSpeechAPI: boolean = true; // Enable Web Speech API by default

  constructor(apiKey: string = GROQ_API_KEY) {
    this.apiKey = apiKey;
    this.initializeSpeechRecognition();
  }

  // Initialize Web Speech API
  private initializeSpeechRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (SpeechRecognition) {
      this.speechRecognition = new SpeechRecognition();
      this.speechRecognition.continuous = true;
      this.speechRecognition.interimResults = true;
      this.speechRecognition.lang = 'en-US';
      this.speechRecognition.maxAlternatives = 1;
      
      console.log('Web Speech API initialized successfully');
    } else {
      console.warn('Web Speech API not supported in this browser');
      this.useWebSpeechAPI = false;
    }
  }

  // Convert audio blob to text using Groq Whisper
  async transcribeAudio(audioBlob: Blob): Promise<TranscriptionResult> {
    // Check if API key is properly set
    if (!this.apiKey || this.apiKey === 'YOUR_GROQ_API_KEY_HERE') {
      console.warn('Groq API key not configured, using Web Speech API');
      return this.mockTranscription();
    }

    const formData = new FormData();
    formData.append('file', audioBlob, 'audio.wav');
    formData.append('model', 'whisper-large-v3');
    formData.append('response_format', 'json');
    formData.append('language', 'en');

    try {
      const response = await fetch(`${GROQ_BASE_URL}/audio/transcriptions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`Groq API error ${response.status}: ${errorText}`);
        return this.mockTranscription();
      }

      const result = await response.json();
      return {
        text: result.text || '',
        timestamp: Date.now(),
      };
    } catch (error) {
      console.error('Groq transcription error:', error);
      return this.mockTranscription();
    }
  }

  // Mock transcription for demonstration (you can remove this in production)
  private mockTranscription(): TranscriptionResult {
    return {
      text: "Sample transcription - please configure Groq API key for real transcription",
      timestamp: Date.now(),
    };
  }

  // Start real-time transcription
  async startRealTimeTranscription(
    stream: MediaStream,
    onTranscription: (chunk: TranscriptionChunk) => void
  ): Promise<void> {
    if (this.isTranscribing) {
      throw new Error('Transcription already in progress');
    }

    this.isTranscribing = true;
    this.onTranscriptionCallback = onTranscription;
    this.audioChunks = [];

    // Use Web Speech API if available, otherwise fallback to Groq with audio chunks
    if (this.useWebSpeechAPI && this.speechRecognition) {
      return this.startWebSpeechRecognition();
    } else {
      return this.startGroqTranscription(stream);
    }
  }

  // Start Web Speech API recognition
  private async startWebSpeechRecognition(): Promise<void> {
    if (!this.speechRecognition) {
      throw new Error('Speech recognition not available');
    }

    console.log('Starting Web Speech API recognition...');

    this.speechRecognition.onstart = () => {
      console.log('Speech recognition started');
    };

    this.speechRecognition.onresult = (event: any) => {
      let finalTranscript = '';
      let interimTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        
        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        } else {
          interimTranscript += transcript;
        }
      }

      // Send final results
      if (finalTranscript && this.onTranscriptionCallback) {
        this.onTranscriptionCallback({
          text: finalTranscript,
          isFinal: true,
          timestamp: Date.now()
        });
      }

      // Send interim results
      if (interimTranscript && this.onTranscriptionCallback) {
        this.onTranscriptionCallback({
          text: interimTranscript,
          isFinal: false,
          timestamp: Date.now()
        });
      }
    };

    this.speechRecognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      
      if (event.error === 'not-allowed') {
        throw new Error('Microphone permission denied. Please allow microphone access.');
      } else if (event.error === 'no-speech') {
        console.warn('No speech detected, continuing...');
      } else if (event.error === 'network') {
        console.warn('Network error in speech recognition, continuing...');
      } else {
        console.error(`Speech recognition error: ${event.error}`);
      }
    };

    this.speechRecognition.onend = () => {
      console.log('Speech recognition ended');
      // Restart if still transcribing (for continuous recognition)
      if (this.isTranscribing) {
        try {
          this.speechRecognition.start();
        } catch (error) {
          console.warn('Could not restart speech recognition:', error);
        }
      }
    };

    try {
      this.speechRecognition.start();
    } catch (error) {
      console.error('Error starting speech recognition:', error);
      throw new Error('Failed to start speech recognition');
    }
  }

  // Start Groq transcription with audio chunks (fallback method)
  private async startGroqTranscription(stream: MediaStream): Promise<void> {
    console.log('Starting Groq transcription with audio chunks...');

    // Configure MediaRecorder for chunked recording
    const options = {
      mimeType: 'audio/webm;codecs=opus',
      audioBitsPerSecond: 16000,
    };

    this.mediaRecorder = new MediaRecorder(stream, options);

    // Collect audio chunks
    this.mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        this.audioChunks.push(event.data);
      }
    };

    // Process chunks when recorder stops (every few seconds)
    this.mediaRecorder.onstop = async () => {
      if (this.audioChunks.length > 0) {
        const audioBlob = new Blob(this.audioChunks, { type: 'audio/webm' });
        try {
          const result = await this.transcribeAudio(audioBlob);
          if (result.text.trim() && this.onTranscriptionCallback) {
            this.onTranscriptionCallback({
              text: result.text,
              isFinal: false,
              timestamp: result.timestamp || Date.now(),
            });
          }
        } catch (error) {
          console.error('Chunk transcription error:', error);
        }
        this.audioChunks = [];
      }
    };

    // Start recording
    this.mediaRecorder.start();

    // Set up interval to process chunks every 3 seconds
    this.transcriptionInterval = setInterval(() => {
      if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
        this.mediaRecorder.stop();
        this.mediaRecorder.start();
      }
    }, 3000);
  }

  // Stop real-time transcription
  async stopRealTimeTranscription(): Promise<TranscriptionResult | null> {
    if (!this.isTranscribing) {
      return null;
    }

    this.isTranscribing = false;

    // Stop Web Speech API if being used
    if (this.speechRecognition) {
      try {
        this.speechRecognition.stop();
      } catch (error) {
        console.warn('Error stopping speech recognition:', error);
      }
    }

    // Clear interval
    if (this.transcriptionInterval) {
      clearInterval(this.transcriptionInterval);
      this.transcriptionInterval = undefined;
    }

    // Stop MediaRecorder and get final transcription if using Groq
    if (this.mediaRecorder) {
      return new Promise((resolve) => {
        if (!this.mediaRecorder) {
          resolve(null);
          return;
        }

        this.mediaRecorder.onstop = async () => {
          if (this.audioChunks.length > 0) {
            const audioBlob = new Blob(this.audioChunks, { type: 'audio/webm' });
            try {
              const result = await this.transcribeAudio(audioBlob);
              if (this.onTranscriptionCallback) {
                this.onTranscriptionCallback({
                  text: result.text,
                  isFinal: true,
                  timestamp: result.timestamp || Date.now(),
                });
              }
              resolve(result);
            } catch (error) {
              console.error('Final transcription error:', error);
              resolve(null);
            }
          } else {
            resolve(null);
          }
          this.audioChunks = [];
        };

        this.mediaRecorder.stop();
      });
    }

    return null;
  }

  // Check if transcription is in progress
  isTranscribingActive(): boolean {
    return this.isTranscribing;
  }

  // Cleanup resources
  cleanup(): void {
    if (this.transcriptionInterval) {
      clearInterval(this.transcriptionInterval);
    }
    
    if (this.speechRecognition) {
      try {
        this.speechRecognition.stop();
      } catch (error) {
        console.warn('Error stopping speech recognition during cleanup:', error);
      }
    }
    
    this.isTranscribing = false;
    this.mediaRecorder = null;
    this.audioChunks = [];
    this.onTranscriptionCallback = undefined;
  }
}

// Singleton instance
export const groqSpeechService = new GroqSpeechService();

// Utility function to check microphone permissions
export async function checkMicrophonePermission(): Promise<boolean> {
  try {
    const permission = await navigator.permissions.query({ name: 'microphone' as PermissionName });
    return permission.state === 'granted';
  } catch (error) {
    console.warn('Permission API not supported, trying direct access');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(track => track.stop());
      return true;
    } catch {
      return false;
    }
  }
}

// Utility function to request microphone access
export async function requestMicrophoneAccess(): Promise<MediaStream> {
  try {
    return await navigator.mediaDevices.getUserMedia({ 
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        sampleRate: 16000,
      } 
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.name === 'NotAllowedError') {
        throw new Error('Microphone access denied. Please allow microphone permissions and try again.');
      } else if (error.name === 'NotFoundError') {
        throw new Error('No microphone found. Please connect a microphone and try again.');
      } else if (error.name === 'NotReadableError') {
        throw new Error('Microphone is being used by another application. Please close other apps and try again.');
      }
    }
    throw new Error('Failed to access microphone. Please check your permissions and try again.');
  }
}
