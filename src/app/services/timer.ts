import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class TimerService {
  private timer: any;
  private remainingSeconds = 0;
  private callback: ((seconds: number) => void) | null = null;
  private completeCallback: (() => void) | null = null;
  private isRunning = false;

  start(durationSeconds: number, onTick: (s: number) => void, onComplete: () => void) {
    this.stop();
    this.remainingSeconds = durationSeconds;
    this.callback = onTick;
    this.completeCallback = onComplete;
    this.isRunning = true;
    this.tick();
    this.timer = setInterval(() => this.tick(), 1000);
  }

  private tick() {
    if (this.callback) this.callback(this.remainingSeconds);
    if (this.remainingSeconds <= 0) {
      this.stop();
      if (this.completeCallback) this.completeCallback();
    } else {
      this.remainingSeconds--;
    }
  }

  pause() {
    if (this.isRunning) {
      clearInterval(this.timer);
      this.isRunning = false;
    }
  }

  resume() {
    if (!this.isRunning && this.remainingSeconds > 0) {
      this.isRunning = true;
      this.timer = setInterval(() => this.tick(), 1000);
    }
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    this.isRunning = false;
    this.timer = null;
  }
}
