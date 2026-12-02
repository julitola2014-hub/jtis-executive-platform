import { Router, Request, Response } from 'express';
import multer from 'multer';
import {
  transcribeAudioChunk,
  transcribeAudioFile,
  generateExecutiveMinutesFromTranscript,
  generateExecutiveSummaryFromTranscript,
  readTranscriptionSessions,
  saveTranscriptionSession,
  deleteTranscriptionSession,
  getInstitutionalDemoFeeds,
  TranscriptionSession,
} from '../services/audioTranscriptionService.js';

const router = Router();

// Configure multer for audio uploads (50MB memory buffer)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB
  },
  fileFilter: (_req, file, cb) => {
    const allowedMime = [
      'audio/webm',
      'audio/wav',
      'audio/wave',
      'audio/x-wav',
      'audio/mp3',
      'audio/mpeg',
      'audio/ogg',
      'audio/mp4',
      'audio/m4a',
      'audio/x-m4a',
      'audio/flac',
      'video/webm', // MediaRecorder sometimes tags as video/webm even for audio-only
    ];
    if (allowedMime.includes(file.mimetype.toLowerCase()) || file.originalname.match(/\.(webm|wav|mp3|ogg|m4a|aac|flac)$/i)) {
      cb(null, true);
    } else {
      cb(new Error(`Unsupported audio format: ${file.mimetype}. Please upload a WAV, MP3, WEBM, M4A, or OGG file.`));
    }
  },
});

/**
 * POST /api/transcribe/live-chunk
 * Ingests live continuous audio chunks (base64 data from browser mic or live stream)
 */
router.post('/live-chunk', async (req: Request, res: Response) => {
  try {
    const { audioBase64, mimeType, previousContext, speakerHint, elapsedSeconds } = req.body;

    if (!audioBase64) {
      return res.status(400).json({ error: 'Missing audioBase64 payload.' });
    }

    const result = await transcribeAudioChunk({
      audioBase64,
      mimeType: mimeType || 'audio/webm',
      previousContext: previousContext || '',
      speakerHint: speakerHint || 'Speaker',
      elapsedSeconds: typeof elapsedSeconds === 'number' ? elapsedSeconds : 0,
    });

    return res.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error('Transcription chunk error:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'Failed to transcribe audio chunk.',
    });
  }
});

/**
 * POST /api/transcribe/upload
 * Full audio file transcription (recorded meetings, memos, assemblies)
 */
router.post('/upload', upload.single('audioFile'), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No audio file provided.' });
    }

    const audioBase64 = req.file.buffer.toString('base64');
    const mimeType = req.file.mimetype || 'audio/webm';
    const fileName = req.file.originalname || `audio_${Date.now()}.webm`;

    const result = await transcribeAudioFile({
      audioBase64,
      mimeType,
      fileName,
      fileSizeBytes: req.file.size,
    });

    return res.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error('Transcription file upload error:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'Failed to process audio file transcription.',
    });
  }
});

/**
 * POST /api/transcribe/generate-minutes
 * AI-powered executive minutes generation from any transcript
 */
router.post('/generate-minutes', async (req: Request, res: Response) => {
  try {
    const { transcriptText, meetingTitle, sessionType } = req.body;

    if (!transcriptText || transcriptText.trim().length === 0) {
      return res.status(400).json({ error: 'Transcript text is required to generate minutes.' });
    }

    const minutes = await generateExecutiveMinutesFromTranscript({
      transcriptText,
      meetingTitle: meetingTitle || 'Executive Administrative & Academic Assembly',
      sessionType: sessionType || 'Executive Governance',
    });

    return res.json({
      success: true,
      data: minutes,
    });
  } catch (error: any) {
    console.error('Minutes generation error:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'Failed to generate meeting minutes.',
    });
  }
});

/**
 * POST /api/transcribe/generate-summary
 * Automatic Gemini-powered executive summary generated when recording stops
 */
router.post('/generate-summary', async (req: Request, res: Response) => {
  try {
    const { transcriptText, sessionTitle, durationSeconds, speakerList } = req.body;

    if (!transcriptText || String(transcriptText).trim().length === 0) {
      return res.status(400).json({ error: 'Transcript text is required to generate an executive summary.' });
    }

    const summaryData = await generateExecutiveSummaryFromTranscript({
      transcriptText: String(transcriptText),
      sessionTitle: sessionTitle || 'Executive Session Briefing',
      durationSeconds: Number(durationSeconds) || 0,
      speakerList: Array.isArray(speakerList) ? speakerList : [],
    });

    return res.json({
      success: true,
      data: summaryData,
    });
  } catch (error: any) {
    console.error('Transcription summary generation error:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'Failed to generate transcription summary.',
    });
  }
});

/**
 * GET /api/transcribe/sessions
 * List all saved transcription sessions
 */
router.get('/sessions', (_req: Request, res: Response) => {
  try {
    const sessions = readTranscriptionSessions();
    return res.json({
      success: true,
      data: sessions,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, error: 'Failed to retrieve sessions.' });
  }
});

/**
 * POST /api/transcribe/sessions/save
 * Persist or update an audio transcription session
 */
router.post('/sessions/save', (req: Request, res: Response) => {
  try {
    const sessionData: TranscriptionSession = req.body;
    if (!sessionData || !sessionData.id || !sessionData.title) {
      return res.status(400).json({ error: 'Invalid session structure.' });
    }

    saveTranscriptionSession(sessionData);

    return res.json({
      success: true,
      message: 'Transcription session saved to institutional ledger.',
      sessionId: sessionData.id,
    });
  } catch (error: any) {
    console.error('Failed to save transcription session:', error);
    return res.status(500).json({ success: false, error: 'Failed to save session.' });
  }
});

/**
 * DELETE /api/transcribe/sessions/:id
 */
router.delete('/sessions/:id', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const deleted = deleteTranscriptionSession(id);
    if (!deleted) {
      return res.status(404).json({ error: 'Session not found.' });
    }
    return res.json({
      success: true,
      message: `Session ${id} removed from ledger.`,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, error: 'Failed to delete session.' });
  }
});

/**
 * GET /api/transcribe/demo-feeds
 * Returns ready-to-test demonstration feeds
 */
router.get('/demo-feeds', (_req: Request, res: Response) => {
  try {
    const feeds = getInstitutionalDemoFeeds();
    return res.json({
      success: true,
      data: feeds,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, error: 'Failed to fetch demo feeds.' });
  }
});

export default router;
