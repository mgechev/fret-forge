import { Routine } from './routine.model';
import { WeeklyPlan } from './weekly-plan.model';

export interface ProgramIndexItem {
    id: string;
    name: string;
    file: string;
    description?: string;
}

export interface ProgramData {
    id: string;
    name: string;
    description?: string;
    weeklyPlan: WeeklyPlan;
    routines: Routine[];
}
