export type ExerciseType = 'practice' | 'rest' | 'jam';

export interface Exercise {
    name: string;
    durationSeconds: number;
    bpm?: number;
    type: ExerciseType;
    description?: string;
}

export interface Routine {
    id: string;
    name: string;
    description?: string;
    exercises: Exercise[];
    totalDurationSeconds?: number; // Calculated helper
}
