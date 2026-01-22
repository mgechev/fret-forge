import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CdkDragDrop, moveItemInArray, DragDropModule } from '@angular/cdk/drag-drop';
import { DataService } from '../../services/data';
import { Routine, Exercise } from '../../models/routine.model';

@Component({
  selector: 'app-routine-editor',
  standalone: true,
  imports: [CommonModule, FormsModule, DragDropModule],
  templateUrl: './routine-editor.html',
})
export class RoutineEditor implements OnInit {
  routine: Routine = {
    id: crypto.randomUUID(),
    name: 'New Routine',
    exercises: []
  };
  isEditMode = false;

  constructor(
    private dataService: DataService,
    private route: ActivatedRoute,
    private router: Router
  ) { }

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.isEditMode = true;
      this.dataService.getRoutines().subscribe(routines => {
        const found = routines.find(r => r.id === id);
        if (found) {
          // Deep copy to avoid mutating cache directly
          this.routine = JSON.parse(JSON.stringify(found));
        } else {
          this.router.navigate(['/dashboard']);
        }
      });
    }
  }

  addExercise() {
    this.routine.exercises.push({
      name: 'New Exercise',
      durationSeconds: 600,
      type: 'practice'
    });
  }

  removeExercise(index: number) {
    this.routine.exercises.splice(index, 1);
  }

  drop(event: CdkDragDrop<Exercise[]>) {
    moveItemInArray(this.routine.exercises, event.previousIndex, event.currentIndex);
  }

  duplicateExercise(index: number) {
    const exerciseToCopy = this.routine.exercises[index];
    const newExercise = JSON.parse(JSON.stringify(exerciseToCopy));
    // Insert after the current one
    this.routine.exercises.splice(index + 1, 0, newExercise);
  }

  getTotalDuration() {
    return this.routine.exercises.reduce((acc, curr) => acc + (curr.durationSeconds || 0), 0);
  }

  save() {
    this.routine.totalDurationSeconds = this.getTotalDuration();
    this.dataService.saveRoutine(this.routine);
    this.router.navigate(['/dashboard']);
  }

  cancel() {
    this.router.navigate(['/dashboard']);
  }
}
