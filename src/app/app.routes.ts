import { Routes } from '@angular/router';
import { Dashboard } from './components/dashboard/dashboard';
import { RoutineEditor } from './components/routine-editor/routine-editor';
import { Player } from './components/player/player';

export const routes: Routes = [
    { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
    { path: 'dashboard', component: Dashboard },
    { path: 'routine/new', component: RoutineEditor },
    { path: 'routine/edit/:id', component: RoutineEditor },
    { path: 'play/:id', component: Player },
];

