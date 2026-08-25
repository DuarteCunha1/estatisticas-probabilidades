import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { Epoca, EpocaService } from '../../services/epoca.service';

@Component({
  selector: 'app-epocas',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './epocas.component.html',
  styleUrls: ['./epocas.component.css'],
})
export class EpocasComponent implements OnInit {
  authService = inject(AuthService);
  epocaService = inject(EpocaService);
  router = inject(Router);

  epocas = signal<Epoca[]>([]);
  isLoading = signal<boolean>(false);
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);

  isCreateModalOpen = signal<boolean>(false);
  isEditModalOpen = signal<boolean>(false);
  isDeleteModalOpen = signal<boolean>(false);

  createEpocaStr = '';

  epocaToEdit = signal<Epoca | null>(null);
  editEpocaStr = '';

  epocaToDelete = signal<Epoca | null>(null);

  ngOnInit() {
    this.loadEpocas();
  }

  async loadEpocas() {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    try {
      const data = await this.epocaService.getEpocas();
      this.epocas.set(data);
    } catch (err: any) {
      this.errorMessage.set(err.message || 'Erro ao carregar as épocas.');
    } finally {
      this.isLoading.set(false);
    }
  }

  validateEpocaFormat(str: string): boolean {
    const regex = /^[0-9]{4}\/[0-9]{4}$/;
    if (!regex.test(str)) {
      return false;
    }
    const [ano1, ano2] = str.split('/').map(Number);
    return ano2 === ano1 + 1 || ano2 === ano1;
  }

  openCreateModal() {
    this.createEpocaStr = '';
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

    const trimmed = this.createEpocaStr.trim();
    if (!trimmed) {
      this.errorMessage.set('A época é de preenchimento obrigatório');
      return;
    }

    if (!this.validateEpocaFormat(trimmed)) {
      this.errorMessage.set('Formato inválido. Use YYYY/YYYY (ex: 2023/2024 ou 2024/2024)');
      return;
    }

    try {
      await this.epocaService.createEpoca(trimmed);
      this.successMessage.set('Época criada com sucesso');
      this.closeCreateModal();
      await this.loadEpocas();
      setTimeout(() => this.successMessage.set(null), 3000);
    } catch (err: any) {
      this.errorMessage.set(err.message || 'Erro ao criar época.');
    }
  }

  openEditModal(epoca: Epoca) {
    this.epocaToEdit.set(epoca);
    this.editEpocaStr = epoca.epoca;
    this.errorMessage.set(null);
    this.isEditModalOpen.set(true);
  }

  closeEditModal() {
    this.isEditModalOpen.set(false);
    this.epocaToEdit.set(null);
    this.errorMessage.set(null);
  }

  async onEditSubmit() {
    const ep = this.epocaToEdit();
    if (!ep) return;

    this.errorMessage.set(null);
    this.successMessage.set(null);

    const trimmed = this.editEpocaStr.trim();
    if (!trimmed) {
      this.errorMessage.set('A época é de preenchimento obrigatório');
      return;
    }

    if (!this.validateEpocaFormat(trimmed)) {
      this.errorMessage.set('Formato inválido. Use YYYY/YYYY (ex: 2023/2024 ou 2024/2024)');
      return;
    }

    try {
      await this.epocaService.updateEpoca(ep.id, trimmed);
      this.successMessage.set('Época atualizada com sucesso');
      this.closeEditModal();
      await this.loadEpocas();
      setTimeout(() => this.successMessage.set(null), 3000);
    } catch (err: any) {
      this.errorMessage.set(err.message || 'Erro ao atualizar época.');
    }
  }

  openDeleteModal(epoca: Epoca) {
    this.epocaToDelete.set(epoca);
    this.errorMessage.set(null);
    this.isDeleteModalOpen.set(true);
  }

  closeDeleteModal() {
    this.isDeleteModalOpen.set(false);
    this.epocaToDelete.set(null);
    this.errorMessage.set(null);
  }

  async onConfirmDelete() {
    const ep = this.epocaToDelete();
    if (!ep) return;

    this.errorMessage.set(null);
    this.successMessage.set(null);
    try {
      await this.epocaService.deleteEpoca(ep.id);
      this.successMessage.set('Época removida com sucesso');
      this.closeDeleteModal();
      await this.loadEpocas();
      setTimeout(() => this.successMessage.set(null), 3000);
    } catch (err: any) {
      this.errorMessage.set(err.message || 'Erro ao eliminar época.');
    }
  }
}
