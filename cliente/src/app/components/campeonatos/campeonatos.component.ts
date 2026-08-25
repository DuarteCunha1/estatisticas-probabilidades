import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { Campeonato, CampeonatoService } from '../../services/campeonato.service';
import { Pais, PaisService } from '../../services/pais.service';

@Component({
  selector: 'app-campeonatos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './campeonatos.component.html',
  styleUrls: ['./campeonatos.component.css'],
})
export class CampeonatosComponent implements OnInit {
  authService = inject(AuthService);
  campeonatoService = inject(CampeonatoService);
  paisService = inject(PaisService);
  router = inject(Router);

  campeonatos = signal<Campeonato[]>([]);
  paisesDisponiveis = signal<Pais[]>([]);

  isLoading = signal<boolean>(false);
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);

  isCreateModalOpen = signal<boolean>(false);
  isEditModalOpen = signal<boolean>(false);
  isDeleteModalOpen = signal<boolean>(false);

  createCampeonatoStr = '';
  createPaisId: number | null = null;

  campeonatoToEdit = signal<Campeonato | null>(null);
  editCampeonatoStr = '';
  editPaisId: number | null = null;

  campeonatoToDelete = signal<Campeonato | null>(null);

  ngOnInit() {
    this.loadData();
  }

  async loadData() {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    try {
      const [campeonatosData, paisesData] = await Promise.all([
        this.campeonatoService.getCampeonatos(),
        this.paisService.getPaises(),
      ]);
      this.campeonatos.set(campeonatosData);

      // Ordenar países por ordem alfabética para a dropdown
      const sortedPaises = [...paisesData].sort((a, b) => a.pais.localeCompare(b.pais));
      this.paisesDisponiveis.set(sortedPaises);
    } catch (err: any) {
      this.errorMessage.set(err.message || 'Erro ao carregar campeonatos.');
    } finally {
      this.isLoading.set(false);
    }
  }

  openCreateModal() {
    this.createCampeonatoStr = '';
    this.createPaisId = null;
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

    const trimmed = this.createCampeonatoStr.trim();
    if (!trimmed) {
      this.errorMessage.set('O nome do campeonato é de preenchimento obrigatório');
      return;
    }

    if (!this.createPaisId) {
      this.errorMessage.set('A seleção de um país é obrigatória');
      return;
    }

    try {
      await this.campeonatoService.createCampeonato(trimmed, Number(this.createPaisId));
      this.successMessage.set('Campeonato criado com sucesso');
      this.closeCreateModal();
      await this.loadData();
      setTimeout(() => this.successMessage.set(null), 3000);
    } catch (err: any) {
      let msg = err.message || 'Erro ao criar campeonato.';
      if (msg.includes('já existe')) {
        msg = 'Campeonato já existente na base de dados';
      }
      this.errorMessage.set(msg);
    }
  }

  openEditModal(campeonato: Campeonato) {
    this.campeonatoToEdit.set(campeonato);
    this.editCampeonatoStr = campeonato.campeonato;
    this.editPaisId = campeonato.pais_id;
    this.errorMessage.set(null);
    this.isEditModalOpen.set(true);
  }

  closeEditModal() {
    this.isEditModalOpen.set(false);
    this.campeonatoToEdit.set(null);
    this.errorMessage.set(null);
  }

  async onEditSubmit() {
    const c = this.campeonatoToEdit();
    if (!c) return;

    this.errorMessage.set(null);
    this.successMessage.set(null);

    const trimmed = this.editCampeonatoStr.trim();
    if (!trimmed) {
      this.errorMessage.set('O nome do campeonato é de preenchimento obrigatório');
      return;
    }

    if (!this.editPaisId) {
      this.errorMessage.set('A seleção de um país é obrigatória');
      return;
    }

    try {
      await this.campeonatoService.updateCampeonato(c.id, trimmed, Number(this.editPaisId));
      this.successMessage.set('Alteração com sucesso');
      this.closeEditModal();
      await this.loadData();
      setTimeout(() => this.successMessage.set(null), 3000);
    } catch (err: any) {
      let msg = err.message || 'Erro ao atualizar campeonato.';
      if (msg.includes('já existe')) {
        msg = 'Campeonato já existente na base de dados';
      }
      this.errorMessage.set(msg);
    }
  }

  openDeleteModal(campeonato: Campeonato) {
    this.campeonatoToDelete.set(campeonato);
    this.errorMessage.set(null);
    this.isDeleteModalOpen.set(true);
  }

  closeDeleteModal() {
    this.isDeleteModalOpen.set(false);
    this.campeonatoToDelete.set(null);
    this.errorMessage.set(null);
  }

  async onConfirmDelete() {
    const c = this.campeonatoToDelete();
    if (!c) return;

    this.errorMessage.set(null);
    this.successMessage.set(null);
    try {
      await this.campeonatoService.deleteCampeonato(c.id);
      this.successMessage.set('Campeonato eliminado com sucesso');
      this.closeDeleteModal();
      await this.loadData();
      setTimeout(() => this.successMessage.set(null), 3000);
    } catch (err: any) {
      let msg = err.message || 'Erro ao eliminar campeonato.';
      if (msg.includes('equipas ou jogos') || msg.includes('associado a jogos')) {
        msg = 'Não é possível apagar um campeonato associado a jogos';
      }
      this.errorMessage.set(msg);
    }
  }
}
