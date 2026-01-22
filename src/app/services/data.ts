import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { map, tap, catchError } from 'rxjs/operators';
import { Routine } from '../models/routine.model';
import { ProgramIndexItem, ProgramData } from '../models/program.model';

@Injectable({
  providedIn: 'root'
})
export class DataService {
  private routinesCache: Routine[] = [];
  private availablePrograms: ProgramIndexItem[] = [];
  private activeProgramId: string | null = null;

  constructor(private http: HttpClient) {
    this.loadFromStorage();
    // Load programs index on startup
    this.loadProgramsIndex().subscribe();
  }

  loadProgramsIndex(): Observable<ProgramIndexItem[]> {
    return this.http.get<ProgramIndexItem[]>('assets/routines.json').pipe(
      tap(programs => this.availablePrograms = programs),
      catchError(err => {
        console.error('Failed to load programs index', err);
        return of([]);
      })
    );
  }

  getAvailablePrograms(): ProgramIndexItem[] {
    return this.availablePrograms;
  }

  loadProgram(programId: string): Observable<boolean> {
    const program = this.availablePrograms.find(p => p.id === programId);
    if (!program) return of(false);

    return this.http.get<ProgramData>(`assets/${program.file}`).pipe(
      map(data => {
        this.activeProgramId = data.id;
        // Calculate durations
        data.routines.forEach(r => {
          r.totalDurationSeconds = r.exercises.reduce((acc, ex) => acc + (ex.durationSeconds || 0), 0);
        });

        // Update Routine Cache
        this.routinesCache = data.routines;
        this.persistRoutinesToStorage(); // Save routines to local storage so they persist

        // Update Weekly Plan
        this.saveWeeklyPlan(data.weeklyPlan);

        return true;
      }),
      catchError(err => {
        console.error(`Failed to load program ${programId}`, err);
        return of(false);
      })
    );
  }

  getRoutines(): Observable<Routine[]> {
    if (this.routinesCache.length > 0) {
      return of(this.routinesCache);
    }
    // Fallback if no program loaded yet? Try loading default (metallica) or empty
    // Ideally user selects a program.
    // Let's try to load from storage first (already done in constructor)
    // If storage empty, maybe load default program?
    return of(this.routinesCache);
  }

  saveRoutine(routine: Routine): void {
    const existingIndex = this.routinesCache.findIndex(r => r.id === routine.id);
    if (existingIndex > -1) {
      this.routinesCache[existingIndex] = routine;
    } else {
      this.routinesCache.push(routine);
    }
    this.persistRoutinesToStorage();
  }

  deleteRoutine(id: string): void {
    this.routinesCache = this.routinesCache.filter(r => r.id !== id);
    this.persistRoutinesToStorage();
  }

  private loadFromStorage(): void {
    const data = localStorage.getItem('user_routines');
    this.routinesCache = data ? JSON.parse(data) : [];
  }

  private persistRoutinesToStorage(): void {
    localStorage.setItem('user_routines', JSON.stringify(this.routinesCache));
  }

  getWeeklyPlan(): any {
    const data = localStorage.getItem('weekly_plan');
    if (data) return JSON.parse(data);
    // Return empty/default structure if nothing stored
    return {
      monday: { isOffDay: true },
      tuesday: { isOffDay: true },
      wednesday: { isOffDay: true },
      thursday: { isOffDay: true },
      friday: { isOffDay: true },
      saturday: { isOffDay: true },
      sunday: { isOffDay: true }
    };
  }

  saveWeeklyPlan(plan: any): void {
    localStorage.setItem('weekly_plan', JSON.stringify(plan));
  }

  exportRoutines(): void {
    const dataStr = JSON.stringify(this.routinesCache, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);

    const exportFileDefaultName = 'my_guitar_routines.json';

    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  }
}
