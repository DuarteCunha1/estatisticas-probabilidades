import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { UtilizadorService } from '../../services/utilizador.service';

@Component({
  selector: 'app-utilizadores',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe],
  templateUrl: './utilizadores.component.html',
  styleUrls: ['./utilizadores.component.css'],
})
export class UtilizadoresComponent implements OnInit {
  authService = inject(AuthService);
  utilizadorService = inject(UtilizadorService);
  router = inject(Router);

  utilizadores = signal<any[]>([]);
  isLoading = signal<boolean>(false);
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);

  isCreateModalOpen = signal<boolean>(false);
  isDeleteModalOpen = signal<boolean>(false);

  createNome = '';
  createEmail = '';
  createPassword = '';
  createRole = 'USER';

  userToDelete = signal<any | null>(null);
  deleteConfirmPassword = '';

  ngOnInit() {
    this.loadUtilizadores();
  }

  async loadUtilizadores() {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    try {
      const data = await this.utilizadorService.getUtilizadores();
      this.utilizadores.set(data);
    } catch (err: any) {
      this.errorMessage.set(err.message || 'Erro ao carregar os utilizadores.');
    } finally {
      this.isLoading.set(false);
    }
  }

  async onSaveRole(user: any) {
    this.errorMessage.set(null);
    this.successMessage.set(null);
    try {
      await this.utilizadorService.updateUtilizadorRole(user.id, user.role);
      this.successMessage.set('Role de utilizador atualizado com sucesso');

      if (user.id === this.authService.userId() && user.role !== 'ADMIN') {
        this.authService.login(this.authService.userName(), user.role, user.id);
        this.router.navigate(['/inicio']);
        return;
      }

      setTimeout(() => this.successMessage.set(null), 3000);
    } catch (err: any) {
      this.errorMessage.set(err.message || 'Erro ao atualizar o role.');
    }
  }

  openCreateModal() {
    this.createNome = '';
    this.createEmail = '';
    this.createPassword = '';
    this.createRole = 'USER';
    this.isCreateModalOpen.set(true);
  }

  closeCreateModal() {
    this.isCreateModalOpen.set(false);
  }

  async onCreateSubmit() {
    this.errorMessage.set(null);
    this.successMessage.set(null);

    if (!this.createNome || !this.createEmail || !this.createPassword) {
      this.errorMessage.set('Todos os campos são de preenchimento obrigatório');
      return;
    }

    try {
      await this.utilizadorService.createUtilizador({
        nome: this.createNome,
        email: this.createEmail,
        password: this.createPassword,
        role: this.createRole,
      });

      this.successMessage.set('Utilizador criado com sucesso');
      this.closeCreateModal();
      await this.loadUtilizadores();

      setTimeout(() => this.successMessage.set(null), 3000);
    } catch (err: any) {
      this.errorMessage.set(err.message || 'Erro ao criar utilizador.');
    }
  }

  openDeleteModal(user: any) {
    if (user.email === 'admin@estatisticasprobabilidades.com') {
      return;
    }
    this.deleteConfirmPassword = '';
    this.userToDelete.set(user);
    this.isDeleteModalOpen.set(true);
  }

  closeDeleteModal() {
    this.isDeleteModalOpen.set(false);
    this.userToDelete.set(null);
  }

  async onConfirmDelete() {
    const user = this.userToDelete();
    if (!user) return;

    this.errorMessage.set(null);
    this.successMessage.set(null);
    try {
      await this.utilizadorService.deleteUtilizador(user.id, this.deleteConfirmPassword);
      this.successMessage.set('Utilizador removido com sucesso');
      this.closeDeleteModal();

      if (user.id === this.authService.userId()) {
        this.authService.logout();
        this.router.navigate(['/login']);
        return;
      }

      await this.loadUtilizadores();
      setTimeout(() => this.successMessage.set(null), 3000);
    } catch (err: any) {
      this.errorMessage.set(err.message || 'Erro ao eliminar utilizador.');
      this.closeDeleteModal();
    }
  }
}
