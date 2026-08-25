import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { EpocaService, Epoca } from '../../services/epoca.service';
import { PaisService, Pais } from '../../services/pais.service';
import {
  CampeonatoService,
  Campeonato,
  ClassificacaoItem,
} from '../../services/campeonato.service';
import { JogoService, Jogo } from '../../services/jogo.service';
import { HomeService } from '../../services/home.service';

@Component({
  selector: 'app-inicio',
  templateUrl: './inicio.component.html',
  styleUrls: ['./inicio.component.css'],
  standalone: true,
  imports: [CommonModule, FormsModule],
})
export class InicioComponent implements OnInit {
  epocasDisponiveis = signal<Epoca[]>([]);
  paisesDisponiveis = signal<Pais[]>([]);
  campeonatosDisponiveis = signal<Campeonato[]>([]);

  selectedEpocaId = signal<number | null>(null);
  selectedPaisId = signal<number | null>(null);
  selectedCampeonatoId = signal<number | null>(null);

  classificacao = signal<ClassificacaoItem[]>([]);
  resultados = signal<Jogo[]>([]);

  isLoadingClassificacao = signal<boolean>(false);
  isLoadingResultados = signal<boolean>(false);
  errorMessage = signal<string>('');

  // Países filtrados/disponíveis
  paisesFiltrados = computed(() => {
    return this.paisesDisponiveis();
  });

  // Campeonatos filtrados pelo País selecionado
  campeonatosFiltrados = computed(() => {
    const paisId = this.selectedPaisId();
    if (!paisId) return this.campeonatosDisponiveis();
    return this.campeonatosDisponiveis().filter((c) => c.pais_id === Number(paisId));
  });

  constructor(
    private epocaService: EpocaService,
    private paisService: PaisService,
    private campeonatoService: CampeonatoService,
    private jogoService: JogoService,
    private homeService: HomeService,
  ) {}

  private isInitialized = false;

  async ngOnInit(): Promise<void> {
    await this.carregarFiltrosIniciais();
  }

  async carregarFiltrosIniciais(): Promise<void> {
    if (this.isInitialized) return;
    this.isInitialized = true;

    try {
      const [epocas, paises, campeonatos] = await Promise.all([
        this.epocaService.getEpocas(),
        this.paisService.getPaises(),
        this.campeonatoService.getCampeonatos(),
      ]);

      this.epocasDisponiveis.set(epocas);
      this.paisesDisponiveis.set(paises);
      this.campeonatosDisponiveis.set(campeonatos);

      // Obter os defaults da API da Homepage (US 4.5 - Critério 2)
      try {
        const defaults = await this.homeService.getHomeDefaults();
        if (this.selectedEpocaId() === null && defaults.epoca_id) {
          this.selectedEpocaId.set(defaults.epoca_id);
        }
        if (this.selectedPaisId() === null && defaults.pais_id) {
          this.selectedPaisId.set(defaults.pais_id);
        }
        if (this.selectedCampeonatoId() === null && defaults.campeonato_id) {
          this.selectedCampeonatoId.set(defaults.campeonato_id);
        }
      } catch {
        // Fallbacks se o endpoint falhar
        if (this.selectedEpocaId() === null && epocas.length > 0) {
          this.selectedEpocaId.set(epocas[0].id);
        }
        if (this.selectedPaisId() === null && paises.length > 0) {
          this.selectedPaisId.set(paises[0].id);
        }
        if (this.selectedCampeonatoId() === null && campeonatos.length > 0) {
          this.selectedCampeonatoId.set(campeonatos[0].id);
        }
      }

      await this.carregarDados();
    } catch (err: any) {
      this.errorMessage.set(err.message || 'Erro ao carregar dados da Homepage.');
    }
  }

  // Fluxo de Seleção Sequencial: Época -> País -> Campeonato
  async onEpocaChange(epocaId: number | null): Promise<void> {
    this.selectedEpocaId.set(epocaId ? Number(epocaId) : null);
    await this.carregarDados();
  }

  async onPaisChange(paisId: number | null): Promise<void> {
    const pId = paisId ? Number(paisId) : null;
    this.selectedPaisId.set(pId);

    // Atualizar/Limpar os níveis inferiores (Campeonato)
    const camps = this.campeonatosFiltrados();
    if (camps.length > 0) {
      this.selectedCampeonatoId.set(camps[0].id);
    } else {
      this.selectedCampeonatoId.set(null);
    }

    await this.carregarDados();
  }

  async onCampeonatoChange(campId: number | null): Promise<void> {
    this.selectedCampeonatoId.set(campId ? Number(campId) : null);
    await this.carregarDados();
  }

  async carregarDados(): Promise<void> {
    const campId = this.selectedCampeonatoId();
    const epocaId = this.selectedEpocaId();

    if (!campId) {
      this.classificacao.set([]);
      this.resultados.set([]);
      return;
    }

    // Carregar Tabela Classificativa Dinâmica
    this.isLoadingClassificacao.set(true);
    try {
      const dataClassificacao = await this.campeonatoService.getClassificacao(campId);
      this.classificacao.set(dataClassificacao);
    } catch {
      this.classificacao.set([]);
    } finally {
      this.isLoadingClassificacao.set(false);
    }

    // Carregar Listagem de Jogos Realizados
    this.isLoadingResultados.set(true);
    try {
      const dataResultados = await this.jogoService.getResultados(campId, epocaId || undefined);
      this.resultados.set(dataResultados);
    } catch {
      this.resultados.set([]);
    } finally {
      this.isLoadingResultados.set(false);
    }
  }

  formatarDataExibicao(dataIso: string | undefined): string {
    if (!dataIso) return '';
    const cleanDate = dataIso.split('T')[0];
    const parts = cleanDate.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return dataIso;
  }
}
