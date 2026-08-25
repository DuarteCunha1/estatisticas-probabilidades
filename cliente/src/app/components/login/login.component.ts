import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService, UserRole } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css'],
  standalone: true,
  imports: [FormsModule, RouterLink],
})
export class LoginComponent {
  authService = inject(AuthService);
  router = inject(Router);

  email = '';
  password = '';
  errorMessage = signal<string | null>(null);
  isLoading = signal<boolean>(false);

  async onSubmit() {
    this.errorMessage.set(null);
    this.isLoading.set(true);

    try {
      const response = await fetch('http://localhost:8000/api/v1/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: this.email,
          password: this.password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Erro ao efetuar login. Verifique as suas credenciais.');
      }

      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem('token', data.token);
      }
      this.authService.login(data.nome, data.role as UserRole, data.id);

      this.router.navigate(['/inicio']);
    } catch (err: any) {
      this.errorMessage.set(err.message || 'Ocorreu um erro inesperado.');
    } finally {
      this.isLoading.set(false);
    }
  }
}
