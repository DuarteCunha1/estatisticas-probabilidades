import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { CreateJogoPayload, Jogo, JogoService } from '../../services/jogo.service';
import { Epoca, EpocaService } from '../../services/epoca.service';
import { Pais, PaisService } from '../../services/pais.service';
import { Campeonato, CampeonatoService } from '../../services/campeonato.service';
import { Equipa, EquipaService } from '../../services/equipa.service';

export interface JogoImportItem {
  data_jogo: string;
  epoca_nome: string;
  epoca_id: number | null;
  pais_nome: string;
  pais_id: number | null;
  campeonato_nome: string;
  campeonato_id: number | null;
  equipa1_nome: string;
  equipa2_nome: string;
  equipa1_id: number | null;
  equipa2_id: number | null;
  gtr1: number | null;
  gtr2: number | null;
  gint1: number | null;
  gint2: number | null;
  selecionado: boolean;
  valido: boolean;
  motivoInvalido?: string;
}

@Component({
  selector: 'app-jogos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './jogos.component.html',
  styleUrls: ['./jogos.component.css'],
})
export class JogosComponent implements OnInit {
  authService = inject(AuthService);
  jogoService = inject(JogoService);
  epocaService = inject(EpocaService);
  paisService = inject(PaisService);
  campeonatoService = inject(CampeonatoService);
  equipaService = inject(EquipaService);
  router = inject(Router);

  jogos = signal<Jogo[]>([]);
  epocasDisponiveis = signal<Epoca[]>([]);
  paisesDisponiveis = signal<Pais[]>([]);
  campeonatosDisponiveis = signal<Campeonato[]>([]);
  equipasDisponiveis = signal<Equipa[]>([]);

  // Filtros da tabela principal
  filtroEpocaId: number | null = null;
  filtroPaisId: number | null = null;
  filtroCampeonatoId: number | null = null;

  isLoading = signal<boolean>(false);
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);

  // Modais
  isCreateModalOpen = signal<boolean>(false);
  isEditModalOpen = signal<boolean>(false);
  isDeleteModalOpen = signal<boolean>(false);
  isImportModalOpen = signal<boolean>(false);

  // Campos de Criação
  createEpocaId: number | null = null;
  createPaisId: number | null = null;
  createCampeonatoId: number | null = null;
  createEquipa1Id: number | null = null;
  createEquipa2Id: number | null = null;
  createDataJogo: string = '';
  createGtr1: number | null = null;
  createGtr2: number | null = null;
  createGint1: number | null = null;
  createGint2: number | null = null;

  // Equipas filtradas dinamicamente para o formulário de criação/edição
  equipasFiltradasForm = signal<Equipa[]>([]);
  campeonatosFiltradosForm = signal<Campeonato[]>([]);

  // Campos de Edição
  jogoToEdit = signal<Jogo | null>(null);
  editEpocaId: number | null = null;
  editPaisId: number | null = null;
  editCampeonatoId: number | null = null;
  editEquipa1Id: number | null = null;
  editEquipa2Id: number | null = null;
  editDataJogo: string = '';
  editGtr1: number | null = null;
  editGtr2: number | null = null;
  editGint1: number | null = null;
  editGint2: number | null = null;

  // Remoção
  jogoToDelete = signal<Jogo | null>(null);

  // Importação do Clipboard
  importEpocaId: number | null = null;
  importPaisId: number | null = null;
  importCampeonatoId: number | null = null;
  textoManualImport = '';
  clipboardError = signal<string | null>(null);
  isImporting = signal<boolean>(false);
  jogosImportar = signal<JogoImportItem[]>([]);

  ngOnInit() {
    this.loadData();
  }

  async loadData() {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    try {
      const [jogosData, epocasData, paisesData, campeonatosData, equipasData] = await Promise.all([
        this.jogoService.getJogos(),
        this.epocaService.getEpocas(),
        this.paisService.getPaises(),
        this.campeonatoService.getCampeonatos(),
        this.equipaService.getEquipas(),
      ]);

      this.jogos.set(jogosData);
      this.epocasDisponiveis.set(epocasData);
      this.paisesDisponiveis.set(paisesData);
      this.campeonatosDisponiveis.set(campeonatosData);
      this.equipasDisponiveis.set(equipasData);
      this.campeonatosFiltradosForm.set(campeonatosData);
    } catch (err: any) {
      this.errorMessage.set(err.message || 'Erro ao carregar dados dos jogos.');
    } finally {
      this.isLoading.set(false);
    }
  }

  // --- Filtros Dinâmicos do Formulário de Criação/Edição ---

  onPaisChange(paisId: number | null, isEdit = false) {
    if (!paisId) {
      this.campeonatosFiltradosForm.set(this.campeonatosDisponiveis());
    } else {
      const pId = Number(paisId);
      const filtered = this.campeonatosDisponiveis().filter((c) => c.pais_id === pId);
      this.campeonatosFiltradosForm.set(filtered);
    }

    if (!isEdit) {
      if (
        this.createCampeonatoId &&
        !this.campeonatosFiltradosForm().some((c) => c.id === Number(this.createCampeonatoId))
      ) {
        this.createCampeonatoId = null;
        this.onCampeonatoChange(null, false);
      }
    }
  }

  onCampeonatoChange(campeonatoId: number | null, isEdit = false) {
    if (!campeonatoId) {
      this.equipasFiltradasForm.set([]);
      if (!isEdit) {
        this.createEquipa1Id = null;
        this.createEquipa2Id = null;
      } else {
        this.editEquipa1Id = null;
        this.editEquipa2Id = null;
      }
      return;
    }

    const cId = Number(campeonatoId);
    const champ = this.campeonatosDisponiveis().find((c) => c.id === cId);
    if (champ) {
      if (!isEdit) {
        this.createPaisId = champ.pais_id;
      } else {
        this.editPaisId = champ.pais_id;
      }
    }

    // Filtrar apenas equipas do campeonato selecionado
    const equipasDoCamp = this.equipasDisponiveis().filter((e) => e.campeonato_id === cId);
    this.equipasFiltradasForm.set(equipasDoCamp);

    if (!isEdit) {
      if (
        this.createEquipa1Id &&
        !equipasDoCamp.some((e) => e.id === Number(this.createEquipa1Id))
      ) {
        this.createEquipa1Id = null;
      }
      if (
        this.createEquipa2Id &&
        !equipasDoCamp.some((e) => e.id === Number(this.createEquipa2Id))
      ) {
        this.createEquipa2Id = null;
      }
    } else {
      if (this.editEquipa1Id && !equipasDoCamp.some((e) => e.id === Number(this.editEquipa1Id))) {
        this.editEquipa1Id = null;
      }
      if (this.editEquipa2Id && !equipasDoCamp.some((e) => e.id === Number(this.editEquipa2Id))) {
        this.editEquipa2Id = null;
      }
    }
  }

  openCreateModal() {
    this.createEpocaId = null;
    this.createPaisId = null;
    this.createCampeonatoId = null;
    this.createEquipa1Id = null;
    this.createEquipa2Id = null;
    this.createDataJogo = '';
    this.createGtr1 = null;
    this.createGtr2 = null;
    this.createGint1 = null;
    this.createGint2 = null;
    this.equipasFiltradasForm.set([]);
    this.campeonatosFiltradosForm.set(this.campeonatosDisponiveis());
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

    // Validações dos campos obrigatórios
    if (
      !this.createEpocaId ||
      !this.createPaisId ||
      !this.createCampeonatoId ||
      !this.createEquipa1Id ||
      !this.createEquipa2Id ||
      !this.createDataJogo
    ) {
      this.errorMessage.set('Todos os campos de seleção e data são de preenchimento obrigatório');
      return;
    }

    // Validação de Equipas Distintas (US 1.5)
    if (Number(this.createEquipa1Id) === Number(this.createEquipa2Id)) {
      this.errorMessage.set('A equipa da casa não pode ser a mesma que a equipa de fora');
      return;
    }

    // Obrigatoriedade de Golos (US 1.5)
    if (
      this.createGtr1 === null ||
      this.createGtr1 === undefined ||
      this.createGtr2 === null ||
      this.createGtr2 === undefined ||
      this.createGint1 === null ||
      this.createGint1 === undefined ||
      this.createGint2 === null ||
      this.createGint2 === undefined
    ) {
      this.errorMessage.set(
        'É obrigatória a inserção de golos no Tempo Regulamentar e ao Intervalo',
      );
      return;
    }

    const gtr1 = Number(this.createGtr1);
    const gtr2 = Number(this.createGtr2);
    const gint1 = Number(this.createGint1);
    const gint2 = Number(this.createGint2);

    if (
      isNaN(gtr1) ||
      isNaN(gtr2) ||
      isNaN(gint1) ||
      isNaN(gint2) ||
      gtr1 < 0 ||
      gtr2 < 0 ||
      gint1 < 0 ||
      gint2 < 0
    ) {
      this.errorMessage.set(
        'Os golos devem ser valores numéricos válidos e maiores ou iguais a zero',
      );
      return;
    }

    if (gint1 > gtr1 || gint2 > gtr2) {
      this.errorMessage.set(
        'Os golos ao intervalo não podem ser superiores aos golos no tempo regulamentar',
      );
      return;
    }

    const payload: CreateJogoPayload = {
      epoca_id: Number(this.createEpocaId),
      pais_id: Number(this.createPaisId),
      campeonato_id: Number(this.createCampeonatoId),
      equipa1_id: Number(this.createEquipa1Id),
      equipa2_id: Number(this.createEquipa2Id),
      data_jogo: this.createDataJogo,
      gtr1,
      gtr2,
      gint1,
      gint2,
    };

    try {
      await this.jogoService.createJogo(payload);
      this.successMessage.set('Jogo registado com sucesso');
      this.closeCreateModal();
      await this.loadData();
      setTimeout(() => this.successMessage.set(null), 4000);
    } catch (err: any) {
      let msg = err.message || 'Erro ao registar jogo.';
      if (msg.includes('já existe')) {
        msg = 'Já existe um jogo registado para esta data, campeonato e equipas';
      }
      this.errorMessage.set(msg);
    }
  }

  openEditModal(jogo: Jogo) {
    this.jogoToEdit.set(jogo);
    this.editEpocaId = jogo.epoca_id;
    this.editPaisId = jogo.pais_id;
    this.editCampeonatoId = jogo.campeonato_id;
    this.onCampeonatoChange(jogo.campeonato_id, true);
    this.editEquipa1Id = jogo.equipa1_id;
    this.editEquipa2Id = jogo.equipa2_id;
    this.editDataJogo = jogo.data_jogo;
    this.editGtr1 = jogo.gtr1;
    this.editGtr2 = jogo.gtr2;
    this.editGint1 = jogo.gint1;
    this.editGint2 = jogo.gint2;
    this.errorMessage.set(null);
    this.isEditModalOpen.set(true);
  }

  closeEditModal() {
    this.isEditModalOpen.set(false);
    this.jogoToEdit.set(null);
    this.errorMessage.set(null);
  }

  async onEditSubmit() {
    const jg = this.jogoToEdit();
    if (!jg) return;

    this.errorMessage.set(null);
    this.successMessage.set(null);

    if (
      !this.editEpocaId ||
      !this.editPaisId ||
      !this.editCampeonatoId ||
      !this.editEquipa1Id ||
      !this.editEquipa2Id ||
      !this.editDataJogo
    ) {
      this.errorMessage.set('Todos os campos de seleção e data são de preenchimento obrigatório');
      return;
    }

    if (Number(this.editEquipa1Id) === Number(this.editEquipa2Id)) {
      this.errorMessage.set('A equipa da casa não pode ser a mesma que a equipa de fora');
      return;
    }

    if (
      this.editGtr1 === null ||
      this.editGtr1 === undefined ||
      this.editGtr2 === null ||
      this.editGtr2 === undefined ||
      this.editGint1 === null ||
      this.editGint1 === undefined ||
      this.editGint2 === null ||
      this.editGint2 === undefined
    ) {
      this.errorMessage.set(
        'É obrigatória a inserção de golos no Tempo Regulamentar e ao Intervalo',
      );
      return;
    }

    const gtr1 = Number(this.editGtr1);
    const gtr2 = Number(this.editGtr2);
    const gint1 = Number(this.editGint1);
    const gint2 = Number(this.editGint2);

    if (
      isNaN(gtr1) ||
      isNaN(gtr2) ||
      isNaN(gint1) ||
      isNaN(gint2) ||
      gtr1 < 0 ||
      gtr2 < 0 ||
      gint1 < 0 ||
      gint2 < 0
    ) {
      this.errorMessage.set(
        'Os golos devem ser valores numéricos válidos e maiores ou iguais a zero',
      );
      return;
    }

    if (gint1 > gtr1 || gint2 > gtr2) {
      this.errorMessage.set(
        'Os golos ao intervalo não podem ser superiores aos golos no tempo regulamentar',
      );
      return;
    }

    const payload: CreateJogoPayload = {
      epoca_id: Number(this.editEpocaId),
      pais_id: Number(this.editPaisId),
      campeonato_id: Number(this.editCampeonatoId),
      equipa1_id: Number(this.editEquipa1Id),
      equipa2_id: Number(this.editEquipa2Id),
      data_jogo: this.editDataJogo,
      gtr1,
      gtr2,
      gint1,
      gint2,
    };

    try {
      await this.jogoService.updateJogo(jg.id, payload);
      this.successMessage.set('Jogo atualizado com sucesso');
      this.closeEditModal();
      await this.loadData();
      setTimeout(() => this.successMessage.set(null), 4000);
    } catch (err: any) {
      this.errorMessage.set(err.message || 'Erro ao atualizar jogo.');
    }
  }

  openDeleteModal(jogo: Jogo) {
    this.jogoToDelete.set(jogo);
    this.errorMessage.set(null);
    this.isDeleteModalOpen.set(true);
  }

  closeDeleteModal() {
    this.isDeleteModalOpen.set(false);
    this.jogoToDelete.set(null);
    this.errorMessage.set(null);
  }

  async onConfirmDelete() {
    const jg = this.jogoToDelete();
    if (!jg) return;

    this.errorMessage.set(null);
    this.successMessage.set(null);

    try {
      await this.jogoService.deleteJogo(jg.id);
      this.successMessage.set('Jogo eliminado com sucesso');
      this.closeDeleteModal();
      await this.loadData();
      setTimeout(() => this.successMessage.set(null), 4000);
    } catch (err: any) {
      this.errorMessage.set(err.message || 'Erro ao eliminar jogo.');
    }
  }

  // --- Funcionalidades da Área de Transferência (Clipboard Import) ---

  async openImportModal() {
    this.importEpocaId = null;
    this.importPaisId = null;
    this.importCampeonatoId = null;
    this.textoManualImport = '';
    this.jogosImportar.set([]);
    this.clipboardError.set(null);
    this.isImportModalOpen.set(true);

    await this.lerClipboard();
  }

  closeImportModal() {
    this.isImportModalOpen.set(false);
    this.clipboardError.set(null);
  }

  async lerClipboard() {
    this.clipboardError.set(null);
    try {
      if (
        typeof navigator === 'undefined' ||
        !navigator.clipboard ||
        !navigator.clipboard.readText
      ) {
        this.clipboardError.set(
          'Não foi possível ler a área de transferência automaticamente. Pode colar o texto na caixa abaixo.',
        );
        return;
      }
      const texto = await navigator.clipboard.readText();
      if (!texto || !texto.trim()) {
        this.clipboardError.set('A área de transferência está vazia.');
        return;
      }
      this.textoManualImport = texto;
      this.processarTexto(texto);
    } catch {
      this.clipboardError.set(
        'Não foi possível ler a área de transferência automaticamente. Pode colar o texto na caixa abaixo.',
      );
    }
  }

  onTextoManualChange() {
    this.processarTexto(this.textoManualImport);
  }

  onImportEpocaChange() {
    this.processarTexto(this.textoManualImport);
  }

  onImportPaisChange() {
    this.processarTexto(this.textoManualImport);
  }

  onImportCampeonatoChange() {
    if (this.importCampeonatoId) {
      const cId = Number(this.importCampeonatoId);
      const champ = this.campeonatosDisponiveis().find((c) => c.id === cId);
      if (champ) {
        this.importPaisId = champ.pais_id;
      }
    }
    this.processarTexto(this.textoManualImport);
  }

  formatarDataExibicao(dataStr: string | null | undefined): string {
    if (!dataStr) return 'N/D';
    const str = dataStr.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
      const parts = str.split('-');
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return str;
  }

  normalizarData(dataStr: string): string | null {
    if (!dataStr) return null;
    let str = dataStr.trim();

    // Remover prefixos de dias da semana (ex: Wed, Wed,, Qua, Quarta, etc.)
    str = str
      .replace(
        /^(mon|tue|wed|thu|fri|sat|sun|seg|ter|qua|qui|sex|sab|sáb|dom|monday|tuesday|wednesday|thursday|friday|saturday|sunday|quarta|quinta|sexta|sábado|sabado|domingo)[,.\s]+/i,
        '',
      )
      .trim();

    // 1. Formato YYYY-MM-DD ou YYYY/MM/DD
    if (/^\d{4}[-/]\d{1,2}[-/]\d{1,2}$/.test(str)) {
      const parts = str.split(/[-/]/);
      return `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
    }

    // 2. Formato DD-MM-YYYY ou DD/MM/YYYY
    if (/^\d{1,2}[-/]\d{1,2}[-/]\d{4}$/.test(str)) {
      const parts = str.split(/[-/]/);
      return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
    }

    // 3. Formatos como "28 Jan", "28 Jan 2026", "28/Jan/2026", "28 Jan."
    const mesMap: Record<string, string> = {
      jan: '01',
      fev: '02',
      feb: '02',
      mar: '03',
      abr: '04',
      apr: '04',
      mai: '05',
      may: '05',
      jun: '06',
      jul: '07',
      ago: '08',
      aug: '08',
      set: '09',
      sep: '09',
      out: '10',
      oct: '10',
      nov: '11',
      dez: '12',
      dec: '12',
    };

    const matchTexto = str.match(/^(\d{1,2})[\s/.-]+([a-zA-Z]{3,4})\.?(?:[\s/.-]+(\d{4}))?$/);
    if (matchTexto) {
      const dia = matchTexto[1].padStart(2, '0');
      const mesAbrev = matchTexto[2].toLowerCase();
      const ano = matchTexto[3] || new Date().getFullYear().toString();
      const mesNum = mesMap[mesAbrev];
      if (mesNum) {
        return `${ano}-${mesNum}-${dia}`;
      }
    }

    return null;
  }

  extrairPlacard(str: string): { n1: number; n2: number; isInt: boolean } | null {
    if (!str) return null;
    const strTrim = str.trim();
    const isInt = /^\s*\([\d\s:\-]+\)\s*$/.test(strTrim);
    const limpo = strTrim.replace(/[()]/g, '').trim();
    const match = limpo.match(/^(\d+)\s*[:\-]\s*(\d+)$/);
    if (match) {
      return {
        n1: parseInt(match[1], 10),
        n2: parseInt(match[2], 10),
        isInt,
      };
    }
    return null;
  }

  processarTexto(texto: string) {
    if (!texto || !texto.trim()) {
      this.jogosImportar.set([]);
      return;
    }

    const defaultEpocaId = this.importEpocaId ? Number(this.importEpocaId) : null;
    const defaultPaisId = this.importPaisId ? Number(this.importPaisId) : null;
    const defaultChampId = this.importCampeonatoId ? Number(this.importCampeonatoId) : null;

    const linhas = texto
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    const items: JogoImportItem[] = linhas.map((linha) => {
      // Separação por tabulação, vírgula ou ponto e vírgula
      const partes = linha.split(/[\t;,]+/).map((p) => p.trim());

      let data_jogo = '';
      let epocaStr = '';
      let paisStr = '';
      let campStr = '';
      let eq1Str = '';
      let eq2Str = '';
      let gtr1: number | null = null;
      let gtr2: number | null = null;
      let gint1: number | null = null;
      let gint2: number | null = null;

      // 1. Suporta 10 colunas com golos individuais: Data, Época, País, Campeonato, Equipa1, Equipa2, gtr1, gtr2, gint1, gint2
      if (partes.length >= 10) {
        data_jogo = this.normalizarData(partes[0]) || partes[0];
        epocaStr = partes[1];
        paisStr = partes[2];
        campStr = partes[3];
        eq1Str = partes[4];
        eq2Str = partes[5];
        gtr1 = parseInt(partes[6], 10);
        gtr2 = parseInt(partes[7], 10);
        gint1 = parseInt(partes[8], 10);
        gint2 = parseInt(partes[9], 10);
      } else if (partes.length >= 8 && this.extrairPlacard(partes[5])) {
        // Formato 8 colunas: Data, Época, País, Campeonato, Equipa1, TR, Equipa2, INT
        data_jogo = this.normalizarData(partes[0]) || partes[0];
        epocaStr = partes[1];
        paisStr = partes[2];
        campStr = partes[3];
        eq1Str = partes[4];
        const plTR = this.extrairPlacard(partes[5]);
        eq2Str = partes[6];
        const plINT = partes[7] ? this.extrairPlacard(partes[7]) : null;
        if (plTR) {
          gtr1 = plTR.n1;
          gtr2 = plTR.n2;
        }
        if (plINT) {
          gint1 = plINT.n1;
          gint2 = plINT.n2;
        }
      } else if (
        partes.length >= 8 &&
        (this.extrairPlacard(partes[6]) || this.extrairPlacard(partes[7]))
      ) {
        // Formato 8 colunas: Data, Época, País, Campeonato, Equipa1, Equipa2, TR, INT
        data_jogo = this.normalizarData(partes[0]) || partes[0];
        epocaStr = partes[1];
        paisStr = partes[2];
        campStr = partes[3];
        eq1Str = partes[4];
        eq2Str = partes[5];
        const pl1 = this.extrairPlacard(partes[6]);
        const pl2 = this.extrairPlacard(partes[7]);
        if (pl1) {
          if (pl1.isInt) {
            gint1 = pl1.n1;
            gint2 = pl1.n2;
          } else {
            gtr1 = pl1.n1;
            gtr2 = pl1.n2;
          }
        }
        if (pl2) {
          if (pl2.isInt || gtr1 !== null) {
            gint1 = pl2.n1;
            gint2 = pl2.n2;
          } else {
            gtr1 = pl2.n1;
            gtr2 = pl2.n2;
          }
        }
      } else if (partes.length >= 7 && !this.extrairPlacard(partes[2])) {
        // Suporta 7 colunas: Data, Equipa1, Equipa2, gtr1, gtr2, gint1, gint2
        data_jogo = this.normalizarData(partes[0]) || partes[0];
        eq1Str = partes[1];
        eq2Str = partes[2];
        gtr1 = parseInt(partes[3], 10);
        gtr2 = parseInt(partes[4], 10);
        gint1 = parseInt(partes[5], 10);
        gint2 = parseInt(partes[6], 10);
      } else if (partes.length >= 4 && this.extrairPlacard(partes[2])) {
        // Formato intercalado: Data, Equipa1, TR (ex: 2-1), Equipa2, INT (ex: (1-0))
        data_jogo = this.normalizarData(partes[0]) || partes[0];
        eq1Str = partes[1];
        const plTR = this.extrairPlacard(partes[2]);
        eq2Str = partes[3];
        const plINT = partes[4] ? this.extrairPlacard(partes[4]) : null;
        if (plTR) {
          if (plTR.isInt) {
            gint1 = plTR.n1;
            gint2 = plTR.n2;
          } else {
            gtr1 = plTR.n1;
            gtr2 = plTR.n2;
          }
        }
        if (plINT) {
          if (plINT.isInt || gtr1 !== null) {
            gint1 = plINT.n1;
            gint2 = plINT.n2;
          } else {
            gtr1 = plINT.n1;
            gtr2 = plINT.n2;
          }
        }
      } else if (
        partes.length >= 4 &&
        (this.extrairPlacard(partes[3]) || (partes[4] && this.extrairPlacard(partes[4])))
      ) {
        // Formato final: Data, Equipa1, Equipa2, TR, INT
        data_jogo = this.normalizarData(partes[0]) || partes[0];
        eq1Str = partes[1];
        eq2Str = partes[2];
        const pl1 = this.extrairPlacard(partes[3]);
        const pl2 = partes[4] ? this.extrairPlacard(partes[4]) : null;
        if (pl1) {
          if (pl1.isInt) {
            gint1 = pl1.n1;
            gint2 = pl1.n2;
          } else {
            gtr1 = pl1.n1;
            gtr2 = pl1.n2;
          }
        }
        if (pl2) {
          if (pl2.isInt || gtr1 !== null) {
            gint1 = pl2.n1;
            gint2 = pl2.n2;
          } else {
            gtr1 = pl2.n1;
            gtr2 = pl2.n2;
          }
        }
      } else if (partes.length >= 2) {
        eq1Str = partes[0];
        eq2Str = partes[1];
      }

      // 1. Resolução da Época
      let epocaObj = epocaStr
        ? this.epocasDisponiveis().find(
            (e) =>
              e.epoca.trim().toLowerCase() === epocaStr.toLowerCase() || e.id === Number(epocaStr),
          )
        : null;
      if (!epocaObj && defaultEpocaId) {
        epocaObj = this.epocasDisponiveis().find((e) => e.id === defaultEpocaId) || null;
      }

      // 2. Resolução do País
      let paisObj = paisStr
        ? this.paisesDisponiveis().find(
            (p) =>
              p.pais.trim().toLowerCase() === paisStr.toLowerCase() || p.id === Number(paisStr),
          )
        : null;
      if (!paisObj && defaultPaisId) {
        paisObj = this.paisesDisponiveis().find((p) => p.id === defaultPaisId) || null;
      }

      // 3. Resolução do Campeonato
      let campObj = campStr
        ? this.campeonatosDisponiveis().find((c) => {
            const match =
              c.campeonato.trim().toLowerCase() === campStr.toLowerCase() ||
              c.id === Number(campStr);
            return paisObj ? match && c.pais_id === paisObj.id : match;
          })
        : null;
      if (!campObj && defaultChampId) {
        campObj = this.campeonatosDisponiveis().find((c) => c.id === defaultChampId) || null;
      }

      if (campObj && !paisObj) {
        paisObj = this.paisesDisponiveis().find((p) => p.id === campObj!.pais_id) || null;
      }

      // 4. Resolução das Equipas no Campeonato
      const equipasDoCamp = campObj
        ? this.equipasDisponiveis().filter((e) => e.campeonato_id === campObj!.id)
        : this.equipasDisponiveis();

      const eq1Obj = equipasDoCamp.find(
        (e) => e.equipa.trim().toLowerCase() === eq1Str.toLowerCase(),
      );
      const eq2Obj = equipasDoCamp.find(
        (e) => e.equipa.trim().toLowerCase() === eq2Str.toLowerCase(),
      );

      let valido = true;
      let motivoInvalido = '';

      if (!/^\d{4}-\d{2}-\d{2}$/.test(data_jogo)) {
        valido = false;
        motivoInvalido = 'Data do jogo em falta ou em formato inválido (deve ser YYYY-MM-DD).';
      } else if (!epocaObj) {
        valido = false;
        motivoInvalido = `Época "${epocaStr || 'N/D'}" não encontrada.`;
      } else if (!paisObj) {
        valido = false;
        motivoInvalido = `País "${paisStr || 'N/D'}" não encontrado.`;
      } else if (!campObj) {
        valido = false;
        motivoInvalido = `Campeonato "${campStr || 'N/D'}" não encontrado.`;
      } else if (!eq1Obj) {
        valido = false;
        motivoInvalido = `Equipa da casa "${eq1Str}" não encontrada no campeonato.`;
      } else if (!eq2Obj) {
        valido = false;
        motivoInvalido = `Equipa visitante "${eq2Str}" não encontrada no campeonato.`;
      } else if (eq1Obj.id === eq2Obj.id) {
        valido = false;
        motivoInvalido = 'A equipa da casa não pode ser a mesma que a equipa de fora.';
      } else if (
        gtr1 === null ||
        isNaN(gtr1) ||
        gtr2 === null ||
        isNaN(gtr2) ||
        gint1 === null ||
        isNaN(gint1) ||
        gint2 === null ||
        isNaN(gint2)
      ) {
        valido = false;
        motivoInvalido = 'Golos em falta ou em formato inválido.';
      } else if (gint1 > gtr1 || gint2 > gtr2) {
        valido = false;
        motivoInvalido = 'Golos ao intervalo superiores aos golos no tempo regulamentar.';
      }

      return {
        data_jogo,
        epoca_nome: epocaObj ? epocaObj.epoca : epocaStr,
        epoca_id: epocaObj ? epocaObj.id : null,
        pais_nome: paisObj ? paisObj.pais : paisStr,
        pais_id: paisObj ? paisObj.id : null,
        campeonato_nome: campObj ? campObj.campeonato : campStr,
        campeonato_id: campObj ? campObj.id : null,
        equipa1_nome: eq1Obj ? eq1Obj.equipa : eq1Str,
        equipa1_id: eq1Obj ? eq1Obj.id : null,
        equipa2_nome: eq2Obj ? eq2Obj.equipa : eq2Str,
        equipa2_id: eq2Obj ? eq2Obj.id : null,
        gtr1,
        gtr2,
        gint1,
        gint2,
        selecionado: valido,
        valido,
        motivoInvalido,
      };
    });

    this.jogosImportar.set(items);
  }

  toggleTodasImport(selecionar: boolean) {
    const atualizadas = this.jogosImportar().map((item) => ({
      ...item,
      selecionado: item.valido ? selecionar : false,
    }));
    this.jogosImportar.set(atualizadas);
  }

  totalSelecionadosImport(): number {
    return this.jogosImportar().filter((item) => item.selecionado && item.valido).length;
  }

  async onConfirmImport() {
    this.clipboardError.set(null);

    const selecionados = this.jogosImportar().filter((item) => item.selecionado && item.valido);

    if (selecionados.length === 0) {
      this.clipboardError.set('Nenhum jogo válido selecionado para importação.');
      return;
    }

    this.isImporting.set(true);
    let sucessoCount = 0;
    const erros: string[] = [];

    for (const item of selecionados) {
      try {
        await this.jogoService.createJogo({
          epoca_id: item.epoca_id!,
          pais_id: item.pais_id!,
          campeonato_id: item.campeonato_id!,
          equipa1_id: item.equipa1_id!,
          equipa2_id: item.equipa2_id!,
          data_jogo: item.data_jogo,
          gtr1: item.gtr1!,
          gtr2: item.gtr2!,
          gint1: item.gint1!,
          gint2: item.gint2!,
        });
        sucessoCount++;
      } catch (err: any) {
        erros.push(`${item.equipa1_nome} vs ${item.equipa2_nome}: ${err.message}`);
      }
    }

    this.isImporting.set(false);

    if (sucessoCount > 0) {
      this.successMessage.set(
        `${sucessoCount} jogo${sucessoCount > 1 ? 's' : ''} registado${sucessoCount > 1 ? 's' : ''} com sucesso!`,
      );
      this.closeImportModal();
      await this.loadData();
      setTimeout(() => this.successMessage.set(null), 4000);
    }

    if (erros.length > 0) {
      this.clipboardError.set(`Avisos durante a importação:\n${erros.join('\n')}`);
    }
  }

  // Visualização e Filtros
  get jogosFiltrados(): Jogo[] {
    return this.jogos().filter((j) => {
      if (this.filtroEpocaId && j.epoca_id !== Number(this.filtroEpocaId)) return false;
      if (this.filtroPaisId && j.pais_id !== Number(this.filtroPaisId)) return false;
      if (this.filtroCampeonatoId && j.campeonato_id !== Number(this.filtroCampeonatoId))
        return false;
      return true;
    });
  }

  getCampeonatoNomeFormatado(c: Campeonato): string {
    return c.campeonato;
  }
}
