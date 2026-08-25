import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { EpocaService, Epoca } from '../../services/epoca.service';
import { PaisService, Pais } from '../../services/pais.service';
import { CampeonatoService, Campeonato } from '../../services/campeonato.service';
import { EquipaService, Equipa } from '../../services/equipa.service';
import { EstatisticaService } from '../../services/estatistica.service';

export type ChaveLinha6x10 = 'MTR' | 'STR' | 'MINT' | 'SINT' | 'M2P' | 'S2P';

@Component({
  selector: 'app-probabilidades',
  templateUrl: './probabilidades.component.html',
  styleUrls: ['./probabilidades.component.css'],
  standalone: true,
  imports: [CommonModule, FormsModule],
})
export class ProbabilidadesComponent implements OnInit {
  epocasDisponiveis = signal<Epoca[]>([]);
  paisesDisponiveis = signal<Pais[]>([]);
  campeonatosDisponiveis = signal<Campeonato[]>([]);
  equipasDisponiveis = signal<Equipa[]>([]);

  selectedEpocaId = signal<number | null>(null);
  selectedPaisId = signal<number | null>(null);
  selectedCampeonatoId = signal<number | null>(null);
  selectedEquipaCasaId = signal<number | null>(null);
  selectedEquipaForaId = signal<number | null>(null);

  selectedComparacaoPeriodo = signal<'TR' | 'INT' | '2P'>('TR');

  isLoading = signal<boolean>(false);
  isAnalyzing = signal<boolean>(false);
  errorMessage = signal<string>('');
  mensagemAnalise = signal<string>('');
  dadosEstatisticos = signal<any | null>(null);
  dadosMercado = signal<any | null>(null);

  readonly DKL_THRESHOLD = 0.03;
  indicesGolos = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

  linhas6x10: Array<{ key: ChaveLinha6x10; label: string; desc: string }> = [
    { key: 'MTR', label: 'MTR', desc: 'Golos marcados tempo Regulamentar' },
    { key: 'STR', label: 'STR', desc: 'Golos sofridos tempo Regulamentar' },
    { key: 'MINT', label: 'MINT', desc: 'Golos marcados Intervalo' },
    { key: 'SINT', label: 'SINT', desc: 'Golos sofridos intervalo' },
    { key: 'M2P', label: 'M2P', desc: 'Golos marcados segunda parte' },
    { key: 'S2P', label: 'S2P', desc: 'Golos sofridos segunda parte' },
  ];

  // Computados para estados desativados (disabled)
  isPaisDisabled = computed(() => this.selectedEpocaId() === null);
  isCampDisabled = computed(() => this.selectedPaisId() === null);
  isEquipaCasaDisabled = computed(() => this.selectedCampeonatoId() === null);
  isEquipaForaDisabled = computed(() => this.selectedEquipaCasaId() === null);

  // Computados para filtragem dinâmica
  campeonatosFiltrados = computed(() => {
    const paisId = this.selectedPaisId();
    if (!paisId) return [];
    return this.campeonatosDisponiveis().filter((c) => c.pais_id === Number(paisId));
  });

  equipasFiltradas = computed(() => {
    const campId = this.selectedCampeonatoId();
    if (!campId) return [];
    return this.equipasDisponiveis().filter(
      (e) => e.campeonato_id === Number(campId) && e.ativo !== false,
    );
  });

  equipasForaDisponiveis = computed(() => {
    const casaId = this.selectedEquipaCasaId();
    return this.equipasFiltradas().filter((e) => e.id !== casaId);
  });

  temErroEquipasIguais = computed(() => {
    const casaId = this.selectedEquipaCasaId();
    const foraId = this.selectedEquipaForaId();
    return casaId !== null && foraId !== null && casaId === foraId;
  });

  formularioValido = computed(() => {
    return (
      this.selectedEpocaId() !== null &&
      this.selectedPaisId() !== null &&
      this.selectedCampeonatoId() !== null &&
      this.selectedEquipaCasaId() !== null &&
      this.selectedEquipaForaId() !== null &&
      !this.temErroEquipasIguais()
    );
  });

  nomeEquipaCasa = computed(() => {
    const casa = this.equipasDisponiveis().find((e) => e.id === this.selectedEquipaCasaId());
    return casa ? casa.equipa.toUpperCase() : 'EQUIPA CASA';
  });

  nomeEquipaFora = computed(() => {
    const fora = this.equipasDisponiveis().find((e) => e.id === this.selectedEquipaForaId());
    return fora ? fora.equipa.toUpperCase() : 'EQUIPA FORA';
  });

  constructor(
    private epocaService: EpocaService,
    private paisService: PaisService,
    private campeonatoService: CampeonatoService,
    private equipaService: EquipaService,
    private estatisticaService: EstatisticaService,
  ) {}

  async ngOnInit(): Promise<void> {
    await this.carregarDados();
  }

  async carregarDados(): Promise<void> {
    this.isLoading.set(true);
    try {
      const [epocas, paises, campeonatos, equipas] = await Promise.all([
        this.epocaService.getEpocas(),
        this.paisService.getPaises(),
        this.campeonatoService.getCampeonatos(),
        this.equipaService.getEquipas(),
      ]);

      this.epocasDisponiveis.set(epocas);
      this.paisesDisponiveis.set(paises);
      this.campeonatosDisponiveis.set(campeonatos);
      this.equipasDisponiveis.set(equipas);
    } catch (err: any) {
      this.errorMessage.set(err.message || 'Erro ao carregar opções para análise.');
    } finally {
      this.isLoading.set(false);
    }
  }

  // Resets em cascata
  onEpocaChange(val: any): void {
    const id = val ? Number(val) : null;
    this.selectedEpocaId.set(id);
    this.selectedPaisId.set(null);
    this.selectedCampeonatoId.set(null);
    this.selectedEquipaCasaId.set(null);
    this.selectedEquipaForaId.set(null);
    this.mensagemAnalise.set('');
    this.dadosEstatisticos.set(null);
    this.dadosMercado.set(null);
  }

  onPaisChange(val: any): void {
    const id = val ? Number(val) : null;
    this.selectedPaisId.set(id);
    this.selectedCampeonatoId.set(null);
    this.selectedEquipaCasaId.set(null);
    this.selectedEquipaForaId.set(null);
    this.mensagemAnalise.set('');
    this.dadosEstatisticos.set(null);
    this.dadosMercado.set(null);
  }

  onCampeonatoChange(val: any): void {
    const id = val ? Number(val) : null;
    this.selectedCampeonatoId.set(id);
    this.selectedEquipaCasaId.set(null);
    this.selectedEquipaForaId.set(null);
    this.mensagemAnalise.set('');
    this.dadosEstatisticos.set(null);
    this.dadosMercado.set(null);
  }

  onEquipaCasaChange(val: any): void {
    const id = val ? Number(val) : null;
    this.selectedEquipaCasaId.set(id);
    if (this.selectedEquipaForaId() === id) {
      this.selectedEquipaForaId.set(null);
    }
    this.mensagemAnalise.set('');
    this.dadosEstatisticos.set(null);
    this.dadosMercado.set(null);
  }

  onEquipaForaChange(val: any): void {
    const id = val ? Number(val) : null;
    this.selectedEquipaForaId.set(id);
    this.mensagemAnalise.set('');
    this.dadosEstatisticos.set(null);
    this.dadosMercado.set(null);
  }

  async onSubmeterAnalise(): Promise<void> {
    if (!this.formularioValido()) return;

    const epocaId = this.selectedEpocaId()!;
    const campId = this.selectedCampeonatoId()!;
    const casaId = this.selectedEquipaCasaId()!;
    const foraId = this.selectedEquipaForaId()!;

    this.isAnalyzing.set(true);
    this.errorMessage.set('');
    this.mensagemAnalise.set(
      `Confronto selecionado: ${this.nomeEquipaCasa()} vs ${this.nomeEquipaFora()}. Análise carregada com sucesso.`,
    );
    setTimeout(() => {
      this.mensagemAnalise.set('');
    }, 10000);

    try {
      const [resGolos, resMercado] = await Promise.all([
        this.estatisticaService.getEstatisticasGolos(epocaId, campId, casaId, foraId),
        this.estatisticaService.getAnaliseMercado(epocaId, campId, casaId, foraId),
      ]);

      this.dadosEstatisticos.set(resGolos);
      this.dadosMercado.set(resMercado);
    } catch (err: any) {
      this.errorMessage.set(err.message || 'Erro ao carregar análise do confronto.');
    } finally {
      this.isAnalyzing.set(false);
    }
  }

  setComparacaoPeriodo(periodo: 'TR' | 'INT' | '2P'): void {
    this.selectedComparacaoPeriodo.set(periodo);
  }

  getSomas(
    blocoKey: 'campeonato' | 'equipa1' | 'equipa2',
    periodo: 'TR' | 'INT' | '2P',
  ): {
    marcados: number;
    sofridos: number;
  } {
    const dados = this.dadosEstatisticos();
    if (!dados || !dados[blocoKey]) {
      return { marcados: 0, sofridos: 0 };
    }

    const bloco = dados[blocoKey];
    if (bloco.somas && bloco.somas[periodo]) {
      return bloco.somas[periodo];
    }

    return { marcados: 0, sofridos: 0 };
  }

  getMatriz6x10(blocoKey: 'campeonato' | 'equipa1' | 'equipa2'): Record<ChaveLinha6x10, number[]> {
    const dados = this.dadosEstatisticos();
    if (dados && dados[blocoKey] && dados[blocoKey].matriz6x10) {
      return dados[blocoKey].matriz6x10;
    }
    return {
      MTR: Array(10).fill(0),
      STR: Array(10).fill(0),
      MINT: Array(10).fill(0),
      SINT: Array(10).fill(0),
      M2P: Array(10).fill(0),
      S2P: Array(10).fill(0),
    };
  }

  getBlocoModelo(): any {
    const m = this.dadosMercado();
    if (!m) return null;
    const p = this.selectedComparacaoPeriodo();
    return m.modelo?.[p] || m.poisson?.[p] || null;
  }

  getBlocoCasa(): any {
    const m = this.dadosMercado();
    if (!m) return null;
    const p = this.selectedComparacaoPeriodo();
    return m.equipa1?.[p] || m.equipa1_casa?.[p] || null;
  }

  getBlocoFora(): any {
    const m = this.dadosMercado();
    if (!m) return null;
    const p = this.selectedComparacaoPeriodo();
    return m.equipa2?.[p] || m.equipa2_fora?.[p] || null;
  }

  formatPct(val: number | undefined | null): string {
    if (val === undefined || val === null || isNaN(val)) return '0.00';
    return Number(val).toFixed(2);
  }

  /**
   * Calcula a Divergência KL entre duas probabilidades reais e estimadas.
   */
  calcularDivergenciaKL(pReal: number, qModelo: number): number {
    const EPSILON = 1e-15;
    const p = pReal > 1 ? pReal / 100 : pReal;
    const q = qModelo > 1 ? qModelo / 100 : qModelo;

    const pVetor = [p, 1 - p];
    const qVetor = [q, 1 - q];

    let divergencia = 0;
    for (let i = 0; i < 2; i++) {
      const pVal = pVetor[i];
      const qVal = Math.max(qVetor[i], EPSILON);
      if (pVal > 0) {
        divergencia += pVal * Math.log(pVal / qVal);
      }
    }
    return Math.max(0, divergencia);
  }

  /**
   * Retorna true se a Divergência KL ultrapassar o limiar de alerta (> 0.03).
   */
  hasDiscrepancia(poisson: number | undefined, real: number | undefined): boolean {
    if (poisson === undefined || real === undefined || isNaN(poisson) || isNaN(real)) return false;
    return this.calcularDivergenciaKL(real, poisson) > 0.03;
  }

  /**
   * Calcula a maior Divergência KL entre o modelo e as duas equipas.
   */
  getMaiorDiscrepancia(
    poisson: number | undefined,
    realCasa: number | undefined,
    realFora: number | undefined,
  ): string {
    if (poisson === undefined || isNaN(poisson)) return '0.0000';

    const dklCasa =
      realCasa !== undefined && !isNaN(realCasa)
        ? this.calcularDivergenciaKL(realCasa, poisson)
        : 0;
    const dklFora =
      realFora !== undefined && !isNaN(realFora)
        ? this.calcularDivergenciaKL(realFora, poisson)
        : 0;

    return dklCasa.toFixed(3) + " / " + dklFora.toFixed(3);
    //return Math.max(dklCasa, dklFora).toFixed(3);
  }

  calcularOdd(pct: number | undefined | null): string {
    if (!pct || pct <= 0) return '-';
    const odd = 100 / pct;
    return odd.toFixed(2);
  }

  /**
   * Calcula a Divergência de Kullback-Leibler D_KL(P || Q) para o Mercado 1X2.
   * P: Distribuição do Modelo [Casa, Empate, Fora]
   * Q: Distribuição Histórica Observada [Casa, Empate, Fora] (Média das duas equipas ou referência global)
   */
  calcularDkl1X2(p1X2: [number, number, number], q1X2: [number, number, number]): number {
    const EPSILON = 1e-6; // Previne log(0) e divisão por 0

    // Converte percentagens (0-100) para probabilidades (0-1) e normaliza
    const normalizar = (arr: [number, number, number]): [number, number, number] => {
      const soma = arr.reduce((acc, v) => acc + (v || 0), 0) || 1;
      return arr.map(v => Math.max((v || 0) / soma, EPSILON)) as [number, number, number];
    };

    const P = normalizar(p1X2);
    const Q = normalizar(q1X2);

    let dkl = 0;
    for (let i = 0; i < 3; i++) {
      dkl += P[i] * Math.log(P[i] / Q[i]);
    }

    return Math.max(0, dkl);
  }

  /**
   * Obtém o vetor [Casa, Empate, Fora] a partir de um bloco de dados
   */
  getVetor1X2(bloco: any): [number, number, number] {
    if (!bloco?.mercado1X2) return [0, 0, 0];
    return [
      bloco.mercado1X2.vitoria_casa?.pct ?? 0,
      bloco.mercado1X2.empate?.pct ?? 0,
      bloco.mercado1X2.vitoria_fora?.pct ?? 0
    ];
  }

  /**
   * Retorna o DKL do mercado 1X2 atual comparando o Modelo com a média Casa/Fora
   */
  getDkl1X2Atual(): number {
    const p = this.getVetor1X2(this.getBlocoModelo());
    const qCasa = this.getVetor1X2(this.getBlocoCasa());
    const qFora = this.getVetor1X2(this.getBlocoFora());

    // Distribuição de referência Q = média simples entre histórico de Casa e Fora
    const qMedia: [number, number, number] = [
      (qCasa[0] + qFora[2]) / 2,
      (qCasa[1] + qFora[1]) / 2,
      (qCasa[2] + qFora[0]) / 2
    ];

    return this.calcularDkl1X2(p, qMedia);
  }

  temDiscrepanciaDkl1X2(): boolean {
    return this.getDkl1X2Atual() > this.DKL_THRESHOLD;
  }

  formatDkl(val: number): string {
    if (isNaN(val)) return '0.000';
    return val.toFixed(3);
  }
}
