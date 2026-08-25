import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ProbabilidadesComponent } from './probabilidades.component';
import { EpocaService } from '../../services/epoca.service';
import { PaisService } from '../../services/pais.service';
import { CampeonatoService } from '../../services/campeonato.service';
import { EquipaService } from '../../services/equipa.service';
import { EstatisticaService } from '../../services/estatistica.service';

class MockEpocaService {
  getEpocas() {
    return Promise.resolve([
      { id: 2, epoca: '2024/2025' },
      { id: 1, epoca: '2023/2024' },
    ]);
  }
}

class MockPaisService {
  getPaises() {
    return Promise.resolve([
      { id: 1, pais: 'portugal' },
      { id: 2, pais: 'espanha' },
    ]);
  }
}

class MockCampeonatoService {
  getCampeonatos() {
    return Promise.resolve([
      { id: 1, campeonato: 'primeira liga', pais_id: 1 },
      { id: 2, campeonato: 'la liga', pais_id: 2 },
    ]);
  }
}

class MockEquipaService {
  getEquipas() {
    return Promise.resolve([
      { id: 1, equipa: 'benfica', campeonato_id: 1, ativo: true },
      { id: 2, equipa: 'porto', campeonato_id: 1, ativo: true },
      { id: 3, equipa: 'sporting', campeonato_id: 1, ativo: true },
      { id: 4, equipa: 'real madrid', campeonato_id: 2, ativo: true },
    ]);
  }
}

class MockEstatisticaService {
  getEstatisticasGolos(epocaId: number, campId: number, casaId: number, foraId: number) {
    return Promise.resolve({
      campeonato: {
        TR: { marcados: 40, sofridos: 30 },
        INT: { marcados: 18, sofridos: 10 },
        '2P': { marcados: 22, sofridos: 20 },
      },
      equipa1: {
        TR: { marcados: 15, sofridos: 8 },
        INT: { marcados: 7, sofridos: 2 },
        '2P': { marcados: 8, sofridos: 6 },
      },
      equipa2: {
        TR: { marcados: 12, sofridos: 10 },
        INT: { marcados: 5, sofridos: 4 },
        '2P': { marcados: 7, sofridos: 6 },
      },
    });
  }

  getAnaliseMercado(epocaId: number, campId: number, casaId: number, foraId: number) {
    return Promise.resolve({
      campeonato: {
        TR: {
          total_jogos: 10,
          mercado1X2: {
            vitoria_casa: { qtd: 5, pct: 50 },
            empate: { qtd: 3, pct: 30 },
            vitoria_fora: { qtd: 2, pct: 20 },
          },
        },
      },
      equipa1_casa: {
        TR: {
          total_jogos: 5,
          mercado1X2: {
            vitoria_casa: { qtd: 4, pct: 80 },
            empate: { qtd: 1, pct: 20 },
            vitoria_fora: { qtd: 0, pct: 0 },
          },
          underOver: {
            o25: { qtd: 4, pct: 80 },
          },
          ambasMarcam: {
            sim: { qtd: 3, pct: 60 },
          },
        },
      },
      equipa2_fora: {
        TR: {
          total_jogos: 5,
          mercado1X2: {
            vitoria_casa: { qtd: 3, pct: 60 },
            empate: { qtd: 1, pct: 20 },
            vitoria_fora: { qtd: 1, pct: 20 },
          },
          underOver: {
            o25: { qtd: 2, pct: 40 },
          },
          ambasMarcam: {
            sim: { qtd: 2, pct: 40 },
          },
        },
      },
      modelo: {
        TR: {
          total_jogos: 100,
          mercado1X2: {
            vitoria_casa: { qtd: 0, pct: 55 }, // Discrepância com Real Casa 80% (>15%)
            empate: { qtd: 0, pct: 25 },
            vitoria_fora: { qtd: 0, pct: 20 },
          },
          underOver: {
            o25: { qtd: 0, pct: 60 },
          },
          ambasMarcam: {
            sim: { qtd: 0, pct: 55 },
          },
        },
      },
    });
  }
}

describe('ProbabilidadesComponent (US 2.1, US 2.2 e US 2.4)', () => {
  let mockEpocaService: MockEpocaService;
  let mockPaisService: MockPaisService;
  let mockCampeonatoService: MockCampeonatoService;
  let mockEquipaService: MockEquipaService;
  let mockEstatisticaService: MockEstatisticaService;

  beforeEach(async () => {
    mockEpocaService = new MockEpocaService();
    mockPaisService = new MockPaisService();
    mockCampeonatoService = new MockCampeonatoService();
    mockEquipaService = new MockEquipaService();
    mockEstatisticaService = new MockEstatisticaService();

    await TestBed.configureTestingModule({
      imports: [ProbabilidadesComponent],
      providers: [
        provideRouter([]),
        { provide: EpocaService, useValue: mockEpocaService },
        { provide: PaisService, useValue: mockPaisService },
        { provide: CampeonatoService, useValue: mockCampeonatoService },
        { provide: EquipaService, useValue: mockEquipaService },
        { provide: EstatisticaService, useValue: mockEstatisticaService },
      ],
    }).compileComponents();
  });

  it('US 2.4 - deve renderizar a Tabela de Comparação Integrada e acionar Alerta de Discrepância (>15%)', async () => {
    const fixture = TestBed.createComponent(ProbabilidadesComponent);
    const component = fixture.componentInstance;
    await component.carregarDados();

    component.onEpocaChange(2);
    component.onPaisChange(1);
    component.onCampeonatoChange(1);
    component.onEquipaCasaChange(1);
    component.onEquipaForaChange(2);

    await component.onSubmeterAnalise();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const tabelaComparacao = compiled.querySelector('#tabela-comparacao-mercado');
    expect(tabelaComparacao).not.toBeNull();

    // Validar auxiliares de acesso aos blocos de dados
    expect(component.getBlocoModelo()).not.toBeNull();
    expect(component.getBlocoCasa()).not.toBeNull();
    expect(component.getBlocoFora()).not.toBeNull();

    // Validar formatação de percentagens a 2 casas decimais
    expect(component.formatPct(50)).toBe('50.00');
    expect(component.formatPct(undefined)).toBe('0.00');

    // Validar cálculo de discrepância: Modelo 55% vs Real 80% (diferença 25% > 15%)
    expect(component.hasDiscrepancia(55, 80)).toBe(true);
    expect(component.hasDiscrepancia(55, 60)).toBe(false);

    const badgeDiscrepancia = compiled.querySelector('.badge-discrepancia');
    expect(badgeDiscrepancia).not.toBeNull();
    expect(badgeDiscrepancia?.textContent).toContain('Discrepância');
  });
});
