import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AudioService {
  private audioContext: AudioContext | null = null;
  private isPlaying = false;
  private bpm = 120;
  private nextNoteTime = 0.0;
  private timerID: number | null = null;
  private lookahead = 25.0; // ms
  private scheduleAheadTime = 0.1; // sec

  constructor() {
    if (typeof window !== 'undefined') {
      // Initialize lazily
    }
  }

  public initContext() {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
  }

  public async resumeContext() {
    this.initContext();
    if (this.audioContext?.state === 'suspended') {
      await this.audioContext.resume();
    }
  }

  start(bpm: number) {
    this.initContext();
    if (this.isPlaying) return;

    if (this.audioContext?.state === 'suspended') {
      this.audioContext.resume();
    }

    this.bpm = bpm;
    this.isPlaying = true;
    this.nextNoteTime = this.audioContext!.currentTime + 0.05;
    this.scheduler();
  }

  stop() {
    this.isPlaying = false;
    if (this.timerID !== null) {
      window.clearTimeout(this.timerID);
      this.timerID = null;
    }
  }

  setBpm(bpm: number) {
    this.bpm = bpm;
  }

  private nextNote() {
    const secondsPerBeat = 60.0 / this.bpm;
    this.nextNoteTime += secondsPerBeat;
  }

  public onBeat$ = new Subject<number>();

  get context(): AudioContext | null {
    return this.audioContext;
  }

  // ...

  private scheduleNote(time: number) {
    if (!this.audioContext) return;
    const osc = this.audioContext.createOscillator();
    const envelope = this.audioContext.createGain();

    osc.frequency.value = 1000;
    envelope.gain.value = 1;
    envelope.gain.exponentialRampToValueAtTime(1, time + 0.001);
    envelope.gain.exponentialRampToValueAtTime(0.001, time + 0.02);

    osc.connect(envelope);
    envelope.connect(this.audioContext.destination);

    osc.start(time);
    osc.stop(time + 0.03);

    // Emit the beat time (for sync checking)
    this.onBeat$.next(time);
  }

  private scheduler() {
    if (!this.audioContext) return;
    // while there are notes that will need to play before the next interval, 
    // schedule them and advance the pointer.
    while (this.nextNoteTime < this.audioContext.currentTime + this.scheduleAheadTime) {
      this.scheduleNote(this.nextNoteTime);
      this.nextNote();
    }
    if (this.isPlaying) {
      this.timerID = window.setTimeout(() => this.scheduler(), this.lookahead);
    }
  }
}
