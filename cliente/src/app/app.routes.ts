import { Routes } from '@angular/router';
import { adminGuard, userGuard } from './guards/role.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'inicio',
    pathMatch: 'full',
  },
  {
    path: 'inicio',
    loadComponent: () =>
      import('./components/inicio/inicio.component').then((m) => m.InicioComponent),
  },
  {
    path: 'acerca',
    loadComponent: () =>
      import('./components/acerca/acerca.component').then((m) => m.AcercaComponent),
  },
  {
    path: 'login',
    loadComponent: () => import('./components/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./components/register/register.component').then((m) => m.RegisterComponent),
  },

  {
    path: 'utilizadores',
    loadComponent: () =>
      import('./components/utilizadores/utilizadores.component').then(
        (m) => m.UtilizadoresComponent,
      ),
    canActivate: [adminGuard],
  },
  {
    path: 'epocas',
    loadComponent: () =>
      import('./components/epocas/epocas.component').then((m) => m.EpocasComponent),
    canActivate: [adminGuard],
  },
  {
    path: 'paises',
    loadComponent: () =>
      import('./components/paises/paises.component').then((m) => m.PaisesComponent),
    canActivate: [adminGuard],
  },
  {
    path: 'campeonatos',
    loadComponent: () =>
      import('./components/campeonatos/campeonatos.component').then((m) => m.CampeonatosComponent),
    canActivate: [adminGuard],
  },
  {
    path: 'equipas',
    loadComponent: () =>
      import('./components/equipas/equipas.component').then((m) => m.EquipasComponent),
    canActivate: [adminGuard],
  },
  {
    path: 'jogos',
    loadComponent: () => import('./components/jogos/jogos.component').then((m) => m.JogosComponent),
    canActivate: [adminGuard],
  },

  {
    path: 'admin/jogos',
    loadComponent: () => import('./components/jogos/jogos.component').then((m) => m.JogosComponent),
    canActivate: [adminGuard],
  },
  {
    path: 'admin/campeonatos',
    loadComponent: () =>
      import('./components/inicio/inicio.component').then((m) => m.InicioComponent),
    canActivate: [adminGuard],
  },

  {
    path: 'probabilidades',
    loadComponent: () =>
      import('./components/probabilidades/probabilidades.component').then(
        (m) => m.ProbabilidadesComponent,
      ),
    canActivate: [userGuard],
  },

  {
    path: 'perfil',
    loadComponent: () =>
      import('./components/perfil/perfil.component').then((m) => m.PerfilComponent),
    canActivate: [userGuard],
  },

  {
    path: '**',
    redirectTo: 'inicio',
  },
];
