import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-register',
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css'],
  standalone: true,
  imports: [FormsModule, RouterLink],
})
export class RegisterComponent {
  router = inject(Router);

  nome = '';
  email = '';
  password = '';
  passwordConfirmation = '';

  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);
  isLoading = signal<boolean>(false);

  async onSubmit() {
    this.errorMessage.set(null);
    this.successMessage.set(null);

    if (!this.nome || !this.email || !this.password || !this.passwordConfirmation) {
      this.errorMessage.set('Todos os campos são de preenchimento obrigatório.');
      return;
    }

    if (this.password !== this.passwordConfirmation) {
      this.errorMessage.set('As passwords não coincidem.');
      return;
    }

    if (this.password.length < 8) {
      this.errorMessage.set('A password deve ter no mínimo 8 caracteres.');
      return;
    }

    this.isLoading.set(true);

    try {
      const response = await fetch('http://localhost:8000/api/v1/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          nome: this.nome,
          email: this.email,
          password: this.password,
          password_confirmation: this.passwordConfirmation,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || 'Erro ao efetuar o registo. Verifique os dados introduzidos.',
        );
      }

      this.successMessage.set('Conta criada com sucesso! Faça login para continuar');

      setTimeout(() => {
        this.router.navigate(['/login']);
      }, 2000);
    } catch (err: any) {
      this.errorMessage.set(err.message || 'Ocorreu um erro inesperado.');
      this.isLoading.set(false);
    }
  }
}
