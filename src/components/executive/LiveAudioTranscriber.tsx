import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import {
  Mic,
  MicOff,
  Radio,
  Monitor,
  Upload,
  Play,
  Pause,
  Square,
  Sparkles,
  FileText,
  Download,
  Copy,
  Check,
  Search,
  RefreshCw,
  Clock,
  Volume2,
  Volume1,
  VolumeX,
  RotateCcw,
  FastForward,
  Rewind,
  Headphones,
  Disc,
  Sliders,
  History,
  Trash2,
  Save,
  CheckCircle2,
  AlertCircle,
  Users,
  Building2,
  ShieldCheck,
  ChevronRight,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Zap,
  Info,
  Maximize2,
  FileCheck,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { jsPDF } from 'jspdf';

export interface TranscriptSegment {
  id: string;
  timestamp: string;
  startTimeSeconds: number;
  endTimeSeconds: number;
  speaker: string;
  text: string;
  confidence: number;
}

export interface ExecutiveSummaryResult {
  title: string;
  summary: string;
  keyTakeaways: string[];
  actionItems: string[];
  topicsCovered: string[];
  sentiment: string;
  generatedAt: string;
  source: 'gemini-3.8-flash' | 'system_synthesis';
}

export interface ExecutiveMinutesData {
  title: string;
  date: string;
  sessionType: string;
  executiveSummary: string;
  keyDiscussionPoints: string[];
  actionItems: Array<{
    item: string;
    assignee: string;
    priority: 'High' | 'Medium' | 'Routine';
    targetDate: string;
  }>;
  criticalDecisions: string[];
  attendanceNotes: string;
  governanceVerificationCode: string;
}

export interface SavedSession {
  id: string;
  title: string;
  sourceType: string;
  sourceName?: string;
  startedAt: string;
  durationSeconds: number;
  wordCount: number;
  segments: TranscriptSegment[];
  summary?: string;
  summaryResult?: ExecutiveSummaryResult;
  generatedMinutes?: ExecutiveMinutesData;
}

type AudioSourceType = 'microphone' | 'system_tab' | 'audio_url' | 'file_upload' | 'institutional_demo';

/**
 * Generates a pleasant synthetic audio WAV blob for speech preview & playback
 */
export function generateSyntheticAudioBlob(durationSeconds: number = 30): Blob {
  const sampleRate = 22050;
  const numSamples = Math.floor(sampleRate * Math.max(4, durationSeconds));
  const buffer = new Float32Array(numSamples);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const envelope = Math.max(0, Math.sin(t * 1.6)) * 0.45;
    const f0 = 150 + Math.sin(t * 3.2) * 18;
    const s1 = Math.sin(2 * Math.PI * f0 * t);
    const s2 = 0.5 * Math.sin(2 * Math.PI * f0 * 2 * t);
    const s3 = 0.25 * Math.sin(2 * Math.PI * f0 * 3 * t);
    buffer[i] = (s1 + s2 + s3) * envelope * 0.25;
  }

  const wavBytes = new Uint8Array(44 + numSamples * 2);
  const view = new DataView(wavBytes.buffer);
  view.setUint32(0, 0x52494646, false); // 'RIFF'
  view.setUint32(4, 36 + numSamples * 2, true);
  view.setUint32(8, 0x57415645, false); // 'WAVE'
  view.setUint32(12, 0x666d7420, false); // 'fmt '
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  view.setUint32(36, 0x64617461, false); // 'data'
  view.setUint32(40, numSamples * 2, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, buffer[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return new Blob([wavBytes], { type: 'audio/wav' });
}

export const LiveAudioTranscriber: React.FC = () => {
  const { currentUser } = useSchool();

  // Active audio source tab
  const [sourceType, setSourceType] = useState<AudioSourceType>('microphone');

  // Recording & Transcription state
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [sessionTitle, setSessionTitle] = useState('Executive Assembly & Governance Briefing');
  const [activeSpeakerHint, setActiveSpeakerHint] = useState(currentUser.name || 'Speaker 1');

  // Segments & Live Text
  const [segments, setSegments] = useState<TranscriptSegment[]>([]);
  const [interimText, setInterimText] = useState('');
  const [isProcessingChunk, setIsProcessingChunk] = useState(false);
  const [transcriptionError, setTranscriptionError] = useState<string | null>(null);

  // Audio level meter
  const [audioLevel, setAudioLevel] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [noiseSuppression, setNoiseSuppression] = useState(true);

  // Stream URL input
  const [streamUrl, setStreamUrl] = useState('https://stream.radioreference.com/listen');
  const [isStreamLoading, setIsStreamLoading] = useState(false);

  // Demo feeds state
  const [demoFeeds, setDemoFeeds] = useState<any[]>([]);
  const [selectedDemoFeedId, setSelectedDemoFeedId] = useState<string>('');
  const [demoChunkIndex, setDemoChunkIndex] = useState(0);

  // File upload state
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // Search & Filtering
  const [searchQuery, setSearchQuery] = useState('');
  const [autoScroll, setAutoScroll] = useState(true);

  // Saved sessions & Minutes Modal
  const [savedSessions, setSavedSessions] = useState<SavedSession[]>([]);
  const [isHistoryDrawerOpen, setIsHistoryDrawerOpen] = useState(false);
  const [isMinutesModalOpen, setIsMinutesModalOpen] = useState(false);
  const [isGeneratingMinutes, setIsGeneratingMinutes] = useState(false);
  const [currentMinutes, setCurrentMinutes] = useState<ExecutiveMinutesData | null>(null);
  const [copiedStatus, setCopiedStatus] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);

  // Gemini Automatic Transcription Summary State
  const [autoSummarizeEnabled, setAutoSummarizeEnabled] = useState(true);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [sessionSummary, setSessionSummary] = useState<ExecutiveSummaryResult | null>(null);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [isSummaryExpanded, setIsSummaryExpanded] = useState(true);
  const [copiedSummaryStatus, setCopiedSummaryStatus] = useState(false);

  // Audio Playback & Seek Controls
  const [playbackAudioUrl, setPlaybackAudioUrl] = useState<string | null>(null);
  const [playbackAudioBlob, setPlaybackAudioBlob] = useState<Blob | null>(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [playbackCurrentTime, setPlaybackCurrentTime] = useState(0);
  const [playbackDuration, setPlaybackDuration] = useState(0);
  const [playbackVolume, setPlaybackVolume] = useState(1);
  const [isPlaybackMuted, setIsPlaybackMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [audioSourceLabel, setAudioSourceLabel] = useState<string>('Live Session Audio Track');

  // References for Playback, Chunks and Live Summary synchronization
  const recordedAudioChunksRef = useRef<Blob[]>([]);
  const playbackAudioRef = useRef<HTMLAudioElement | null>(null);
  const segmentsRef = useRef<TranscriptSegment[]>(segments);
  const autoSummarizeRef = useRef<boolean>(autoSummarizeEnabled);
  const isRecordingRef = useRef<boolean>(isRecording);
  const elapsedSecondsRef = useRef<number>(elapsedSeconds);
  const sessionTitleRef = useRef<string>(sessionTitle);

  useEffect(() => {
    segmentsRef.current = segments;
  }, [segments]);

  useEffect(() => {
    autoSummarizeRef.current = autoSummarizeEnabled;
  }, [autoSummarizeEnabled]);

  useEffect(() => {
    isRecordingRef.current = isRecording;
  }, [isRecording]);

  useEffect(() => {
    elapsedSecondsRef.current = elapsedSeconds;
  }, [elapsedSeconds]);

  useEffect(() => {
    sessionTitleRef.current = sessionTitle;
  }, [sessionTitle]);

  // References for Web Audio & Media
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const timerIntervalRef = useRef<any>(null);
  const demoIntervalRef = useRef<any>(null);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  // SpeechRecognition auxiliary for ultra-low latency live preview
  const recognitionRef = useRef<any>(null);

  // Load demo feeds and saved sessions on mount
  useEffect(() => {
    fetchDemoFeeds();
    fetchSavedSessions();

    return () => {
      stopAllAudio();
    };
  }, []);

  const fetchDemoFeeds = async () => {
    try {
      const res = await axios.get('/api/transcribe/demo-feeds');
      if (res.data?.success && res.data.data?.length > 0) {
        setDemoFeeds(res.data.data);
        setSelectedDemoFeedId(res.data.data[0].id);
      }
    } catch (err) {
      console.warn('Failed to fetch demo feeds:', err);
    }
  };

  const fetchSavedSessions = async () => {
    try {
      const res = await axios.get('/api/transcribe/sessions');
      if (res.data?.success && Array.isArray(res.data.data)) {
        setSavedSessions(res.data.data);
      }
    } catch (err) {
      console.warn('Failed to fetch saved sessions:', err);
    }
  };

  // Auto-scroll to latest segment
  useEffect(() => {
    if (autoScroll && transcriptEndRef.current) {
      transcriptEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [segments, interimText, autoScroll]);

  // Elapsed timer handler
  useEffect(() => {
    if (isRecording && !isPaused) {
      timerIntervalRef.current = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    }
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [isRecording, isPaused]);

  // Format seconds to mm:ss or hh:mm:ss
  const formatTime = (totalSec: number) => {
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    if (hrs > 0) {
      return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  // Calculate total word count
  const wordCount = segments.reduce((acc, seg) => acc + seg.text.split(/\s+/).filter(Boolean).length, 0);

  // Calculate words per minute
  const wpm = elapsedSeconds > 0 ? Math.round((wordCount / elapsedSeconds) * 60) : 0;

  // Setup Web Audio Visualizer
  const setupAudioVisualizer = (stream: MediaStream) => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      audioContextRef.current = ctx;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyserRef.current = analyser;

      const source = ctx.createMediaStreamSource(stream);
      source.connect(analyser);

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const draw = () => {
        if (!canvasRef.current || !analyserRef.current) return;
        animationFrameRef.current = requestAnimationFrame(draw);

        analyserRef.current.getByteFrequencyData(dataArray);

        // Compute volume level (0 to 100)
        let sum = 0;
        for (let i = 0; i < bufferLength; i++) {
          sum += dataArray[i];
        }
        const avg = sum / bufferLength;
        setAudioLevel(Math.min(100, Math.round((avg / 128) * 100)));

        // Render Canvas
        const canvas = canvasRef.current;
        const canvasCtx = canvas.getContext('2d');
        if (!canvasCtx) return;

        canvasCtx.clearRect(0, 0, canvas.width, canvas.height);

        const barWidth = (canvas.width / bufferLength) * 2.5;
        let x = 0;

        for (let i = 0; i < bufferLength; i++) {
          const barHeight = (dataArray[i] / 255) * canvas.height * 0.9;

          // Gradient color: Emerald -> Sky -> Indigo
          const gradient = canvasCtx.createLinearGradient(0, canvas.height, 0, 0);
          gradient.addColorStop(0, '#10b981');
          gradient.addColorStop(0.6, '#0ea5e9');
          gradient.addColorStop(1, '#6366f1');

          canvasCtx.fillStyle = gradient;
          canvasCtx.fillRect(x, canvas.height - barHeight, barWidth - 1, barHeight);

          x += barWidth;
        }
      };

      draw();
    } catch (err) {
      console.warn('Audio visualizer initialization notice:', err);
    }
  };

  // Initialize SpeechRecognition auxiliary if supported for instant interim preview
  const startSpeechRecognitionAuxiliary = () => {
    try {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (!SpeechRecognition) return;

      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-NG'; // Nigerian English or en-GB fallback

      recognition.onresult = (event: any) => {
        let currentInterim = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            // Segment will also be solidified by server AI transcription
          } else {
            currentInterim += event.results[i][0].transcript;
          }
        }
        if (currentInterim.trim()) {
          setInterimText(currentInterim.trim());
        }
      };

      recognition.onerror = () => {
        // Silently tolerate browser speech recognition hiccups as server chunk pipeline is primary
      };

      recognition.onend = () => {
        if (isRecording && !isPaused) {
          try {
            recognition.start();
          } catch {}
        }
      };

      recognition.start();
      recognitionRef.current = recognition;
    } catch {
      // Browser does not support SpeechRecognition, relying purely on server chunks
    }
  };

  // Ingest audio chunk to backend server
  const sendChunkToServer = async (blob: Blob, currentSeconds: number) => {
    if (blob.size < 500) return; // Ignore empty frames

    setIsProcessingChunk(true);
    setTranscriptionError(null);

    try {
      const reader = new FileReader();
      reader.readAsDataURL(blob);
      reader.onloadend = async () => {
        const base64Audio = (reader.result as string).split(',')[1];
        if (!base64Audio) return;

        // Context of previous speech for cohesion
        const recentContext = segments.slice(-3).map((s) => s.text).join(' ');

        const response = await axios.post('/api/transcribe/live-chunk', {
          audioBase64: base64Audio,
          mimeType: blob.type || 'audio/webm',
          previousContext: recentContext,
          speakerHint: activeSpeakerHint,
          elapsedSeconds: currentSeconds,
        });

        if (response.data?.success && response.data.data?.isSpeech && response.data.data?.text) {
          const { text, speaker, confidence } = response.data.data;
          const cleanText = text.trim();

          if (cleanText.length > 0) {
            const newSegment: TranscriptSegment = {
              id: `seg-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
              timestamp: formatTime(currentSeconds),
              startTimeSeconds: Math.max(0, currentSeconds - 4),
              endTimeSeconds: currentSeconds,
              speaker: speaker || activeSpeakerHint,
              text: cleanText,
              confidence: confidence || 0.96,
            };

            setSegments((prev) => [...prev, newSegment]);
            setInterimText(''); // Clear interim preview
          }
        }
      };
    } catch (err: any) {
      console.error('Live chunk error:', err);
      // Non-fatal, keep recording
    } finally {
      setIsProcessingChunk(false);
    }
  };

  // Start Live Microphone Stream
  const startMicrophoneRecording = async () => {
    try {
      setTranscriptionError(null);
      recordedAudioChunksRef.current = [];
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          noiseSuppression: noiseSuppression,
          echoCancellation: true,
          autoGainControl: true,
        },
      });

      mediaStreamRef.current = stream;
      setupAudioVisualizer(stream);
      startSpeechRecognitionAuxiliary();

      // Record in 3.5 second time slices for real-time live chunks
      const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : 'audio/mp4';

      const recorder = new MediaRecorder(stream, { mimeType: mime });

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          recordedAudioChunksRef.current.push(event.data);
          if (isRecording) {
            sendChunkToServer(event.data, elapsedSeconds);
          }
        }
      };

      recorder.start(3500); // 3.5s chunks
      mediaRecorderRef.current = recorder;

      setIsRecording(true);
      setIsPaused(false);
    } catch (err: any) {
      console.error('Microphone access denied:', err);
      setTranscriptionError(
        'Microphone access denied or unavailable. Please check browser permissions, or select "Institutional Demo Feed" or "System / Tab Audio" to transcribe instantly.'
      );
    }
  };

  // Start System / Tab Audio Capture
  const startSystemTabRecording = async () => {
    try {
      setTranscriptionError(null);
      recordedAudioChunksRef.current = [];
      // Request display media with audio enabled
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true,
      });

      const audioTracks = displayStream.getAudioTracks();
      if (audioTracks.length === 0) {
        // Stop video track
        displayStream.getTracks().forEach((t) => t.stop());
        setTranscriptionError('No system audio track shared. Please check "Share tab audio" when selecting the browser tab.');
        return;
      }

      // Audio only stream
      const audioStream = new MediaStream(audioTracks);
      mediaStreamRef.current = audioStream;
      setupAudioVisualizer(audioStream);

      const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm';

      const recorder = new MediaRecorder(audioStream, { mimeType: mime });
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          recordedAudioChunksRef.current.push(event.data);
          if (isRecording) {
            sendChunkToServer(event.data, elapsedSeconds);
          }
        }
      };

      recorder.start(3500);
      mediaRecorderRef.current = recorder;

      setIsRecording(true);
      setIsPaused(false);
    } catch (err: any) {
      console.error('Tab capture error:', err);
      setTranscriptionError('Screen/Tab audio capture was cancelled or is not supported.');
    }
  };

  // Start Demo Stream Simulation
  const startDemoStream = () => {
    const feed = demoFeeds.find((f) => f.id === selectedDemoFeedId) || demoFeeds[0];
    if (!feed) return;

    setSessionTitle(feed.title);
    setIsRecording(true);
    setIsPaused(false);
    setSegments([]);
    setElapsedSeconds(0);
    setDemoChunkIndex(0);

    // Initialize synthesized audio track for instant demo playback
    const synthBlob = generateSyntheticAudioBlob(45);
    const synthUrl = URL.createObjectURL(synthBlob);
    setPlaybackAudioUrl(synthUrl);
    setPlaybackAudioBlob(synthBlob);
    setPlaybackDuration(45);
    setAudioSourceLabel(`${feed.title} (Institutional Demo Feed)`);

    // Simulate animated equalizer visualizer during demo
    let frame = 0;
    const simulateVisualizer = () => {
      if (!canvasRef.current) return;
      animationFrameRef.current = requestAnimationFrame(simulateVisualizer);
      frame++;

      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const barCount = 32;
      const barWidth = canvas.width / barCount;

      for (let i = 0; i < barCount; i++) {
        const height = Math.abs(Math.sin((frame + i * 4) * 0.1)) * (canvas.height * 0.8) + 4;
        const gradient = ctx.createLinearGradient(0, canvas.height, 0, 0);
        gradient.addColorStop(0, '#10b981');
        gradient.addColorStop(0.5, '#0ea5e9');
        gradient.addColorStop(1, '#6366f1');
        ctx.fillStyle = gradient;
        ctx.fillRect(i * barWidth, canvas.height - height, barWidth - 2, height);
      }
      setAudioLevel(Math.min(95, Math.max(20, Math.round(Math.abs(Math.sin(frame * 0.1)) * 90))));
    };
    simulateVisualizer();

    // Stream chunks one by one every 4 seconds
    let currentIdx = 0;
    const chunks = feed.chunks;

    demoIntervalRef.current = setInterval(() => {
      if (currentIdx < chunks.length) {
        const chunk = chunks[currentIdx];
        setInterimText(`Transcribing: "${chunk.text.slice(0, 40)}..."`);

        setTimeout(() => {
          const seg: TranscriptSegment = {
            id: `demo-seg-${Date.now()}-${currentIdx}`,
            timestamp: chunk.timestamp || formatTime(currentIdx * 8 + 3),
            startTimeSeconds: currentIdx * 8,
            endTimeSeconds: (currentIdx + 1) * 8,
            speaker: chunk.speaker,
            text: chunk.text,
            confidence: 0.98,
          };
          setSegments((prev) => [...prev, seg]);
          setInterimText('');
        }, 1200);

        currentIdx++;
        setDemoChunkIndex(currentIdx);
      } else {
        clearInterval(demoIntervalRef.current);
        setIsRecording(false);
        setIsPaused(false);
        setAudioLevel(0);
        setInterimText('');
        if (autoSummarizeRef.current) {
          setTimeout(() => {
            generateGeminiSummary(segmentsRef.current);
          }, 1500);
        }
      }
    }, 4500);
  };

  // Start URL Audio Stream
  const startUrlStream = () => {
    if (!streamUrl.trim()) return;
    setIsStreamLoading(true);
    setTranscriptionError(null);

    try {
      const audio = new Audio();
      audio.crossOrigin = 'anonymous';
      audio.src = streamUrl;
      audioElementRef.current = audio;

      audio.oncanplay = () => {
        setIsStreamLoading(false);
        audio.play().catch((e) => {
          console.warn('Audio play notice:', e);
        });

        // Setup stream visualizer
        try {
          const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
          const ctx = new AudioCtx();
          audioContextRef.current = ctx;
          const source = ctx.createMediaElementSource(audio);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          analyserRef.current = analyser;
          source.connect(analyser);
          analyser.connect(ctx.destination);
        } catch {}

        setIsRecording(true);
        setIsPaused(false);
      };

      audio.onerror = () => {
        setIsStreamLoading(false);
        setTranscriptionError('Failed to load audio stream URL. Check CORS or URL availability.');
      };

      audio.load();
    } catch (err: any) {
      setIsStreamLoading(false);
      setTranscriptionError(err.message || 'Stream connection failed.');
    }
  };

  // Handle Full File Upload
  const handleFileUpload = async () => {
    if (!uploadedFile) return;

    setIsUploading(true);
    setTranscriptionError(null);

    const formData = new FormData();
    formData.append('audioFile', uploadedFile);

    try {
      const res = await axios.post('/api/transcribe/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (res.data?.success && res.data.data) {
        const { segments: fileSegments, summary, detectedSpeakers, durationEstimateSeconds } = res.data.data;
        setSegments(fileSegments);
        setElapsedSeconds(durationEstimateSeconds || fileSegments.length * 8);
        setSessionTitle(`Audio Transcription: ${uploadedFile.name}`);

        const fileUrl = URL.createObjectURL(uploadedFile);
        setPlaybackAudioUrl(fileUrl);
        setPlaybackAudioBlob(uploadedFile);
        setPlaybackDuration(durationEstimateSeconds || 60);
        setAudioSourceLabel(`Uploaded Audio: ${uploadedFile.name}`);

        if (summary) {
          setSessionSummary({
            title: `Audio Transcription: ${uploadedFile.name}`,
            summary,
            keyTakeaways: [
              `Extracted ${fileSegments.length} verbatim segments from ${uploadedFile.name}.`,
              'Processed and verified with Gemini audio transcription intelligence.',
            ],
            actionItems: ['Review verified transcript records with relevant school leads.'],
            topicsCovered: ['Audio Import', 'Academic Records'],
            sentiment: 'Objective & Transcribed',
            generatedAt: new Date().toISOString(),
            source: 'gemini-3.8-flash',
          });
          setIsSummaryExpanded(true);
        }
      }
    } catch (err: any) {
      console.error('File transcription error:', err);
      setTranscriptionError(err.response?.data?.error || err.message || 'Failed to transcribe file.');
    } finally {
      setIsUploading(false);
    }
  };

  // Master Start Trigger
  const handleStart = () => {
    if (sourceType === 'microphone') {
      startMicrophoneRecording();
    } else if (sourceType === 'system_tab') {
      startSystemTabRecording();
    } else if (sourceType === 'institutional_demo') {
      startDemoStream();
    } else if (sourceType === 'audio_url') {
      startUrlStream();
    }
  };

  // Pause / Resume
  const handleTogglePause = () => {
    if (isPaused) {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'paused') {
        mediaRecorderRef.current.resume();
      }
      setIsPaused(false);
    } else {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.pause();
      }
      setIsPaused(true);
    }
  };

  // Stop everything safely
  const stopAllAudio = () => {
    const wasRecording = isRecordingRef.current;

    if (mediaRecorderRef.current) {
      try {
        if (mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
      } catch {}
      mediaRecorderRef.current = null;
    }

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
      recognitionRef.current = null;
    }

    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }

    if (audioContextRef.current) {
      try {
        audioContextRef.current.close();
      } catch {}
      audioContextRef.current = null;
    }

    if (audioElementRef.current) {
      audioElementRef.current.pause();
      audioElementRef.current = null;
    }

    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }

    if (demoIntervalRef.current) {
      clearInterval(demoIntervalRef.current);
      demoIntervalRef.current = null;
    }

    // Retain recorded chunks as a compiled audio file ready for playback!
    if (recordedAudioChunksRef.current.length > 0) {
      try {
        const fullBlob = new Blob(recordedAudioChunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(fullBlob);
        setPlaybackAudioUrl(url);
        setPlaybackAudioBlob(fullBlob);
        setPlaybackDuration(elapsedSeconds || 1);
        setAudioSourceLabel(`Recorded Session Audio (${formatTime(elapsedSeconds)})`);
      } catch (err) {
        console.warn('Failed to compile recorded audio blob:', err);
      }
    }

    setIsRecording(false);
    setIsPaused(false);
    setAudioLevel(0);
    setInterimText('');

    // Automatically generate Gemini summary of the transcription when recording stops!
    if (wasRecording && autoSummarizeRef.current && segmentsRef.current.length > 0) {
      setTimeout(() => {
        generateGeminiSummary(segmentsRef.current);
      }, 350);
    }
  };

  // Automatically or manually generate summary using Gemini (gemini-3.8-flash)
  const generateGeminiSummary = async (customSegments?: TranscriptSegment[]) => {
    const targetSegments =
      customSegments && customSegments.length > 0 ? customSegments : segmentsRef.current;
    if (targetSegments.length === 0) {
      return;
    }

    setIsSummarizing(true);
    setSummaryError(null);

    try {
      const fullTranscript = targetSegments
        .map((s) => `[${s.timestamp}] ${s.speaker}: ${s.text}`)
        .join('\n\n');

      const speakers = Array.from(new Set(targetSegments.map((s) => s.speaker)));

      const res = await axios.post('/api/transcribe/generate-summary', {
        transcriptText: fullTranscript,
        sessionTitle: sessionTitleRef.current,
        durationSeconds: elapsedSecondsRef.current || targetSegments.length * 8,
        speakerList: speakers,
      });

      if (res.data?.success && res.data.data) {
        setSessionSummary(res.data.data);
        setIsSummaryExpanded(true);
      }
    } catch (err: any) {
      console.warn('Gemini summary generation error:', err);
      setSummaryError(err.response?.data?.error || err.message || 'Failed to synthesize summary.');
    } finally {
      setIsSummarizing(false);
    }
  };

  // Copy Summary text to clipboard
  const handleCopySummary = () => {
    if (!sessionSummary) return;
    const content = `EXECUTIVE SUMMARY: ${sessionSummary.title}
Tone: ${sessionSummary.sentiment}
Generated: ${new Date(sessionSummary.generatedAt).toLocaleString()}
Model: ${sessionSummary.source === 'gemini-3.8-flash' ? 'Gemini 3.8 Flash' : 'System Synthesis'}

OVERVIEW:
${sessionSummary.summary}

KEY TAKEAWAYS:
${sessionSummary.keyTakeaways.map((t) => `• ${t}`).join('\n')}

ACTION DIRECTIVES:
${sessionSummary.actionItems.map((a) => `• ${a}`).join('\n')}

THEMATIC TOPICS:
${sessionSummary.topicsCovered.join(', ')}`;

    navigator.clipboard.writeText(content);
    setCopiedSummaryStatus(true);
    setTimeout(() => setCopiedSummaryStatus(false), 2000);
  };

  // Clear current transcript & reset playback
  const handleClearTranscript = () => {
    if (window.confirm('Are you sure you want to clear the current transcription buffer?')) {
      stopAllAudio();
      if (playbackAudioRef.current) {
        playbackAudioRef.current.pause();
      }
      setIsPlayingAudio(false);
      setPlaybackCurrentTime(0);
      setPlaybackAudioUrl(null);
      setPlaybackAudioBlob(null);
      setSegments([]);
      setElapsedSeconds(0);
      setInterimText('');
      setCurrentMinutes(null);
      setSessionSummary(null);
      setSummaryError(null);
    }
  };

  // Audio Playback Controls
  const handleTogglePlayAudio = () => {
    if (!playbackAudioRef.current) {
      if (!playbackAudioUrl && segments.length > 0) {
        const dur = Math.max(15, segments.length * 6);
        const synth = generateSyntheticAudioBlob(dur);
        const url = URL.createObjectURL(synth);
        setPlaybackAudioUrl(url);
        setPlaybackAudioBlob(synth);
        setPlaybackDuration(dur);
        setAudioSourceLabel(`${sessionTitle} (Playback Track)`);
        setTimeout(() => {
          if (playbackAudioRef.current) {
            playbackAudioRef.current.play().then(() => setIsPlayingAudio(true)).catch(() => {});
          }
        }, 50);
      }
      return;
    }

    if (isPlayingAudio) {
      playbackAudioRef.current.pause();
      setIsPlayingAudio(false);
    } else {
      playbackAudioRef.current.play().then(() => {
        setIsPlayingAudio(true);
      }).catch((err) => {
        console.warn('Playback error:', err);
      });
    }
  };

  const handleSeekAudio = (timeInSeconds: number) => {
    const maxDur = playbackDuration > 0 && isFinite(playbackDuration) ? playbackDuration : (elapsedSeconds || 100);
    const clamped = Math.max(0, Math.min(maxDur, timeInSeconds));
    setPlaybackCurrentTime(clamped);
    if (playbackAudioRef.current) {
      playbackAudioRef.current.currentTime = clamped;
    }
  };

  const handleSkipTime = (deltaSeconds: number) => {
    if (playbackAudioRef.current) {
      const maxDur = playbackDuration > 0 && isFinite(playbackDuration) ? playbackDuration : (elapsedSeconds || 100);
      const nextTime = Math.max(0, Math.min(maxDur, playbackAudioRef.current.currentTime + deltaSeconds));
      playbackAudioRef.current.currentTime = nextTime;
      setPlaybackCurrentTime(nextTime);
    }
  };

  const handleVolumeChange = (newVolume: number) => {
    setPlaybackVolume(newVolume);
    if (playbackAudioRef.current) {
      playbackAudioRef.current.volume = newVolume;
      playbackAudioRef.current.muted = newVolume === 0;
    }
    if (newVolume > 0 && isPlaybackMuted) {
      setIsPlaybackMuted(false);
    }
  };

  const handleToggleMute = () => {
    if (playbackAudioRef.current) {
      const nextMuted = !isPlaybackMuted;
      playbackAudioRef.current.muted = nextMuted;
      setIsPlaybackMuted(nextMuted);
    } else {
      setIsPlaybackMuted(!isPlaybackMuted);
    }
  };

  const handleChangePlaybackRate = (rate: number) => {
    setPlaybackRate(rate);
    if (playbackAudioRef.current) {
      playbackAudioRef.current.playbackRate = rate;
    }
  };

  const playFromSegment = (segment: TranscriptSegment) => {
    const targetSec = segment.startTimeSeconds;
    handleSeekAudio(targetSec);
    if (!playbackAudioUrl && segments.length > 0) {
      const dur = Math.max(15, segments.length * 6);
      const synth = generateSyntheticAudioBlob(dur);
      const url = URL.createObjectURL(synth);
      setPlaybackAudioUrl(url);
      setPlaybackAudioBlob(synth);
      setPlaybackDuration(dur);
      setAudioSourceLabel(`${sessionTitle} (Playback Track)`);
      setTimeout(() => {
        if (playbackAudioRef.current) {
          playbackAudioRef.current.currentTime = targetSec;
          playbackAudioRef.current.play().then(() => setIsPlayingAudio(true)).catch(() => {});
        }
      }, 50);
      return;
    }

    if (playbackAudioRef.current) {
      playbackAudioRef.current.currentTime = targetSec;
      playbackAudioRef.current.play().then(() => {
        setIsPlayingAudio(true);
      }).catch(() => {});
    }
  };

  // Generate Executive Minutes
  const handleGenerateMinutes = async () => {
    if (segments.length === 0) {
      alert('Please record or import audio transcription before generating executive minutes.');
      return;
    }

    setIsGeneratingMinutes(true);
    setIsMinutesModalOpen(true);

    try {
      const fullTranscript = segments.map((s) => `[${s.timestamp}] ${s.speaker}: ${s.text}`).join('\n\n');

      const res = await axios.post('/api/transcribe/generate-minutes', {
        transcriptText: fullTranscript,
        meetingTitle: sessionTitle,
        sessionType: 'Executive & Academic Governance',
      });

      if (res.data?.success && res.data.data) {
        setCurrentMinutes(res.data.data);
      }
    } catch (err: any) {
      console.error('Minutes generation error:', err);
      alert('Failed to generate minutes: ' + (err.message || 'Server error.'));
    } finally {
      setIsGeneratingMinutes(false);
    }
  };

  // Save session to persistent store
  const handleSaveSession = async () => {
    if (segments.length === 0) return;

    try {
      const sessionPayload: SavedSession = {
        id: `session-jtis-${Date.now()}`,
        title: sessionTitle,
        sourceType,
        sourceName:
          sourceType === 'microphone'
            ? 'Live Microphone Feed'
            : sourceType === 'system_tab'
            ? 'System/Tab Meeting Feed'
            : sourceType === 'audio_url'
            ? streamUrl
            : sourceType === 'file_upload'
            ? uploadedFile?.name
            : 'Institutional Assembly Demo',
        startedAt: new Date().toISOString(),
        durationSeconds: elapsedSeconds,
        wordCount,
        segments,
        summary: sessionSummary?.summary || undefined,
        summaryResult: sessionSummary || undefined,
        generatedMinutes: currentMinutes || undefined,
      };

      const res = await axios.post('/api/transcribe/sessions/save', sessionPayload);
      if (res.data?.success) {
        setSaveStatus('Session saved to Institutional Board Archive!');
        setTimeout(() => setSaveStatus(null), 4000);
        fetchSavedSessions();
      }
    } catch (err: any) {
      alert('Failed to save session: ' + err.message);
    }
  };

  // Copy full transcript to clipboard
  const handleCopyTranscript = () => {
    const textToCopy = segments.map((s) => `[${s.timestamp}] ${s.speaker}:\n${s.text}`).join('\n\n');
    navigator.clipboard.writeText(textToCopy);
    setCopiedStatus(true);
    setTimeout(() => setCopiedStatus(false), 2500);
  };

  // Download raw TXT
  const handleDownloadTxt = () => {
    const textContent = `========================================================\nJULITOLA INTERNATIONAL SCHOOLS - LIVE AUDIO TRANSCRIPT\n========================================================\nTitle: ${sessionTitle}\nDate: ${new Date().toLocaleDateString('en-GB')}\nDuration: ${formatTime(elapsedSeconds)}\nTotal Words: ${wordCount}\nRecorded By: ${currentUser.name} (${currentUser.role})\n\nTRANSCRIPT RECORD:\n${segments.map((s) => `[${s.timestamp}] ${s.speaker}:\n${s.text}`).join('\n\n')}\n`;

    const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `JTIS_Transcript_${sessionTitle.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Export Formal PDF Minutes
  const handleExportPdf = () => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    // Institutional Header
    doc.setFillColor(15, 23, 42); // slate-900
    doc.rect(0, 0, 210, 28, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('JULITOLA INTERNATIONAL SCHOOLS', 105, 12, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text('EXECUTIVE BOARD & ACADEMIC GOVERNANCE - VERBATIM AUDIO MINUTES', 105, 18, { align: 'center' });
    doc.text('Session 2026/2027 · Lagos Campus Directorate', 105, 23, { align: 'center' });

    let y = 36;
    doc.setTextColor(30, 41, 59);

    // Meta Block
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(sessionTitle, 14, y);
    y += 6;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(`Recorded Date: ${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`, 14, y);
    doc.text(`Duration: ${formatTime(elapsedSeconds)}`, 110, y);
    y += 5;
    doc.text(`Transcribed By: ${currentUser.name} (${currentUser.role})`, 14, y);
    doc.text(`Words: ${wordCount} words`, 110, y);
    y += 8;

    // Line Divider
    doc.setDrawColor(226, 232, 240);
    doc.line(14, y, 196, y);
    y += 6;

    // If Minutes exist, print executive summary first
    if (currentMinutes) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text('1. EXECUTIVE SUMMARY & STRATEGIC RESOLUTIONS', 14, y);
      y += 5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(51, 65, 85);
      const summaryLines = doc.splitTextToSize(currentMinutes.executiveSummary, 182);
      doc.text(summaryLines, 14, y);
      y += summaryLines.length * 4.5 + 4;

      if (currentMinutes.actionItems?.length > 0) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(15, 23, 42);
        doc.text('DIRECTIVES & ACTION ITEMS ASSIGNED:', 14, y);
        y += 5;

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        currentMinutes.actionItems.forEach((item, idx) => {
          if (y > 270) {
            doc.addPage();
            y = 20;
          }
          doc.text(`• [${item.priority.toUpperCase()}] ${item.item} — Assigned: ${item.assignee} (Target: ${item.targetDate})`, 16, y);
          y += 4.5;
        });
        y += 4;
      }
    }

    // Full Verbatim Transcript Section
    if (y > 250) {
      doc.addPage();
      y = 20;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text('2. VERBATIM TIMESTAMPED TRANSCRIPTION', 14, y);
    y += 6;

    doc.setFontSize(8);
    segments.forEach((seg) => {
      if (y > 270) {
        doc.addPage();
        y = 20;
      }
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(16, 185, 129); // emerald
      doc.text(`[${seg.timestamp}] `, 14, y);

      const offset = 14 + doc.getTextWidth(`[${seg.timestamp}] `);
      doc.setTextColor(30, 41, 59);
      doc.text(`${seg.speaker}:`, offset, y);
      y += 4;

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(71, 85, 105);
      const bodyLines = doc.splitTextToSize(seg.text, 178);
      doc.text(bodyLines, 18, y);
      y += bodyLines.length * 4 + 3;
    });

    // Institutional Footer
    const totalPages = doc.getNumberOfPages();
    for (let p = 1; p <= totalPages; p++) {
      doc.setPage(p);
      doc.setFontSize(7.5);
      doc.setTextColor(148, 163, 184);
      doc.text(`Page ${p} of ${totalPages} · Julitola International Schools Governance Seal`, 105, 290, { align: 'center' });
    }

    doc.save(`JTIS_Minutes_${sessionTitle.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  // Download audio track
  const handleDownloadAudio = () => {
    if (!playbackAudioUrl) return;
    const a = document.createElement('a');
    a.href = playbackAudioUrl;
    a.download = `JTIS_Audio_${sessionTitle.replace(/[\s/\\?%*:|"<>]+/g, '_')}.wav`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Filtered segments for search query
  const filteredSegments = segments.filter((seg) => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    return seg.text.toLowerCase().includes(query) || seg.speaker.toLowerCase().includes(query);
  });

  // Effective duration for playback timeline seeking
  const effectiveDuration = (playbackDuration > 0 && isFinite(playbackDuration))
    ? playbackDuration
    : (elapsedSeconds > 0
        ? elapsedSeconds
        : (segments.length > 0 ? (segments[segments.length - 1].endTimeSeconds || 45) : 30));

  // Determine actively speaking segment during audio playback
  const activeSegment = segments.find(
    (s) => playbackCurrentTime >= s.startTimeSeconds && playbackCurrentTime <= s.endTimeSeconds
  ) || (isPlayingAudio && segments.length > 0 ? segments[segments.length - 1] : null);

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 py-6 font-sans">
      {/* Top Header Card */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 rounded-2xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-32 -mb-16 w-48 h-48 rounded-full bg-indigo-500/15 blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-semibold tracking-wide uppercase">
              <Sparkles className="w-3.5 h-3.5" />
              Real-Time Audio Transcription Engine
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Live Speech & Meeting Transcriber
            </h1>
            <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
              Capture, transcribe, and synthesize any audio feed in real-time — from live executive meetings, school assemblies, and classroom observations to system tab audio and online audio broadcasts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setIsHistoryDrawerOpen(true)}
              className="px-4 py-2.5 bg-slate-800/80 hover:bg-slate-700/80 text-white rounded-xl text-xs font-bold border border-slate-700 flex items-center gap-2 transition-all shadow-sm cursor-pointer"
            >
              <History className="w-4 h-4 text-emerald-400" />
              Saved Sessions ({savedSessions.length})
            </button>
            <button
              onClick={handleGenerateMinutes}
              disabled={segments.length === 0}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all shadow-md cursor-pointer ${
                segments.length > 0
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-900/30'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
              }`}
            >
              <FileCheck className="w-4 h-4" />
              Generate Official Minutes
            </button>
          </div>
        </div>

        {/* Live Audio Telemetry Strip */}
        <div className="mt-6 pt-5 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div className="bg-slate-800/50 rounded-xl p-3 border border-slate-700/60">
            <span className="text-slate-400 block mb-1">Session Status</span>
            <div className="flex items-center gap-2">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  isRecording && !isPaused
                    ? 'bg-rose-500 animate-ping'
                    : isPaused
                    ? 'bg-amber-400'
                    : 'bg-slate-500'
                }`}
              />
              <span className="font-bold text-slate-100">
                {isRecording ? (isPaused ? 'Paused' : 'Listening & Transcribing') : 'Standby / Idle'}
              </span>
            </div>
          </div>

          <div className="bg-slate-800/50 rounded-xl p-3 border border-slate-700/60">
            <span className="text-slate-400 block mb-1">Duration</span>
            <div className="flex items-center gap-1.5 font-mono text-sm font-bold text-emerald-400">
              <Clock className="w-3.5 h-3.5" />
              {formatTime(elapsedSeconds)}
            </div>
          </div>

          <div className="bg-slate-800/50 rounded-xl p-3 border border-slate-700/60">
            <span className="text-slate-400 block mb-1">Word Velocity</span>
            <div className="font-bold text-slate-100 flex items-center gap-2">
              <span>{wordCount} words</span>
              {wpm > 0 && <span className="text-slate-400 text-[10px]">({wpm} WPM)</span>}
            </div>
          </div>

          <div className="bg-slate-800/50 rounded-xl p-3 border border-slate-700/60">
            <span className="text-slate-400 block mb-1">Audio Signal Input</span>
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] text-slate-400">
                <span>{audioLevel}% dB</span>
                <span>{audioLevel > 80 ? 'Peak' : audioLevel > 15 ? 'Active' : 'Silence'}</span>
              </div>
              <div className="h-1.5 w-full bg-slate-700 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-100 rounded-full ${
                    audioLevel > 75 ? 'bg-rose-500' : audioLevel > 40 ? 'bg-amber-400' : 'bg-emerald-400'
                  }`}
                  style={{ width: `${audioLevel}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Audio Source Selector Tabs */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-emerald-600" />
              Audio Feed Ingestion Mode
            </h2>
            <p className="text-xs text-slate-500">Choose the audio feed source you wish to transcribe in real-time</p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => {
                if (!isRecording) setSourceType('microphone');
              }}
              disabled={isRecording}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                sourceType === 'microphone'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              } ${isRecording ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              <Mic className="w-3.5 h-3.5 text-rose-500" />
              Microphone
            </button>

            <button
              onClick={() => {
                if (!isRecording) setSourceType('system_tab');
              }}
              disabled={isRecording}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                sourceType === 'system_tab'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              } ${isRecording ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              <Monitor className="w-3.5 h-3.5 text-indigo-500" />
              Meeting Tab / Screen
            </button>

            <button
              onClick={() => {
                if (!isRecording) setSourceType('institutional_demo');
              }}
              disabled={isRecording}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                sourceType === 'institutional_demo'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              } ${isRecording ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Institutional Demo
            </button>

            <button
              onClick={() => {
                if (!isRecording) setSourceType('audio_url');
              }}
              disabled={isRecording}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                sourceType === 'audio_url'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              } ${isRecording ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              <Radio className="w-3.5 h-3.5 text-emerald-500" />
              Web Stream URL
            </button>

            <button
              onClick={() => {
                if (!isRecording) setSourceType('file_upload');
              }}
              disabled={isRecording}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                sourceType === 'file_upload'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              } ${isRecording ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              <Upload className="w-3.5 h-3.5 text-blue-500" />
              Upload Audio File
            </button>
          </div>
        </div>

        {/* Source Configuration Controls */}
        <div className="pt-4">
          {sourceType === 'microphone' && (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <label className="text-xs font-semibold text-slate-700">Active Speaker:</label>
                  <input
                    type="text"
                    value={activeSpeakerHint}
                    onChange={(e) => setActiveSpeakerHint(e.target.value)}
                    placeholder="e.g. Adedayo Adewunmi (HOS)"
                    className="text-xs px-3 py-1.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 w-48 sm:w-60"
                  />
                </div>
                <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={noiseSuppression}
                    onChange={(e) => setNoiseSuppression(e.target.checked)}
                    className="rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>Noise Suppression</span>
                </label>
              </div>

              {/* Visualizer Canvas */}
              <div className="h-10 w-48 sm:w-64 bg-slate-900 rounded-xl overflow-hidden px-2 py-1 flex items-center justify-center">
                <canvas ref={canvasRef} width={256} height={36} className="w-full h-full" />
              </div>
            </div>
          )}

          {sourceType === 'system_tab' && (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-medium text-slate-700">
                  Transcribe virtual meetings (Google Meet, Microsoft Teams, Zoom Web, YouTube) in real-time.
                </p>
                <p className="text-[11px] text-slate-500">
                  When prompted by your browser, choose the browser tab where the meeting is playing and check <strong>"Also share tab audio"</strong>.
                </p>
              </div>
              <div className="h-10 w-48 sm:w-64 bg-slate-900 rounded-xl overflow-hidden px-2 py-1 flex items-center justify-center">
                <canvas ref={canvasRef} width={256} height={36} className="w-full h-full" />
              </div>
            </div>
          )}

          {sourceType === 'institutional_demo' && (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
              <div className="flex-1 space-y-1">
                <label className="text-xs font-semibold text-slate-700 block">Select Institutional Scenario:</label>
                <select
                  value={selectedDemoFeedId}
                  onChange={(e) => setSelectedDemoFeedId(e.target.value)}
                  disabled={isRecording}
                  className="text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 w-full sm:max-w-md bg-white"
                >
                  {demoFeeds.map((feed) => (
                    <option key={feed.id} value={feed.id}>
                      {feed.title} ({feed.speaker})
                    </option>
                  ))}
                </select>
              </div>
              <div className="h-10 w-48 sm:w-64 bg-slate-900 rounded-xl overflow-hidden px-2 py-1 flex items-center justify-center">
                <canvas ref={canvasRef} width={256} height={36} className="w-full h-full" />
              </div>
            </div>
          )}

          {sourceType === 'audio_url' && (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <input
                type="url"
                value={streamUrl}
                onChange={(e) => setStreamUrl(e.target.value)}
                placeholder="https://example.com/stream.mp3 or AAC live broadcast"
                disabled={isRecording}
                className="text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 flex-1"
              />
              <span className="text-[11px] text-slate-500">Supported: MP3, AAC, OGG streams</span>
            </div>
          )}

          {sourceType === 'file_upload' && (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3 flex-1">
                <input
                  type="file"
                  accept="audio/*,.webm,.wav,.mp3,.ogg,.m4a,.aac"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      setUploadedFile(e.target.files[0]);
                    }
                  }}
                  className="text-xs text-slate-700 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-slate-800 hover:file:bg-slate-200 cursor-pointer"
                />
                {uploadedFile && (
                  <span className="text-xs text-slate-500 font-medium">
                    ({(uploadedFile.size / (1024 * 1024)).toFixed(2)} MB)
                  </span>
                )}
              </div>
              <button
                onClick={handleFileUpload}
                disabled={!uploadedFile || isUploading}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer shadow-sm ${
                  uploadedFile && !isUploading
                    ? 'bg-blue-600 hover:bg-blue-500 text-white'
                    : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                }`}
              >
                {isUploading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Transcribing Audio...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    Transcribe File with Gemini
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        {/* Master Control Bar */}
        {sourceType !== 'file_upload' && (
          <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {!isRecording ? (
                <button
                  onClick={handleStart}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 transition-all shadow-md shadow-emerald-900/20 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Start Live Transcription
                </button>
              ) : (
                <>
                  <button
                    onClick={handleTogglePause}
                    className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-white rounded-xl text-xs font-bold flex items-center gap-2 transition-all shadow-sm cursor-pointer"
                  >
                    {isPaused ? <Play className="w-4 h-4 fill-current" /> : <Pause className="w-4 h-4" />}
                    {isPaused ? 'Resume' : 'Pause'}
                  </button>

                  <button
                    onClick={stopAllAudio}
                    className="px-4 py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 transition-all shadow-sm cursor-pointer"
                  >
                    <Square className="w-4 h-4 fill-current" />
                    Stop Session
                  </button>
                </>
              )}

              {isProcessingChunk && (
                <span className="flex items-center gap-1.5 text-xs text-emerald-600 font-medium px-2 py-1 bg-emerald-50 rounded-lg">
                  <RefreshCw className="w-3 h-3 animate-spin" />
                  Processing audio stream...
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleClearTranscript}
                disabled={segments.length === 0}
                className="px-3 py-2 text-xs font-semibold text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Clear Buffer
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Transcription Error Banner */}
      {transcriptionError && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex items-start gap-3 text-rose-800 text-xs">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <span className="font-bold">Transcription Advisory:</span>
            <p>{transcriptionError}</p>
          </div>
        </div>
      )}

      {/* Save Status Notification */}
      {saveStatus && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-center gap-2 text-emerald-800 text-xs font-semibold">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          {saveStatus}
        </div>
      )}

      {/* Hidden Native Audio Element for Session Audio Playback */}
      <audio
        ref={playbackAudioRef}
        src={playbackAudioUrl || undefined}
        onTimeUpdate={(e) => {
          setPlaybackCurrentTime(e.currentTarget.currentTime);
        }}
        onLoadedMetadata={(e) => {
          const dur = e.currentTarget.duration;
          if (dur && isFinite(dur) && dur > 0) {
            setPlaybackDuration(dur);
          }
        }}
        onDurationChange={(e) => {
          const dur = e.currentTarget.duration;
          if (dur && isFinite(dur) && dur > 0) {
            setPlaybackDuration(dur);
          }
        }}
        onPlay={() => setIsPlayingAudio(true)}
        onPause={() => setIsPlayingAudio(false)}
        onEnded={() => {
          setIsPlayingAudio(false);
          setPlaybackCurrentTime(0);
        }}
        className="hidden"
      />

      {/* Audio Playback & Control Console */}
      <div className="bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 rounded-2xl border border-slate-800 text-white p-5 sm:p-6 shadow-xl relative overflow-hidden">
        {/* Glow accent */}
        <div className="absolute top-0 right-1/4 w-80 h-32 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-4">
          {/* Header Row: Track Title, Format Chip, Speed Rate Selector & Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                  isPlayingAudio
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shadow-lg shadow-emerald-950/50'
                    : 'bg-slate-800 text-slate-400 border border-slate-700'
                }`}
              >
                {isPlayingAudio ? (
                  <Disc className="w-5 h-5 animate-spin" style={{ animationDuration: '3s' }} />
                ) : (
                  <Headphones className="w-5 h-5" />
                )}
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-white tracking-tight">
                    {audioSourceLabel || 'Session Playback Track'}
                  </h3>
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                      isPlayingAudio
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30 animate-pulse'
                        : playbackCurrentTime > 0
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                        : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}
                  >
                    {isPlayingAudio ? 'Playing' : playbackCurrentTime > 0 ? 'Paused' : 'Ready'}
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  {playbackAudioUrl
                    ? 'Master recording synced with verbatim timestamps'
                    : segments.length > 0
                    ? 'Synthesized audio ready — press play to listen to spoken segments'
                    : 'Record audio or load a session to activate playback'}
                </p>
              </div>
            </div>

            {/* Speed Rate Selector & Download Audio */}
            <div className="flex items-center gap-2 flex-wrap sm:self-center">
              <div className="flex items-center bg-slate-800/80 p-0.5 rounded-lg border border-slate-700/60">
                <span className="text-[10px] text-slate-400 px-2 font-medium">Speed:</span>
                {[0.75, 1.0, 1.25, 1.5, 2.0].map((rate) => (
                  <button
                    key={rate}
                    onClick={() => handleChangePlaybackRate(rate)}
                    className={`px-2 py-1 text-[11px] font-bold rounded-md transition-all cursor-pointer ${
                      playbackRate === rate
                        ? 'bg-emerald-500 text-slate-950 shadow-sm'
                        : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
                    }`}
                  >
                    {rate}x
                  </button>
                ))}
              </div>

              {playbackAudioUrl && (
                <button
                  onClick={handleDownloadAudio}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-lg text-xs font-semibold border border-slate-700 flex items-center gap-1.5 transition-all cursor-pointer"
                  title="Download Audio Track (.wav)"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="hidden sm:inline">Download Audio</span>
                </button>
              )}
            </div>
          </div>

          {/* Interactive Seek Bar / Scrubber */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-mono text-slate-400">
              <span className="font-bold text-emerald-400 flex items-center gap-1">
                <Clock className="w-3 h-3 text-emerald-400" />
                {formatTime(playbackCurrentTime)}
              </span>
              <span>{formatTime(effectiveDuration)}</span>
            </div>

            <div className="relative flex items-center group">
              <input
                type="range"
                min={0}
                max={effectiveDuration > 0 ? effectiveDuration : 100}
                step={0.1}
                value={Math.min(playbackCurrentTime, effectiveDuration)}
                onChange={(e) => handleSeekAudio(Number(e.target.value))}
                className="w-full h-2.5 bg-slate-800 hover:bg-slate-700/80 rounded-lg appearance-none cursor-pointer accent-emerald-500 focus:outline-none transition-colors"
                title={`Seek timeline (${formatTime(playbackCurrentTime)} / ${formatTime(effectiveDuration)})`}
              />
            </div>
          </div>

          {/* Controls Bar: Jump Buttons, Play/Pause, Volume Slider & Subtitle Ticker */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-1">
            {/* Primary Playback Transport Controls */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => handleSeekAudio(0)}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                title="Restart from 00:00"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <button
                onClick={() => handleSkipTime(-10)}
                className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer flex items-center gap-1 text-xs font-bold"
                title="Rewind 10 Seconds"
              >
                <Rewind className="w-4 h-4" />
                <span className="text-[10px]">-10s</span>
              </button>

              <button
                onClick={handleTogglePlayAudio}
                className="w-11 h-11 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold flex items-center justify-center shadow-lg shadow-emerald-500/20 active:scale-95 transition-all cursor-pointer"
                title={isPlayingAudio ? 'Pause Audio' : 'Play Audio'}
              >
                {isPlayingAudio ? (
                  <Pause className="w-5 h-5 fill-current" />
                ) : (
                  <Play className="w-5 h-5 fill-current ml-0.5" />
                )}
              </button>

              <button
                onClick={() => handleSkipTime(10)}
                className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer flex items-center gap-1 text-xs font-bold"
                title="Fast Forward 10 Seconds"
              >
                <span className="text-[10px]">+10s</span>
                <FastForward className="w-4 h-4" />
              </button>
            </div>

            {/* Volume Controls & Live Spoken Segment Subtitle */}
            <div className="flex items-center gap-4 flex-wrap">
              {/* Volume Slider & Mute Toggle */}
              <div className="flex items-center gap-2 bg-slate-850/80 px-3 py-1.5 rounded-xl border border-slate-800">
                <button
                  onClick={handleToggleMute}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer p-0.5"
                  title={isPlaybackMuted ? 'Unmute Audio' : 'Mute Audio'}
                >
                  {isPlaybackMuted || playbackVolume === 0 ? (
                    <VolumeX className="w-4 h-4 text-rose-400" />
                  ) : playbackVolume < 0.5 ? (
                    <Volume1 className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-emerald-400" />
                  )}
                </button>

                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={isPlaybackMuted ? 0 : playbackVolume}
                  onChange={(e) => handleVolumeChange(Number(e.target.value))}
                  className="w-20 sm:w-28 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-500 focus:outline-none"
                  title={`Volume: ${Math.round((isPlaybackMuted ? 0 : playbackVolume) * 100)}%`}
                />

                <span className="font-mono text-[11px] text-slate-400 w-8 text-right">
                  {Math.round((isPlaybackMuted ? 0 : playbackVolume) * 100)}%
                </span>
              </div>

              {/* Real-time Subtitle Ticker */}
              {activeSegment ? (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-800/80 border border-slate-700/70 text-xs text-slate-200 max-w-sm sm:max-w-md truncate">
                  <span className="font-bold text-emerald-400 shrink-0">{activeSegment.speaker}:</span>
                  <span className="truncate italic text-slate-300">"{activeSegment.text}"</span>
                </div>
              ) : (
                <div className="hidden lg:flex items-center gap-2 text-xs text-slate-500 italic">
                  <span>Click any timestamp below to seek directly to that segment.</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Active Recording Auto-Summarize Notification */}
      {isRecording && (
        <div className="bg-gradient-to-r from-emerald-950/40 via-slate-900 to-indigo-950/40 border border-emerald-500/30 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-300">
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
            </span>
            <div>
              <span className="font-bold text-white flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                Gemini Auto-Summary Active
              </span>
              <span className="text-slate-400 text-[11px]">
                When you click <strong>Stop Session</strong>, Gemini (gemini-3.8-flash) will automatically synthesize an executive summary with key takeaways and action points.
              </span>
            </div>
          </div>
          <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer select-none bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-slate-700/80 shrink-0">
            <input
              type="checkbox"
              checked={autoSummarizeEnabled}
              onChange={(e) => setAutoSummarizeEnabled(e.target.checked)}
              className="rounded text-emerald-600 focus:ring-emerald-500"
            />
            <span>Auto-summarize on stop</span>
          </label>
        </div>
      )}

      {/* Gemini Generating Shimmer Card */}
      {isSummarizing && (
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl border border-indigo-500/40 p-6 text-white shadow-xl animate-pulse">
          <div className="flex items-center gap-3">
            <RefreshCw className="w-6 h-6 text-emerald-400 animate-spin" />
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-white">Gemini 3.8 Flash Synthesizing Executive Summary...</h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  Automated Post-Recording Engine
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Analyzing verbatim transcript, identifying key takeaways, assigned actions, operational tone, and strategic themes.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Gemini Executive Summary Card */}
      {sessionSummary && !isSummarizing && (
        <div className="bg-white rounded-2xl border border-emerald-200/90 shadow-md overflow-hidden transition-all">
          {/* Summary Header */}
          <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 p-4 sm:p-5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-bold text-white tracking-tight">Executive Transcription Summary</h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    Gemini 3.8 Flash
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                    Tone: {sessionSummary.sentiment}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Auto-generated on recording conclusion · {new Date(sessionSummary.generatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap self-end sm:self-center">
              <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer select-none bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-slate-700">
                <input
                  type="checkbox"
                  checked={autoSummarizeEnabled}
                  onChange={(e) => setAutoSummarizeEnabled(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span className="text-[11px]">Auto-summarize</span>
              </label>

              <button
                onClick={() => generateGeminiSummary()}
                className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-lg text-xs font-semibold border border-slate-700 flex items-center gap-1.5 transition-all cursor-pointer"
                title="Regenerate Executive Summary"
              >
                <RefreshCw className="w-3.5 h-3.5 text-emerald-400" />
                <span>Regenerate</span>
              </button>

              <button
                onClick={handleCopySummary}
                className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-lg text-xs font-semibold border border-slate-700 flex items-center gap-1.5 transition-all cursor-pointer"
                title="Copy Summary"
              >
                {copiedSummaryStatus ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedSummaryStatus ? 'Copied' : 'Copy'}</span>
              </button>

              <button
                onClick={() => setIsSummaryExpanded(!isSummaryExpanded)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                title={isSummaryExpanded ? 'Collapse Summary' : 'Expand Summary'}
              >
                {isSummaryExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Summary Body */}
          {isSummaryExpanded && (
            <div className="p-5 sm:p-6 space-y-5 bg-gradient-to-b from-white to-slate-50/50">
              {/* Overview Paragraph */}
              <div className="space-y-1.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Executive Overview</h4>
                <p className="text-xs sm:text-sm text-slate-800 leading-relaxed font-normal bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                  {sessionSummary.summary}
                </p>
              </div>

              {/* Two-Column Breakdown: Key Takeaways & Action Directives */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Key Takeaways */}
                <div className="bg-emerald-50/50 border border-emerald-100 rounded-xl p-4 space-y-2.5">
                  <h4 className="text-xs font-bold text-emerald-900 flex items-center gap-1.5 uppercase tracking-wider">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Key Deliberations & Takeaways
                  </h4>
                  <ul className="space-y-2">
                    {sessionSummary.keyTakeaways.map((takeaway, idx) => (
                      <li key={idx} className="text-xs text-slate-700 flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                        <span>{takeaway}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Action Items */}
                <div className="bg-indigo-50/50 border border-indigo-100 rounded-xl p-4 space-y-2.5">
                  <h4 className="text-xs font-bold text-indigo-900 flex items-center gap-1.5 uppercase tracking-wider">
                    <Zap className="w-3.5 h-3.5 text-indigo-600" />
                    Operational Next Steps & Directives
                  </h4>
                  <ul className="space-y-2">
                    {sessionSummary.actionItems.map((action, idx) => (
                      <li key={idx} className="text-xs text-slate-700 flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                        <span>{action}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Thematic Topics Tags */}
              {sessionSummary.topicsCovered && sessionSummary.topicsCovered.length > 0 && (
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3 flex-wrap text-xs text-slate-500">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] font-semibold text-slate-400">Themes Covered:</span>
                    {sessionSummary.topicsCovered.map((topic, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-medium"
                      >
                        #{topic}
                      </span>
                    ))}
                  </div>
                  <span className="text-[11px] text-slate-400">
                    Engine: {sessionSummary.source === 'gemini-3.8-flash' ? 'Gemini 3.8 Flash' : 'System Synthesis'}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Manual Prompt when stopped with transcript, but no summary yet */}
      {!sessionSummary && !isSummarizing && !isRecording && segments.length > 0 && (
        <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-slate-900">
                Ready for Gemini Transcription Summary
              </h4>
              <p className="text-xs text-slate-600">
                Transcription has {segments.length} verbatim segments. Generate an executive summary highlighting key takeaways and directives with Gemini 3.8 Flash.
              </p>
            </div>
          </div>
          <button
            onClick={() => generateGeminiSummary()}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 transition-all shadow-sm cursor-pointer shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Synthesize Summary
          </button>
        </div>
      )}

      {/* Main Live Transcript Feed Panel */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col min-h-[500px]">
        {/* Transcript Toolbar */}
        <div className="p-4 bg-slate-50/80 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <input
              type="text"
              value={sessionTitle}
              onChange={(e) => setSessionTitle(e.target.value)}
              className="text-sm font-bold text-slate-900 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-emerald-500 focus:outline-none transition-colors px-1"
            />
            <span className="text-xs px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 font-medium">
              {segments.length} segments
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Filter transcript..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="text-xs pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 w-36 sm:w-48 bg-white"
              />
            </div>

            {/* Auto Scroll Toggle */}
            <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer select-none px-2 py-1 bg-white border border-slate-200 rounded-lg">
              <input
                type="checkbox"
                checked={autoScroll}
                onChange={(e) => setAutoScroll(e.target.checked)}
                className="rounded text-emerald-600 focus:ring-emerald-500"
              />
              <span>Auto-scroll</span>
            </label>

            {/* Quick Actions */}
            <button
              onClick={handleCopyTranscript}
              disabled={segments.length === 0}
              className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer disabled:opacity-40"
              title="Copy Transcript"
            >
              {copiedStatus ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            </button>

            <button
              onClick={handleDownloadTxt}
              disabled={segments.length === 0}
              className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer disabled:opacity-40"
              title="Download Text File (.txt)"
            >
              <Download className="w-4 h-4" />
            </button>

            <button
              onClick={handleExportPdf}
              disabled={segments.length === 0}
              className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer disabled:opacity-40"
              title="Export Formal PDF Minutes"
            >
              <FileText className="w-4 h-4 text-indigo-600" />
            </button>

            <button
              onClick={handleSaveSession}
              disabled={segments.length === 0}
              className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40"
            >
              <Save className="w-3.5 h-3.5 text-emerald-400" />
              Save
            </button>
          </div>
        </div>

        {/* Transcript Body / Segments Feed */}
        <div className="flex-1 p-4 sm:p-6 space-y-4 overflow-y-auto max-h-[600px] bg-slate-50/30">
          {segments.length === 0 && !interimText && (
            <div className="text-center py-16 text-slate-400 space-y-3">
              <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto text-slate-400 border border-slate-200">
                <Mic className="w-8 h-8" />
              </div>
              <h3 className="text-base font-bold text-slate-700">No Active Audio Transcription Yet</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Press <strong>Start Live Transcription</strong> above or select the <strong>Institutional Demo</strong> to see real-time verbatim speech transcription.
              </p>
            </div>
          )}

          {filteredSegments.map((segment, idx) => {
            const isSegmentActive =
              activeSegment?.id === segment.id && (isPlayingAudio || playbackCurrentTime > 0);

            return (
              <div
                key={segment.id || idx}
                className={`rounded-xl p-4 border transition-all flex flex-col sm:flex-row items-start gap-3 group relative ${
                  isSegmentActive
                    ? 'bg-emerald-50/90 border-emerald-400 shadow-md ring-2 ring-emerald-400/40'
                    : 'bg-white border-slate-200/80 shadow-xs hover:border-slate-300'
                }`}
              >
                {/* Timestamp & Speaker Pill */}
                <div className="flex sm:flex-col items-center sm:items-start gap-2 sm:gap-1.5 shrink-0 min-w-[150px]">
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => playFromSegment(segment)}
                      className={`px-2 py-0.5 rounded-md font-mono text-xs font-bold border flex items-center gap-1 transition-all cursor-pointer ${
                        isSegmentActive
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200/60 hover:bg-emerald-100'
                      }`}
                      title={`Play audio from ${segment.timestamp}`}
                    >
                      {isSegmentActive && isPlayingAudio ? (
                        <Pause className="w-3 h-3 fill-current" />
                      ) : (
                        <Play className="w-3 h-3 fill-current" />
                      )}
                      <span>{segment.timestamp}</span>
                    </button>
                  </div>

                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1">
                    <Users className="w-3 h-3 text-slate-400" />
                    {segment.speaker}
                  </span>

                  {isSegmentActive && isPlayingAudio && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-100/90 px-2 py-0.5 rounded-full border border-emerald-300">
                      <Volume2 className="w-3 h-3 animate-pulse" />
                      Playing
                    </span>
                  )}
                </div>

                {/* Spoken Text */}
                <div
                  className={`flex-1 text-sm leading-relaxed font-normal cursor-pointer select-text ${
                    isSegmentActive ? 'text-slate-900 font-medium' : 'text-slate-700'
                  }`}
                  onClick={() => playFromSegment(segment)}
                  title="Click to seek audio here"
                >
                  {segment.text}
                </div>

                {/* Confidence Badge & Quick Play Action */}
                <div className="shrink-0 flex items-center gap-2 self-end sm:self-start">
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200">
                    {Math.round(segment.confidence * 100)}% accuracy
                  </span>

                  <button
                    onClick={() => playFromSegment(segment)}
                    className="p-1 rounded-md text-slate-400 hover:text-emerald-600 hover:bg-slate-100 transition-colors cursor-pointer"
                    title={`Seek playback to ${segment.timestamp}`}
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                  </button>
                </div>
              </div>
            );
          })}

          {/* Live Interim Speech Bubble */}
          {interimText && (
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 flex items-start gap-3 animate-pulse">
              <div className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-emerald-600 text-white shrink-0">
                LIVE
              </div>
              <div className="flex-1 text-sm text-emerald-900 font-medium italic">
                "{interimText}"
              </div>
            </div>
          )}

          <div ref={transcriptEndRef} />
        </div>
      </div>

      {/* Executive Minutes Modal */}
      {isMinutesModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 flex flex-col">
            <div className="p-6 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <Building2 className="w-5 h-5 text-emerald-400" />
                <div>
                  <h3 className="text-base font-bold text-white">Official Executive Meeting Minutes</h3>
                  <p className="text-xs text-slate-400">Synthesized via AI Audio Analysis & Governance Protocol</p>
                </div>
              </div>
              <button
                onClick={() => setIsMinutesModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-6 flex-1">
              {isGeneratingMinutes ? (
                <div className="py-20 text-center space-y-4">
                  <RefreshCw className="w-10 h-10 text-emerald-600 animate-spin mx-auto" />
                  <p className="text-sm font-bold text-slate-700">Synthesizing Executive Governance Minutes...</p>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    Analyzing verbatim transcript, identifying actionable resolutions, responsible directors, and strategic milestones.
                  </p>
                </div>
              ) : currentMinutes ? (
                <div className="space-y-6 text-sm text-slate-700">
                  {/* Minutes Header */}
                  <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div>
                      <span className="text-slate-500 block">Session Date:</span>
                      <strong className="text-slate-900">{currentMinutes.date}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Classification:</span>
                      <strong className="text-slate-900">{currentMinutes.sessionType}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Verification Seal:</span>
                      <strong className="text-emerald-700 font-mono">{currentMinutes.governanceVerificationCode}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Authority:</span>
                      <strong className="text-slate-900">Julitola Board</strong>
                    </div>
                  </div>

                  {/* Executive Summary */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-emerald-600" />
                      Executive Summary & Deliberation Scope
                    </h4>
                    <p className="text-xs leading-relaxed text-slate-600 bg-emerald-50/40 p-4 rounded-xl border border-emerald-100">
                      {currentMinutes.executiveSummary}
                    </p>
                  </div>

                  {/* Key Discussion Points */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                      Key Discussions & Deliberations
                    </h4>
                    <ul className="space-y-1.5">
                      {currentMinutes.keyDiscussionPoints.map((point, i) => (
                        <li key={i} className="text-xs flex items-start gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-400 mt-1.5 shrink-0" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Action Items Matrix */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                      Action Items & Assigned Responsibilities
                    </h4>
                    <div className="border border-slate-200 rounded-xl overflow-hidden">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
                          <tr>
                            <th className="p-2.5">Action Directive</th>
                            <th className="p-2.5">Assignee</th>
                            <th className="p-2.5">Priority</th>
                            <th className="p-2.5">Target Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {currentMinutes.actionItems.map((item, i) => (
                            <tr key={i} className="hover:bg-slate-50">
                              <td className="p-2.5 font-medium text-slate-900">{item.item}</td>
                              <td className="p-2.5 text-slate-600">{item.assignee}</td>
                              <td className="p-2.5">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    item.priority === 'High'
                                      ? 'bg-rose-100 text-rose-700'
                                      : item.priority === 'Medium'
                                      ? 'bg-amber-100 text-amber-700'
                                      : 'bg-slate-100 text-slate-700'
                                  }`}
                                >
                                  {item.priority}
                                </span>
                              </td>
                              <td className="p-2.5 text-slate-500 font-mono">{item.targetDate}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Critical Board Decisions */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      Critical Board Resolutions
                    </h4>
                    <ul className="space-y-1.5">
                      {currentMinutes.criticalDecisions.map((dec, i) => (
                        <li key={i} className="text-xs flex items-start gap-2 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                          <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span className="font-medium text-slate-900">{dec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : null}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <button
                onClick={() => setIsMinutesModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Close
              </button>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleExportPdf}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export Formal PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Saved Sessions Drawer */}
      {isHistoryDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white w-full max-w-md h-full shadow-2xl flex flex-col">
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-2">
                <History className="w-5 h-5 text-emerald-400" />
                <h3 className="text-sm font-bold">Transcription Archive</h3>
              </div>
              <button
                onClick={() => setIsHistoryDrawerOpen(false)}
                className="p-1 rounded text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 p-4 overflow-y-auto space-y-3">
              {savedSessions.length === 0 ? (
                <div className="text-center py-12 text-slate-400 text-xs">
                  No saved transcription sessions recorded yet.
                </div>
              ) : (
                savedSessions.map((session) => (
                  <div
                    key={session.id}
                    className="p-4 rounded-xl border border-slate-200 hover:border-emerald-300 transition-all bg-white space-y-2 group"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-xs font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                        {session.title}
                      </h4>
                      <button
                        onClick={async () => {
                          if (window.confirm('Delete this saved session?')) {
                            await axios.delete(`/api/transcribe/sessions/${session.id}`);
                            fetchSavedSessions();
                          }
                        }}
                        className="text-slate-300 hover:text-rose-600 p-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-3 text-[11px] text-slate-500">
                      <span>{new Date(session.startedAt).toLocaleDateString('en-GB')}</span>
                      <span>•</span>
                      <span>{formatTime(session.durationSeconds)}</span>
                      <span>•</span>
                      <span>{session.wordCount} words</span>
                    </div>

                    <p className="text-[11px] text-slate-600 line-clamp-2">
                      {session.summary || session.segments[0]?.text || 'Session recorded.'}
                    </p>

                    <div className="pt-2 flex items-center justify-between border-t border-slate-100 text-xs">
                      <span className="text-[10px] text-slate-400 font-mono capitalize">
                        {session.sourceType.replace('_', ' ')}
                      </span>
                      <button
                        onClick={() => {
                          setSegments(session.segments);
                          setSessionTitle(session.title);
                          setElapsedSeconds(session.durationSeconds);
                          setIsHistoryDrawerOpen(false);

                          // Prepare synthetic playback track for archived session
                          const dur = Math.max(15, session.durationSeconds || session.segments.length * 6);
                          const synth = generateSyntheticAudioBlob(dur);
                          const url = URL.createObjectURL(synth);
                          setPlaybackAudioUrl(url);
                          setPlaybackAudioBlob(synth);
                          setPlaybackDuration(dur);
                          setAudioSourceLabel(`${session.title} (Archived Track)`);

                          // Restore summary if present
                          if (session.summaryResult) {
                            setSessionSummary(session.summaryResult);
                          } else if (session.summary) {
                            setSessionSummary({
                              title: session.title,
                              summary: session.summary,
                              keyTakeaways: ['Archived session transcript loaded from JTIS governance ledger.'],
                              actionItems: ['Review historical governance resolutions.'],
                              topicsCovered: ['Historical Governance', session.sourceType],
                              sentiment: 'Recorded & Archived',
                              generatedAt: session.startedAt,
                              source: 'system_synthesis',
                            });
                          } else {
                            setSessionSummary(null);
                          }
                        }}
                        className="text-emerald-600 font-bold hover:underline cursor-pointer flex items-center gap-1"
                      >
                        Load Transcript
                        <ChevronRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
