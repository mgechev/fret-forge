export interface DayPlan {
    routineId?: string; // If undefined, it's an off day or unplanned
    isOffDay: boolean;
}

export interface WeeklyPlan {
    monday: DayPlan;
    tuesday: DayPlan;
    wednesday: DayPlan;
    thursday: DayPlan;
    friday: DayPlan;
    saturday: DayPlan;
    sunday: DayPlan;
}
