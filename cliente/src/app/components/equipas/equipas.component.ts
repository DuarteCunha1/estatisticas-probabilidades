import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { Equipa, EquipaService } from '../../services/equipa.service';
import { Campeonato, CampeonatoService } from '../../services/campeonato.service';

export interface EquipaImportItem {
  nome: string;
  selecionada: boolean;
  jaExiste?: boolean;
}

@Component({
  selector: 'app-equipas',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './equipas.component.html',
  styleUrls: ['./equipas.component.css'],
})
export class EquipasComponent implements OnInit {
  authService = inject(AuthService);
  equipaService = inject(EquipaService);
  campeonatoService = inject(CampeonatoService);
  router = inject(Router);

  equipas = signal<Equipa[]>([]);
  campeonatosDisponiveis = signal<Campeonato[]>([]);

  isLoading = signal<boolean>(false);
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);

  isCreateModalOpen = signal<boolean>(false);
  isEditModalOpen = signal<boolean>(false);
  isDeleteModalOpen = signal<boolean>(false);
  isImportModalOpen = signal<boolean>(false);

  createEquipaStr = '';
  createCampeonatoId: number | null = null;

  equipaToEdit = signal<Equipa | null>(null);
  editEquipaStr = '';
  editCampeonatoId: number | null = null;
  editAtivo: boolean = true;

  equipaToDelete = signal<Equipa | null>(null);

  // Importação do Clipboard
  importCampeonatoId: number | null = null;
  equipasImportar = signal<EquipaImportItem[]>([]);
  textoManualImport = '';
  clipboardError = signal<string | null>(null);
  isImporting = signal<boolean>(false);

  ngOnInit() {
    this.loadData();
  }

  async loadData() {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    try {
      const [equipasData, campeonatosData] = await Promise.all([
        this.equipaService.getEquipas(),
        this.campeonatoService.getCampeonatos(),
      ]);
      this.equipas.set(equipasData);
      this.campeonatosDisponiveis.set(campeonatosData);
    } catch (err: any) {
      this.errorMessage.set(err.message || 'Erro ao carregar equipas.');
    } finally {
      this.isLoading.set(false);
    }
  }

  openCreateModal() {
    this.createEquipaStr = '';
    this.createCampeonatoId = null;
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

    const trimmed = this.createEquipaStr.trim();
    if (!trimmed || !this.createCampeonatoId) {
      this.errorMessage.set('O nome da equipa e a seleção de um campeonato são obrigatórios');
      return;
    }

    try {
      await this.equipaService.createEquipa(trimmed, Number(this.createCampeonatoId));
      this.successMessage.set('Equipa criada com sucesso');
      this.closeCreateModal();
      await this.loadData();
      setTimeout(() => this.successMessage.set(null), 3000);
    } catch (err: any) {
      let msg = err.message || 'Erro ao criar equipa.';
      if (msg.includes('já se encontra registada') || msg.includes('já existe')) {
        msg = 'Esta equipa já se encontra registada neste campeonato';
      }
      this.errorMessage.set(msg);
    }
  }

  openEditModal(equipa: Equipa) {
    this.equipaToEdit.set(equipa);
    this.editEquipaStr = equipa.equipa;
    this.editCampeonatoId = equipa.campeonato_id;
    this.editAtivo = equipa.ativo ?? true;
    this.errorMessage.set(null);
    this.isEditModalOpen.set(true);
  }

  closeEditModal() {
    this.isEditModalOpen.set(false);
    this.equipaToEdit.set(null);
    this.errorMessage.set(null);
  }

  async onEditSubmit() {
    const eq = this.equipaToEdit();
    if (!eq) return;

    this.errorMessage.set(null);
    this.successMessage.set(null);

    const trimmed = this.editEquipaStr.trim();
    if (!trimmed || !this.editCampeonatoId) {
      this.errorMessage.set('O nome da equipa e a seleção de um campeonato são obrigatórios');
      return;
    }

    try {
      await this.equipaService.updateEquipa(
        eq.id,
        trimmed,
        Number(this.editCampeonatoId),
        this.editAtivo,
      );
      this.successMessage.set('Dados da equipa atualizados com sucesso');
      this.closeEditModal();
      await this.loadData();
      setTimeout(() => this.successMessage.set(null), 3000);
    } catch (err: any) {
      let msg = err.message || 'Erro ao atualizar equipa.';
      if (msg.includes('já se encontra registada') || msg.includes('já existe')) {
        msg = 'Esta equipa já se encontra registada neste campeonato';
      }
      this.errorMessage.set(msg);
    }
  }

  openDeleteModal(equipa: Equipa) {
    this.equipaToDelete.set(equipa);
    this.errorMessage.set(null);
    this.isDeleteModalOpen.set(true);
  }

  closeDeleteModal() {
    this.isDeleteModalOpen.set(false);
    this.equipaToDelete.set(null);
    this.errorMessage.set(null);
  }

  async onConfirmDelete() {
    const eq = this.equipaToDelete();
    if (!eq) return;

    this.errorMessage.set(null);
    this.successMessage.set(null);
    try {
      await this.equipaService.deleteEquipa(eq.id);
      this.successMessage.set('Equipa eliminada com sucesso');
      this.closeDeleteModal();
      await this.loadData();
      setTimeout(() => this.successMessage.set(null), 3000);
    } catch (err: any) {
      let msg = err.message || 'Erro ao eliminar equipa.';
      if (msg.includes('possui jogos') || msg.includes('jogos associados')) {
        msg = 'Não é possível eliminar uma equipa que já possui jogos associados';
      }
      this.errorMessage.set(msg);
    }
  }

  // --- Funcionalidades da Área de Transferência (Clipboard) ---

  async openImportModal() {
    this.importCampeonatoId = null;
    this.equipasImportar.set([]);
    this.textoManualImport = '';
    this.clipboardError.set(null);
    this.isImportModalOpen.set(true);

    // Tenta ler automaticamente a área de transferência ao abrir a modal
    await this.lerClipboard();
  }

  closeImportModal() {
    this.isImportModalOpen.set(false);
    this.clipboardError.set(null);
  }

  async lerClipboard() {
    this.clipboardError.set(null);
    try {
      if (!navigator.clipboard || !navigator.clipboard.readText) {
        throw new Error('A API Clipboard não é suportada por este navegador.');
      }
      const texto = await navigator.clipboard.readText();
      if (!texto || !texto.trim()) {
        this.clipboardError.set('A área de transferência está vazia.');
        return;
      }
      this.textoManualImport = texto;
      this.processarTexto(texto);
    } catch (err: any) {
      console.warn('Erro ao aceder à área de transferência:', err);
      this.clipboardError.set(
        'Não foi possível ler a área de transferência automaticamente. Pode colar o texto na caixa abaixo.',
      );
    }
  }

  processarTexto(texto: string) {
    if (!texto || !texto.trim()) {
      this.equipasImportar.set([]);
      return;
    }

    // Separa por linhas, vírgulas, tabulações ou ponto-e-vírgula
    const linhas = texto
      .split(/[\r\n,;\t]+/)
      .map((linha) => linha.trim())
      .filter((linha) => linha.length > 0);

    // Remove duplicados no texto colado mantendo a ordem
    const nomesUnicos = Array.from(new Set(linhas));

    const items: EquipaImportItem[] = nomesUnicos.map((nome) => {
      return {
        nome,
        selecionada: true,
        jaExiste: this.verificarSeExiste(nome),
      };
    });

    this.equipasImportar.set(items);
  }

  onTextoManualChange() {
    this.processarTexto(this.textoManualImport);
  }

  onCampeonatoImportChange() {
    // Recalcula o estado 'jaExiste' se o campeonato mudar
    const atualizadas = this.equipasImportar().map((item) => ({
      ...item,
      jaExiste: this.verificarSeExiste(item.nome),
    }));
    this.equipasImportar.set(atualizadas);
  }

  verificarSeExiste(nomeEquipa: string): boolean {
    if (!this.importCampeonatoId) return false;
    const nomeNorm = nomeEquipa.trim().toLowerCase();
    const champId = Number(this.importCampeonatoId);

    return this.equipas().some(
      (eq) => eq.campeonato_id === champId && eq.equipa.trim().toLowerCase() === nomeNorm,
    );
  }

  toggleTodas(selecionar: boolean) {
    const atualizadas = this.equipasImportar().map((item) => ({
      ...item,
      selecionada: selecionar,
    }));
    this.equipasImportar.set(atualizadas);
  }

  totalSelecionadas(): number {
    return this.equipasImportar().filter((item) => item.selecionada && item.nome.trim().length > 0)
      .length;
  }

  async onConfirmImport() {
    this.clipboardError.set(null);

    if (!this.importCampeonatoId) {
      this.clipboardError.set('É obrigatório selecionar um campeonato.');
      return;
    }

    const selecionadas = this.equipasImportar().filter(
      (item) => item.selecionada && item.nome.trim().length > 0,
    );

    if (selecionadas.length === 0) {
      this.clipboardError.set('Nenhuma equipa selecionada para importação.');
      return;
    }

    this.isImporting.set(true);
    let sucessoCount = 0;
    let erros: string[] = [];

    const champId = Number(this.importCampeonatoId);

    for (const item of selecionadas) {
      const nomeLimpo = item.nome.trim();
      try {
        await this.equipaService.createEquipa(nomeLimpo, champId);
        sucessoCount++;
      } catch (err: any) {
        let msg = err.message || `Erro ao criar ${nomeLimpo}`;
        if (msg.includes('já se encontra registada') || msg.includes('já existe')) {
          msg = `"${nomeLimpo}" já se encontra registada neste campeonato.`;
        }
        erros.push(msg);
      }
    }

    this.isImporting.set(false);

    if (sucessoCount > 0) {
      this.successMessage.set(
        `${sucessoCount} equipa${sucessoCount > 1 ? 's' : ''} importada${sucessoCount > 1 ? 's' : ''} com sucesso!`,
      );
      this.closeImportModal();
      await this.loadData();
      setTimeout(() => this.successMessage.set(null), 4000);
    }

    if (erros.length > 0) {
      this.clipboardError.set(`Avisos durante a importação:\n${erros.join('\n')}`);
    }
  }

  getCampeonatoNomeFormatado(c: Campeonato): string {
    const paisNome = c.pais?.pais || '';
    return paisNome ? `${paisNome} - ${c.campeonato}` : c.campeonato;
  }
}
