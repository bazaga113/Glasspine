import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'invite' },
  { path: 'invite', title: 'Invite | Glasspine', loadComponent: () => import('./pages/invite').then((m) => m.Invite) },
  { path: 'welcome', title: 'First bill | Glasspine', loadComponent: () => import('./pages/welcome').then((m) => m.Welcome) },
  { path: 'maintenance', title: 'Maintenance | Glasspine', loadComponent: () => import('./pages/maintenance').then((m) => m.Maintenance) },
  { path: 'practice', title: 'Practice request | Glasspine', data: { practice: true }, loadComponent: () => import('./pages/maintenance').then((m) => m.Maintenance) },
  { path: 'insights', title: 'Is it working? | Glasspine', loadComponent: () => import('./pages/insights').then((m) => m.Insights) },
  { path: '**', redirectTo: 'invite' },
];
