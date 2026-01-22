import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataService } from '../../services/data';
import { Routine } from '../../models/routine.model';
import { WeeklyPlan, DayPlan } from '../../models/weekly-plan.model';
import { RouterLink } from '@angular/router';
import { ModalComponent } from '../ui/modal/modal';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, ModalComponent],
  templateUrl: './dashboard.html',
})
export class Dashboard implements OnInit {
  routines: Routine[] = [];
  weeklyPlan: WeeklyPlan;
  days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const;
  today: keyof WeeklyPlan;

  // Modal State
  showModal = false;
  modalConfig = { title: '', message: '', type: 'confirm' as 'confirm' | 'info' };
  private onModalConfirm: (() => void) | null = null;

  constructor(public dataService: DataService) {
    this.weeklyPlan = this.dataService.getWeeklyPlan();
    // Get current day (0=Sunday, 1=Monday...)
    const dayIndex = new Date().getDay();
    // Convert to our array index (0=Monday in our 'days' array? No, 0 is Sunday in JS Date)
    // JS: 0=Sun, 1=Mon, 2=Tue...
    // Our array: 0=Mon, 1=Tue...
    // Mapping:
    const map = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'] as const;
    this.today = map[dayIndex];
    console.log('Today is:', this.today);
  }

  ngOnInit() {
    this.dataService.getRoutines().subscribe(routines => {
      this.routines = routines;
    });

    // Auto-load first program if no routines loaded? 
    // Or just let user select.
    // Ideally we want to see if we have an active program.
  }

  get availablePrograms() {
    return this.dataService.getAvailablePrograms();
  }

  switchProgram(event: Event) {
    const select = event.target as HTMLSelectElement;
    const programId = select.value;
    if (!programId) return;

    this.openModal(
      'Switch Program?',
      'Switching programs will overwrite your current weekly schedule. Continue?',
      'confirm',
      () => {
        this.dataService.loadProgram(programId).subscribe(success => {
          if (success) {
            // Refresh local state
            this.weeklyPlan = this.dataService.getWeeklyPlan();
            this.dataService.getRoutines().subscribe(r => this.routines = r);
          }
        });
      },
      () => {
        select.value = "";
      }
    );
  }

  getRoutineName(routineId?: string): string {
    if (!routineId) return 'Select Routine';
    const r = this.routines.find(x => x.id === routineId);
    return r ? r.name : 'Unknown Routine';
  }

  assignRoutine(day: keyof WeeklyPlan, event: Event) {
    const select = event.target as HTMLSelectElement;
    const routineId = select.value;
    if (routineId === 'off') {
      this.weeklyPlan[day].isOffDay = true;
      this.weeklyPlan[day].routineId = undefined;
    } else {
      this.weeklyPlan[day].isOffDay = false;
      this.weeklyPlan[day].routineId = routineId;
    }
    this.save();
  }

  toggleOffDay(day: keyof WeeklyPlan) {
    this.weeklyPlan[day].isOffDay = !this.weeklyPlan[day].isOffDay;
    this.save();
  }

  copyDay(fromDay: keyof WeeklyPlan) {
    const plan = this.weeklyPlan[fromDay];
    (window as any)._dailyPlanBuffer = JSON.parse(JSON.stringify(plan));
    this.openModal('Day Copied', `Copied ${fromDay}'s plan! Select another day and click the Paste button.`, 'info');
  }

  pasteDay(toDay: keyof WeeklyPlan) {
    const buffer = (window as any)._dailyPlanBuffer;
    if (buffer) {
      this.weeklyPlan[toDay] = JSON.parse(JSON.stringify(buffer));
      this.save();
    }
  }

  save() {
    this.dataService.saveWeeklyPlan(this.weeklyPlan);
  }

  getRoutineForDay(day: keyof WeeklyPlan): Routine | undefined {
    if (this.weeklyPlan[day].isOffDay) return undefined;
    return this.routines.find(r => r.id === this.weeklyPlan[day].routineId);
  }

  // Generic Modal Helpers
  openModal(title: string, message: string, type: 'confirm' | 'info' = 'confirm', onConfirm?: () => void, onCancel?: () => void) {
    this.modalConfig = { title, message, type };
    this.onModalConfirm = onConfirm || null;
    this.showModal = true;
  }

  handleModalConfirm() {
    if (this.onModalConfirm) {
      this.onModalConfirm();
    }
    this.showModal = false;
  }

  handleModalCancel() {
    this.showModal = false;
  }
}
