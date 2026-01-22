import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

@Injectable({
    providedIn: 'root'
})
export class AudioAnalysisService {
    private audioContext: AudioContext | null = null;
    private microphoneStream: MediaStream | null = null;
    private analyser: AnalyserNode | null = null;
    private dataArray: Float32Array | null = null;
    private isAnalyzing = false;
    private threshold = 0.15; // Sensitivity
    private lastOnset = 0;
    private minInterOnset = 0.1; // 100ms debounce

    public onOnset = new Subject<number>();

    constructor() { }

    async start(externalContext?: AudioContext): Promise<void> {
        if (this.isAnalyzing) return;

        try {
            this.microphoneStream = await navigator.mediaDevices.getUserMedia({ audio: true });

            if (externalContext) {
                this.audioContext = externalContext;
            } else {
                this.audioContext = new AudioContext();
            }

            const source = this.audioContext.createMediaStreamSource(this.microphoneStream);
            this.analyser = this.audioContext.createAnalyser();
            this.analyser.fftSize = 2048;

            source.connect(this.analyser);
            this.dataArray = new Float32Array(this.analyser.fftSize);

            this.isAnalyzing = true;
            this.analyzeLoop();
        } catch (err) {
            console.error('Microphone access denied', err);
            throw err;
        }
    }

    stop() {
        this.isAnalyzing = false;
        if (this.microphoneStream) {
            this.microphoneStream.getTracks().forEach(track => track.stop());
            this.microphoneStream = null;
        }
        if (this.audioContext) {
            this.audioContext.close();
            this.audioContext = null;
        }
    }

    private analyzeLoop() {
        if (!this.isAnalyzing || !this.analyser || !this.dataArray) return;

        this.analyser.getFloatTimeDomainData(this.dataArray as any);

        // Find peak amplitude in current frame
        let max = 0;
        for (let i = 0; i < this.dataArray.length; i++) {
            const val = Math.abs(this.dataArray[i]);
            if (val > max) max = val;
        }

        if (max > this.threshold) {
            const now = this.audioContext?.currentTime || 0;
            if (now - this.lastOnset > this.minInterOnset) {
                this.lastOnset = now;
                this.onOnset.next(now);
            }
        }

        requestAnimationFrame(() => this.analyzeLoop());
    }

    getCurrentTime(): number {
        return this.audioContext?.currentTime || 0;
    }
}
