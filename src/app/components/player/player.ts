import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DataService } from '../../services/data';
import { AudioService } from '../../services/audio';
import { TimerService } from '../../services/timer';
import { AudioAnalysisService } from '../../services/audio-analysis';
import { Routine, Exercise } from '../../models/routine.model';

@Component({
  selector: 'app-player',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './player.html',
})
export class Player implements OnInit, OnDestroy {
  routine: Routine | undefined;
  currentExerciseIndex = 0;
  isPlaying = false;
  isPaused = false;
  timeRemaining = 0;
  isMetronomeEnabled = true;

  // Buffering State
  isBuffering = false;
  bufferTimeRemaining = 5;
  private readonly BUFFER_DURATION = 5;

  // Precision Mode State
  isPrecisionMode = false;
  precisionScore = 0; // 0-100
  precisionHits = 0;
  precisionTotal = 0;
  lastBeatTime = 0;

  private analysisSubscription: any;
  private beatSubscription: any;

  constructor(
    private dataService: DataService,
    private audioService: AudioService,
    private audioAnalysisService: AudioAnalysisService,
    private timerService: TimerService,
    private route: ActivatedRoute,
    private router: Router
  ) { }

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.dataService.getRoutines().subscribe(routines => {
        this.routine = routines.find(r => r.id === id);
        if (!this.routine) {
          this.router.navigate(['/dashboard']);
        }
      });
    }
  }

  ngOnDestroy() {
    this.stop();
    this.stopPrecisionMode();
  }

  get currentExercise(): Exercise | undefined {
    return this.routine?.exercises[this.currentExerciseIndex];
  }

  get nextExercise(): Exercise | undefined {
    return this.routine?.exercises[this.currentExerciseIndex + 1];
  }

  get progressPercentage(): number {
    if (this.isBuffering) {
      return ((this.BUFFER_DURATION - this.bufferTimeRemaining) / this.BUFFER_DURATION) * 100;
    }
    if (!this.currentExercise) return 0;
    const total = this.currentExercise.durationSeconds;
    return ((total - this.timeRemaining) / total) * 100;
  }

  get hasPrevious(): boolean {
    return this.currentExerciseIndex > 0;
  }

  async start() {
    if (!this.routine || this.routine.exercises.length === 0) return;

    // Resume AudioContext on user interaction (iOS requirement)
    await this.audioService.resumeContext();

    this.isPlaying = true;
    this.startBuffer();
  }

  skip() {
    this.jumpToExercise(this.currentExerciseIndex + 1);
  }

  previous() {
    this.jumpToExercise(this.currentExerciseIndex - 1);
  }

  jumpToExercise(index: number) {
    if (!this.routine || index < 0 || index >= this.routine.exercises.length) return;

    this.currentExerciseIndex = index;
    if (this.isPlaying) {
      this.timerService.stop();
      this.audioService.stop();
      this.startBuffer();
    } else {
      this.isPlaying = true;
      this.startBuffer();
    }
  }

  async togglePrecisionMode() {
    this.audioService.initContext();
    this.isPrecisionMode = !this.isPrecisionMode;
    if (this.isPrecisionMode) {
      try {
        await this.audioAnalysisService.start(this.audioService.context || undefined);
        this.startPrecisionTracking();
      } catch (err) {
        console.error('Failed to start precision mode', err);
        this.isPrecisionMode = false;
        alert('Could not access microphone. Precision mode disabled.');
      }
    } else {
      this.stopPrecisionMode();
    }
  }

  private startPrecisionTracking() {
    // Listen for beats from metronome
    this.beatSubscription = this.audioService.onBeat$.subscribe(time => {
      this.lastBeatTime = time;
    });

    // Listen for onsets from mic
    this.analysisSubscription = this.audioAnalysisService.onOnset.subscribe(time => {
      this.handleOnset(time);
    });
  }

  private stopPrecisionMode() {
    if (this.analysisSubscription) {
      this.analysisSubscription.unsubscribe();
      this.analysisSubscription = null;
    }
    if (this.beatSubscription) {
      this.beatSubscription.unsubscribe();
      this.beatSubscription = null;
    }
    this.audioAnalysisService.stop();
    this.precisionHits = 0;
    this.precisionTotal = 0;
    this.precisionScore = 0;
  }

  private handleOnset(time: number) {
    if (!this.isPlaying || this.isPaused || this.isBuffering) return;

    // Calculate difference from last beat matching the current time context
    // Note: time and lastBeatTime are from AudioContext.currentTime
    const diff = Math.abs(time - this.lastBeatTime);

    // Window: 100ms (0.1s)
    this.precisionTotal++;
    if (diff < 0.1) {
      this.precisionHits++;
    }

    this.precisionScore = Math.round((this.precisionHits / this.precisionTotal) * 100);
  }

  private startBuffer() {
    this.isBuffering = true;
    this.isPaused = false;
    this.bufferTimeRemaining = this.BUFFER_DURATION;
    this.audioService.stop();

    this.timerService.start(
      this.BUFFER_DURATION,
      (seconds) => {
        this.bufferTimeRemaining = seconds;
      },
      () => {
        this.isBuffering = false;
        this.startExercise();
      }
    );
  }

  private startExercise() {
    const exercise = this.currentExercise;
    if (!exercise) {
      this.finish();
      return;
    }

    if (exercise.bpm && this.isMetronomeEnabled) {
      this.audioService.start(exercise.bpm);
    } else {
      this.audioService.stop();
    }

    this.timerService.start(
      exercise.durationSeconds,
      (seconds) => {
        this.timeRemaining = seconds;
      },
      () => {
        this.onExerciseComplete();
      }
    );
  }

  private onExerciseComplete() {
    this.currentExerciseIndex++;
    if (this.currentExerciseIndex < (this.routine?.exercises.length || 0)) {
      this.startBuffer();
    } else {
      this.finish();
    }
  }

  togglePause() {
    if (this.isBuffering) {
      if (this.isPaused) {
        this.timerService.resume();
        this.isPaused = false;
      } else {
        this.timerService.pause();
        this.isPaused = true;
      }
      return;
    }

    if (this.isPaused) {
      this.timerService.resume();
      if (this.currentExercise?.bpm && this.isMetronomeEnabled) {
        this.audioService.start(this.currentExercise.bpm);
      }
      this.isPaused = false;
    } else {
      this.timerService.pause();
      this.audioService.stop();
      this.isPaused = true;
    }
  }

  toggleMetronome() {
    this.isMetronomeEnabled = !this.isMetronomeEnabled;
    if (this.isPlaying && !this.isPaused && !this.isBuffering && this.currentExercise?.bpm) {
      if (this.isMetronomeEnabled) {
        this.audioService.start(this.currentExercise.bpm);
      } else {
        this.audioService.stop();
      }
    }
  }

  stop() {
    this.timerService.stop();
    this.audioService.stop();
    this.isPlaying = false;
    this.isPaused = false;
    this.currentExerciseIndex = 0;
    this.isBuffering = false;
    if (this.isPrecisionMode) {
      this.stopPrecisionMode();
      this.isPrecisionMode = false;
    }
  }

  finish() {
    this.stop();
    this.router.navigate(['/dashboard']);
  }

  updateBpm(event: Event) {
    const bpm = +(event.target as HTMLInputElement).value;
    if (bpm > 0) {
      if (this.currentExercise) {
        this.currentExercise.bpm = bpm;
      }
      if (this.isMetronomeEnabled && !this.isPaused && !this.isBuffering) {
        this.audioService.setBpm(bpm);
      }
    }
  }

  formatTime(seconds: number): string {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  }
}
