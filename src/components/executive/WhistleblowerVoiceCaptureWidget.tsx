import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  Square,
  Upload,
  Radio,
  AlertTriangle,
  AlertOctagon,
  CheckCircle2,
  Clock,
  Send,
  Sparkles,
  RefreshCw,
  FileAudio,
  ShieldAlert,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { appFetch } from '../../utils/apiResolution';

interface IncidentRecord {
  id: string;
  source: string;
  recordedAt: string;
  incidentType: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  department: string;
  transcript: string;
  kpiParameters: {
    safetyBoundsBreached: boolean;
    emergencyResponseMinutes?: number;
    fleetSafetyCritical?: boolean;
    complianceVariance?: number;
    affectedEntities?: string[];
  };
  executiveSummary: string;
  immediateActionRequired: string;
  routedTo: string[];
  status: string;
  audioDurationSeconds?: number;
}

export const WhistleblowerVoiceCaptureWidget: React.FC<{
  currentLens?: 'director' | 'chairman' | 'proprietress';
  onIncidentLogged?: (incident: IncidentRecord) => void;
}> = ({ currentLens, onIncidentLogged }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [transcriptText, setTranscriptText] = useState('');
  const [department, setDepartment] = useState('Fleet & Transport');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [incidents, setIncidents] = useState<IncidentRecord[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<any>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // Load active incident feed
  const fetchIncidents = async () => {
    try {
      const res = await appFetch('/api/incident/feed');
      const data = await res.json();
      if (data.success && Array.isArray(data.incidents)) {
        setIncidents(data.incidents);
      }
    } catch (err) {
      console.warn('Failed to fetch incident feed:', err);
    }
  };

  useEffect(() => {
    fetchIncidents();
  }, []);

  // Cleanup timer
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const startRecording = async () => {
    try {
      setFeedback(null);
      audioChunksRef.current = [];
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setAudioBlob(blob);
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
        stream.getTracks().forEach((track) => track.stop());
      };

      recorder.start(200);
      setIsRecording(true);
      setRecordingSeconds(0);
      timerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err: any) {
      console.warn('Mic access unavailable, using field text input mode:', err?.message);
      setFeedback('Microphone unavailable in this environment. You can enter or paste transit voice notes below.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
    }
  };

  const resetCapture = () => {
    setAudioBlob(null);
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(null);
    setTranscriptText('');
    setRecordingSeconds(0);
    setFeedback(null);
  };

  const submitCapture = async () => {
    if (!audioBlob && !transcriptText.trim()) {
      setFeedback('Please record voice audio or input a field transit log note.');
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    try {
      const formData = new FormData();
      if (audioBlob) {
        formData.append('audio', audioBlob, 'field-voice-recording.webm');
      }
      if (transcriptText.trim()) {
        formData.append('transcript', transcriptText.trim());
      }
      formData.append('department', department);

      const res = await appFetch('/api/incident/voice-capture', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (data.success && data.incident) {
        setFeedback(`Incident #${data.incident.id} parsed and routed with ${data.incident.severity} priority.`);
        resetCapture();
        fetchIncidents();
        if (onIncidentLogged) onIncidentLogged(data.incident);
      } else {
        setFeedback(data.error || 'Failed to submit voice capture.');
      }
    } catch (err: any) {
      setFeedback(err.message || 'Network error submitting capture.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatSecs = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 sm:p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center shrink-0">
            <Radio className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-slate-900">
                Whistleblower & Field Capture Webhook
              </h3>
              <span className="px-2 py-0.5 text-[10px] font-black uppercase tracking-wider bg-rose-100 text-rose-700 rounded-full">
                Multimodal AI
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Live audio ingest & neural KPI parameter extractor for transit anomalies, clinic alerts, and whistleblower tips.
            </p>
          </div>
        </div>

        <button
          onClick={fetchIncidents}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Feed</span>
        </button>
      </div>

      {/* Recording & Input Console */}
      <div className="mt-5 p-4 rounded-xl bg-slate-50 border border-slate-200/80">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
          {/* Audio Recorder Controls */}
          <div className="flex flex-col items-center justify-center p-4 rounded-xl bg-white border border-slate-200 text-center">
            {isRecording ? (
              <div className="space-y-3 w-full">
                <div className="flex items-center justify-center gap-2 text-rose-600 font-bold text-sm animate-pulse">
                  <span className="w-3 h-3 rounded-full bg-rose-600"></span>
                  <span>RECORDING ACTIVE: {formatSecs(recordingSeconds)}</span>
                </div>
                <button
                  onClick={stopRecording}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-xs transition-colors cursor-pointer"
                >
                  <Square className="w-4 h-4 fill-white" />
                  <span>Stop & Process Audio</span>
                </button>
              </div>
            ) : audioUrl ? (
              <div className="space-y-3 w-full">
                <div className="flex items-center justify-center gap-2 text-emerald-700 font-bold text-xs">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Audio Recorded ({formatSecs(recordingSeconds)})</span>
                </div>
                <audio src={audioUrl} controls className="w-full h-8" />
                <button
                  onClick={resetCapture}
                  className="text-[11px] text-slate-500 hover:text-slate-800 underline cursor-pointer"
                >
                  Discard & Re-record
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <button
                  onClick={startRecording}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-xs transition-all active:scale-95 cursor-pointer"
                >
                  <Mic className="w-4 h-4" />
                  <span>Start Voice Capture</span>
                </button>
                <p className="text-[10px] text-slate-400">
                  Click to record supervisor transit notes or hotline memo
                </p>
              </div>
            )}
          </div>

          {/* Transcript / Field Notes Text */}
          <div className="md:col-span-2 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700">
                Transcript / Field Transit Notes (or paste memo)
              </label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="text-[11px] font-semibold text-slate-700 bg-white border border-slate-300 rounded-md px-2 py-1 focus:ring-1 focus:ring-indigo-500"
              >
                <option value="Fleet & Transport">Fleet & Transport</option>
                <option value="Clinic / Healing Bay">Clinic / Healing Bay</option>
                <option value="Finance & Accounts">Finance & Accounts</option>
                <option value="Head of School">Head of School</option>
                <option value="Operations & Welfare">Operations & Welfare</option>
              </select>
            </div>
            <textarea
              value={transcriptText}
              onChange={(e) => setTranscriptText(e.target.value)}
              placeholder="e.g. Bus 03 driver reports 12-minute delay on Lekki Corridor due to road closure. All pupils safe..."
              rows={3}
              className="w-full text-xs text-slate-800 p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500 bg-white resize-none"
            />
            <div className="flex items-center justify-between pt-1">
              <span className="text-[10px] text-slate-400">
                Neural extractor parses kpiSchema.ts bounds automatically.
              </span>
              <button
                onClick={submitCapture}
                disabled={isSubmitting || (!audioBlob && !transcriptText.trim())}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 rounded-lg shadow-xs transition-colors cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Analyzing with Gemini...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>Dispatch to Executive Pipeline</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {feedback && (
          <div className="mt-3 p-2.5 rounded-lg bg-indigo-50 text-indigo-900 border border-indigo-200 text-xs flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}
      </div>

      {/* Live Incident Pipeline Stream */}
      <div className="mt-5">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-600" />
            <span>Active Executive Field Incidents ({incidents.length})</span>
          </h4>
          <span className="text-[11px] text-slate-400">
            Auto-synchronized with ED, Chairman & Proprietress panels
          </span>
        </div>

        <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
          {incidents.length > 0 ? (
            incidents.map((inc) => {
              const isExpanded = expandedId === inc.id;
              const severityBadge =
                inc.severity === 'CRITICAL'
                  ? 'bg-red-100 text-red-800 border-red-300'
                  : inc.severity === 'HIGH'
                  ? 'bg-amber-100 text-amber-800 border-amber-300'
                  : 'bg-blue-100 text-blue-800 border-blue-200';

              return (
                <div
                  key={inc.id}
                  className="p-3.5 rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition-all"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <span
                        className={`px-2 py-0.5 text-[10px] font-black uppercase tracking-wider rounded-md border ${severityBadge}`}
                      >
                        {inc.severity}
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <h5 className="text-xs font-bold text-slate-900">
                            {inc.incidentType.replace(/_/g, ' ')}
                          </h5>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {inc.id}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1">
                          {inc.executiveSummary}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => setExpandedId(isExpanded ? null : inc.id)}
                      className="p-1 rounded text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                  </div>

                  {/* Expanded KPI parameters */}
                  {isExpanded && (
                    <div className="mt-3 pt-3 border-t border-slate-100 space-y-2 text-xs">
                      <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                        <span className="font-bold text-slate-700 block mb-1">
                          Raw Voice Transcript / Audio Packet:
                        </span>
                        <p className="text-slate-600 italic">"{inc.transcript}"</p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                        <div className="p-2 rounded bg-indigo-50/60 border border-indigo-100">
                          <strong className="text-indigo-900">Mandatory Action (24h SLA):</strong>
                          <p className="text-indigo-950 mt-0.5">{inc.immediateActionRequired}</p>
                        </div>
                        <div className="p-2 rounded bg-slate-100 border border-slate-200">
                          <strong className="text-slate-800">Executive Alert Routing:</strong>
                          <p className="text-slate-700 mt-0.5">
                            {inc.routedTo?.join(' · ') || 'Executive Director, Chairman, Proprietress'}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <div className="p-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
              No field incidents or whistleblower reports logged today. Operating corridor pristine.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
