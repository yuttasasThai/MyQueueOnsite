// File: /src/services/soundAlarm.ts | Revision: Rev 31 | Version: 1.6.2 | Modified: 2026-11-29
// Audio Alarm & Speech Synthesis Service for Appointment (Before/Overdue), >2-Day Pending, Daily Queue, Pending Queue Recap & Warranty Alerts
// Supports sequential Thai TTS segments without mid-sentence cutoff, repeat loop, Android Chrome user-gesture audio unlock, and auto timeout stop

import type { RepairJob } from '../types';

export interface SpokenQueueRecapItem {
  index: number;
  job: RepairJob;
  spokenLine: string;
}

export interface PendingQueueSpeechPlan {
  fullText: string;
  segments: string[];
  items: SpokenQueueRecapItem[];
}

function extractCompactLocation(address?: string): string {
  const raw = (address || '').trim();
  if (!raw || raw === '-') return '';
  // Remove phone numbers or zip codes and pick concise village/subdistrict/district hint
  const cleaned = raw
    .replace(/\b0\d{1,2}[-.\s]?\d{3}[-.\s]?\d{3,4}\b/g, '')
    .replace(/\b\d{5}\b/g, '')
    .replace(/^(บ้านเลขที่|เลขที่|หมู่บ้าน|ม\.?\d+|ซอย|ถ\.|ถนน)\s*/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return '';
  return cleaned.length > 36 ? cleaned.slice(0, 36).trim() : cleaned;
}

export function buildPendingQueueSpeech(
  pendingJobs: RepairJob[],
  headingPrefix?: string
): PendingQueueSpeechPlan {
  const count = pendingJobs.length;
  if (count === 0) {
    return { fullText: '', segments: [], items: [] };
  }

  const header =
    headingPrefix && headingPrefix.trim().length > 0
      ? headingPrefix.trim()
      : `แจ้งเตือนทวนรายการคิวงานค้าง มีทั้งหมด ${count} คิวงาน`;

  const items: SpokenQueueRecapItem[] = pendingJobs.map((job, idx) => {
    const orderNum = idx + 1;
    const product = (job.product || 'งานซ่อม').trim();
    const loc = extractCompactLocation(job.customer?.address);
    const customerName = (job.customer?.name || '').trim();

    // Build concise natural Thai phrasing: "คิวงานที่ 1 ซ่อมรถไฟฟ้า บ้านใส"
    const detailParts: string[] = [product];
    if (loc && !product.includes(loc)) {
      detailParts.push(loc);
    } else if (customerName && !product.includes(customerName)) {
      detailParts.push(customerName);
    }

    const spokenLine = `คิวงานที่ ${orderNum} ${detailParts.join(' ')}`;
    return { index: orderNum, job, spokenLine };
  });

  const segments = [header, ...items.map((i) => i.spokenLine)];
  const fullText = segments.join(' ... ');

  return { fullText, segments, items };
}

class WarrantyAlarmService {
  private audioCtx: AudioContext | null = null;
  private isAlarmPlaying = false;
  private isOneShotSpeaking = false;
  private speechTimeout: number | null = null;
  private speakDispatchTimeout: number | null = null;
  private loopNextTimeout: number | null = null;
  private autoStopTimeout: number | null = null;
  private currentSpeechText = '';
  private gestureUnlockBound = false;
  private cachedThaiVoice: SpeechSynthesisVoice | null = null;
  private activeSessionToken = 0;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.refreshThaiVoice();
      try {
        window.speechSynthesis.addEventListener('voiceschanged', () => {
          this.refreshThaiVoice();
        });
      } catch {}
    }
  }

  private refreshThaiVoice(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const voices = window.speechSynthesis.getVoices();
      const found = voices.find(
        (v) => v.lang === 'th-TH' || v.lang.startsWith('th') || v.name.includes('Thai')
      );
      if (found) {
        this.cachedThaiVoice = found;
      }
    } catch {}
  }

  private getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.audioCtx || this.audioCtx.state === 'closed') {
        this.audioCtx = new AudioCtx();
      }
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }
      return this.audioCtx;
    } catch {
      return null;
    }
  }

  public unlockAudio(): void {
    const ctx = this.getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    this.refreshThaiVoice();
  }

  private handleUserGestureUnlock = () => {
    this.unlockAudio();
    if (!this.isAlarmPlaying) return;
    this.playIteration(this.activeSessionToken);
    this.detachGestureUnlock();
  };

  private attachGestureUnlock(): void {
    if (typeof window === 'undefined' || this.gestureUnlockBound) return;
    this.gestureUnlockBound = true;
    window.addEventListener('pointerdown', this.handleUserGestureUnlock, { passive: true });
    window.addEventListener('touchstart', this.handleUserGestureUnlock, { passive: true });
    window.addEventListener('click', this.handleUserGestureUnlock, { passive: true });
    window.addEventListener('keydown', this.handleUserGestureUnlock, { passive: true });
  }

  private detachGestureUnlock(): void {
    if (typeof window === 'undefined' || !this.gestureUnlockBound) return;
    this.gestureUnlockBound = false;
    window.removeEventListener('pointerdown', this.handleUserGestureUnlock);
    window.removeEventListener('touchstart', this.handleUserGestureUnlock);
    window.removeEventListener('click', this.handleUserGestureUnlock);
    window.removeEventListener('keydown', this.handleUserGestureUnlock);
  }

  // Play a 3-tone alert chime
  private playAlertBeep(): void {
    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;

      const now = ctx.currentTime;

      // Tone 1: 880Hz (A5)
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(880, now);
      gain1.gain.setValueAtTime(0.25, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.2);

      // Tone 2: 1320Hz (E6)
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(1320, now + 0.12);
      gain2.gain.setValueAtTime(0.28, now + 0.12);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.12);
      osc2.stop(now + 0.38);

      // Tone 3: 1760Hz (A6) high warning chirp
      const osc3 = ctx.createOscillator();
      const gain3 = ctx.createGain();
      osc3.type = 'sine';
      osc3.frequency.setValueAtTime(1760, now + 0.25);
      gain3.gain.setValueAtTime(0.22, now + 0.25);
      gain3.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      osc3.connect(gain3);
      gain3.connect(ctx.destination);
      osc3.start(now + 0.25);
      osc3.stop(now + 0.52);
    } catch (e) {
      console.warn('Unable to play alarm beep:', e);
    }
  }

  private clearSpeechTimers(): void {
    if (this.speechTimeout) {
      window.clearTimeout(this.speechTimeout);
      this.speechTimeout = null;
    }
    if (this.speakDispatchTimeout) {
      window.clearTimeout(this.speakDispatchTimeout);
      this.speakDispatchTimeout = null;
    }
    if (this.loopNextTimeout) {
      window.clearTimeout(this.loopNextTimeout);
      this.loopNextTimeout = null;
    }
  }

  // Speak Thai announcement using Web Speech API (with safe cancel->speak gap and onFinished callback so long queue lists never clip)
  private speakAnnouncement(
    text: string,
    sessionToken: number,
    onFinished?: () => void
  ): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text) {
      if (onFinished) onFinished();
      return;
    }

    try {
      window.speechSynthesis.cancel();
      if (this.speakDispatchTimeout) {
        window.clearTimeout(this.speakDispatchTimeout);
      }

      this.speakDispatchTimeout = window.setTimeout(() => {
        if (sessionToken !== this.activeSessionToken) return;
        try {
          this.refreshThaiVoice();
          const utterance = new SpeechSynthesisUtterance(text);
          utterance.lang = 'th-TH';
          utterance.rate = 0.95;
          utterance.pitch = 1.05;
          utterance.volume = 1.0;

          if (this.cachedThaiVoice) {
            utterance.voice = this.cachedThaiVoice;
          }

          let completed = false;
          const finishOnce = () => {
            if (completed) return;
            completed = true;
            window.clearTimeout(fallbackTimer);
            if (sessionToken === this.activeSessionToken && onFinished) {
              onFinished();
            }
          };

          // Safety fallback in case browser TTS omits onend event
          const estimatedMs = Math.min(45000, Math.max(7000, text.length * 140 + 2500));
          const fallbackTimer = window.setTimeout(finishOnce, estimatedMs);

          utterance.onend = finishOnce;
          utterance.onerror = finishOnce;

          window.speechSynthesis.speak(utterance);
        } catch (err) {
          console.warn('Speech synthesis speak error:', err);
          if (onFinished) onFinished();
        }
      }, 70);
    } catch (e) {
      console.warn('Speech synthesis error:', e);
      if (onFinished) onFinished();
    }
  }

  /**
   * Start repeated alarm loop:
   * 1. Beep alarm sound + Thai voice speech
   * 2. Waits until speech completes + 2.8 seconds pause before repeating (never cuts off long queue readouts)
   */
  public startAlarm(
    announcementText: string,
    maxDurationMs?: number,
    onAutoStop?: () => void
  ): void {
    this.stopAlarm();
    this.currentSpeechText = announcementText;
    this.isAlarmPlaying = true;
    const sessionToken = ++this.activeSessionToken;
    this.attachGestureUnlock();

    this.playIteration(sessionToken);

    if (maxDurationMs && maxDurationMs > 0) {
      this.autoStopTimeout = window.setTimeout(() => {
        this.stopAlarm();
        if (onAutoStop) {
          onAutoStop();
        }
      }, maxDurationMs);
    }
  }

  private playIteration(sessionToken: number): void {
    if (!this.isAlarmPlaying || sessionToken !== this.activeSessionToken) return;
    this.clearSpeechTimers();
    this.playAlertBeep();

    this.speechTimeout = window.setTimeout(() => {
      if (!this.isAlarmPlaying || sessionToken !== this.activeSessionToken) return;
      if (this.currentSpeechText) {
        this.speakAnnouncement(this.currentSpeechText, sessionToken, () => {
          if (!this.isAlarmPlaying || sessionToken !== this.activeSessionToken) return;
          this.loopNextTimeout = window.setTimeout(() => {
            this.playIteration(sessionToken);
          }, 2800);
        });
      } else {
        this.loopNextTimeout = window.setTimeout(() => {
          this.playIteration(sessionToken);
        }, 7000);
      }
    }, 550);
  }

  /**
   * Speak multiple segments sequentially (e.g. header + "คิวงานที่ 1 ...", "คิวงานที่ 2 ...")
   * Reports index of current segment for live UI highlighting
   */
  public speakSegmentsOnce(
    segments: string[],
    options?: {
      playBeep?: boolean;
      onItemStart?: (segmentIndex: number) => void;
      onComplete?: () => void;
    }
  ): void {
    this.stopAlarm();
    const cleanSegments = segments.map((s) => s.trim()).filter(Boolean);
    if (cleanSegments.length === 0) {
      options?.onComplete?.();
      return;
    }

    this.unlockAudio();
    this.isOneShotSpeaking = true;
    const sessionToken = ++this.activeSessionToken;

    if (options?.playBeep !== false) {
      this.playAlertBeep();
    }

    const speakIndex = (idx: number) => {
      if (!this.isOneShotSpeaking || sessionToken !== this.activeSessionToken) return;
      if (idx >= cleanSegments.length) {
        this.isOneShotSpeaking = false;
        options?.onComplete?.();
        return;
      }

      options?.onItemStart?.(idx);
      this.speakAnnouncement(cleanSegments[idx], sessionToken, () => {
        if (!this.isOneShotSpeaking || sessionToken !== this.activeSessionToken) return;
        this.loopNextTimeout = window.setTimeout(() => {
          speakIndex(idx + 1);
        }, 250);
      });
    };

    this.speechTimeout = window.setTimeout(
      () => speakIndex(0),
      options?.playBeep !== false ? 520 : 60
    );
  }

  /**
   * Stop the alarm and speech synthesis immediately
   */
  public stopAlarm(): void {
    this.isAlarmPlaying = false;
    this.isOneShotSpeaking = false;
    this.activeSessionToken += 1;
    this.detachGestureUnlock();
    this.clearSpeechTimers();
    if (this.autoStopTimeout) {
      window.clearTimeout(this.autoStopTimeout);
      this.autoStopTimeout = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }
  }

  public playOnce(speechText?: string): void {
    this.stopAlarm();
    this.unlockAudio();
    this.playAlertBeep();
    if (speechText) {
      this.isOneShotSpeaking = true;
      const sessionToken = ++this.activeSessionToken;
      this.speechTimeout = window.setTimeout(() => {
        this.speakAnnouncement(speechText, sessionToken, () => {
          this.isOneShotSpeaking = false;
        });
      }, 500);
    }
  }

  public isPlaying(): boolean {
    return this.isAlarmPlaying || this.isOneShotSpeaking;
  }
}

export const warrantyAlarmService = new WarrantyAlarmService();
