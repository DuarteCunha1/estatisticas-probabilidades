import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { Pais, PaisService } from '../../services/pais.service';

@Component({
  selector: 'app-paises',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './paises.component.html',
  styleUrls: ['./paises.component.css'],
})
export class PaisesComponent implements OnInit {
  authService = inject(AuthService);
  paisService = inject(PaisService);
  router = inject(Router);

  paises = signal<Pais[]>([]);
  isLoading = signal<boolean>(false);
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);

  isCreateModalOpen = signal<boolean>(false);
  isEditModalOpen = signal<boolean>(false);
  isDeleteModalOpen = signal<boolean>(false);

  createPaisStr = '';

  paisToEdit = signal<Pais | null>(null);
  editPaisStr = '';

  paisToDelete = signal<Pais | null>(null);

  ngOnInit() {
    this.loadPaises();
  }

  async loadPaises() {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    try {
      const data = await this.paisService.getPaises();
      this.paises.set(data);
    } catch (err: any) {
      this.errorMessage.set(err.message || 'Erro ao carregar os países.');
    } finally {
      this.isLoading.set(false);
    }
  }

  openCreateModal() {
    this.createPaisStr = '';
    this.errorMessage.set(null);
    this.isCreateModalOpen.set(true);
  }

  closeCreateModal() {
    this.isCreateModalOpen.set(false);
    this.errorMessage.set(null);
  }

  async onCreateSubmit() {
    this.errorMessage.set(null);
    this.successMessage.set(null);

    const trimmed = this.createPaisStr.trim();
    if (!trimmed) {
      this.errorMessage.set('O nome do país é de preenchimento obrigatório');
      return;
    }

    try {
      await this.paisService.createPais(trimmed);
      this.successMessage.set('País criado com sucesso');
      this.closeCreateModal();
      await this.loadPaises();
      setTimeout(() => this.successMessage.set(null), 3000);
    } catch (err: any) {
      this.errorMessage.set(err.message || 'Erro ao criar país.');
    }
  }

  openEditModal(pais: Pais) {
    this.paisToEdit.set(pais);
    this.editPaisStr = pais.pais;
    this.errorMessage.set(null);
    this.isEditModalOpen.set(true);
  }

  closeEditModal() {
    this.isEditModalOpen.set(false);
    this.paisToEdit.set(null);
    this.errorMessage.set(null);
  }

  async onEditSubmit() {
    const p = this.paisToEdit();
    if (!p) return;

    this.errorMessage.set(null);
    this.successMessage.set(null);

    const trimmed = this.editPaisStr.trim();
    if (!trimmed) {
      this.errorMessage.set('O nome do país é de preenchimento obrigatório');
      return;
    }

    try {
      await this.paisService.updatePais(p.id, trimmed);
      this.successMessage.set('País alterado com sucesso');
      this.closeEditModal();
      await this.loadPaises();
      setTimeout(() => this.successMessage.set(null), 3000);
    } catch (err: any) {
      this.errorMessage.set(err.message || 'Erro ao atualizar país.');
    }
  }

  openDeleteModal(pais: Pais) {
    this.paisToDelete.set(pais);
    this.errorMessage.set(null);
    this.isDeleteModalOpen.set(true);
  }

  closeDeleteModal() {
    this.isDeleteModalOpen.set(false);
    this.paisToDelete.set(null);
    this.errorMessage.set(null);
  }

  async onConfirmDelete() {
    const p = this.paisToDelete();
    if (!p) return;

    this.errorMessage.set(null);
    this.successMessage.set(null);
    try {
      await this.paisService.deletePais(p.id);
      this.successMessage.set('País eliminado com sucesso');
      this.closeDeleteModal();
      await this.loadPaises();
      setTimeout(() => this.successMessage.set(null), 3000);
    } catch (err: any) {
      let msg = err.message || 'Erro ao eliminar país.';
      if (msg.includes('campeonatos ou jogos')) {
        msg = 'Não é possível apagar o país associado a jogos';
      }
      this.errorMessage.set(msg);
    }
  }
}
