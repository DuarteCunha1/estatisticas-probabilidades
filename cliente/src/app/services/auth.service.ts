import { Injectable, signal } from '@angular/core';

export type UserRole = 'ADMIN' | 'USER' | 'GUEST';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private userNameSignal = signal<string>(this.getStoredUser() || 'Convidado');
  userName = this.userNameSignal.asReadonly();

  private userRoleSignal = signal<UserRole>(
    this.getStoredRole() || (this.getStoredUser() ? 'USER' : 'GUEST'),
  );
  userRole = this.userRoleSignal.asReadonly();

  private userIdSignal = signal<number | null>(this.getStoredUserId());
  userId = this.userIdSignal.asReadonly();

  private getStoredUser(): string | null {
    if (typeof window !== 'undefined' && window.localStorage) {
      return localStorage.getItem('userName');
    }
    return null;
  }

  private getStoredRole(): UserRole | null {
    if (typeof window !== 'undefined' && window.localStorage) {
      return localStorage.getItem('userRole') as UserRole | null;
    }
    return null;
  }

  private getStoredUserId(): number | null {
    if (typeof window !== 'undefined' && window.localStorage) {
      const idStr = localStorage.getItem('userId');
      return idStr ? parseInt(idStr, 10) : null;
    }
    return null;
  }

  isLoggedIn(): boolean {
    return this.userRole() !== 'GUEST';
  }

  login(name: string, role: UserRole = 'USER', id: number | null = null) {
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.setItem('userName', name);
      localStorage.setItem('userRole', role);
      if (id !== null) {
        localStorage.setItem('userId', id.toString());
      }
    }
    this.userNameSignal.set(name);
    this.userRoleSignal.set(role);
    this.userIdSignal.set(id);
  }

  updateName(name: string) {
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.setItem('userName', name);
    }
    this.userNameSignal.set(name);
  }

  logout() {
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.removeItem('userName');
      localStorage.removeItem('userRole');
      localStorage.removeItem('userId');
      localStorage.removeItem('token');
    }
    this.userNameSignal.set('Convidado');
    this.userRoleSignal.set('GUEST');
    this.userIdSignal.set(null);
  }
}
