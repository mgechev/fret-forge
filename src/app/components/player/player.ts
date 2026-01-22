import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DataService } from '../../services/data';
import { AudioService } from '../../services/audio';
import { TimerService } from '../../services/timer';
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
  isBuffering = false;
  bufferTimeRemaining = 5;
  private readonly BUFFER_DURATION = 5;

  // ... (existing properties)

  // ... (ngOnInit)

  start() {
    if (!this.routine || this.routine.exercises.length === 0) return;
    this.isPlaying = true;
    this.startBuffer();
  }

  jumpToExercise(index: number) {
    if (!this.routine || index < 0 || index >= this.routine.exercises.length) return;

    this.currentExerciseIndex = index;
    if (this.isPlaying) {
      // If already playing, stop current timer/audio and restart flow
      this.timerService.stop();
      this.audioService.stop();
      this.startBuffer();
    } else {
      // If not playing, just set the index (UI updates)
      this.isPlaying = true;
      this.startBuffer();
    }
  }

  private startBuffer() {
    this.isBuffering = true;
    this.isPaused = false;
    this.bufferTimeRemaining = this.BUFFER_DURATION;
    this.audioService.stop(); // Silence during buffer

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
    // ... (rest of startExercise implementation) ...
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
    // Play a chime? (TODO)
    this.currentExerciseIndex++;
    if (this.currentExerciseIndex < (this.routine?.exercises.length || 0)) {
      this.startBuffer(); // Buffer before next exercise
    } else {
      this.finish();
    }
  }

  togglePause() {
    if (this.isBuffering) {
      // Pause buffer? Or just ignore/cancel? 
      // Let's pause buffer correctly
      if (this.isPaused) {
        this.timerService.resume();
        this.isPaused = false;
      } else {
        this.timerService.pause();
        this.isPaused = true;
      }
      return;
    }
    // ... (rest of togglePause) ...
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

  // ... (rest of methods)


  updateBpm(event: Event) {
    const bpm = +(event.target as HTMLInputElement).value;
    if (bpm > 0) {
      if (this.currentExercise) {
        this.currentExercise.bpm = bpm;
      }
      if (this.isMetronomeEnabled && !this.isPaused) {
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
