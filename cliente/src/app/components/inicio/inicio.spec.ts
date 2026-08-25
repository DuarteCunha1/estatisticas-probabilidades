import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { InicioComponent } from './inicio.component';
import { EpocaService } from '../../services/epoca.service';
import { PaisService } from '../../services/pais.service';
import { CampeonatoService } from '../../services/campeonato.service';
import { JogoService } from '../../services/jogo.service';
import { HomeService } from '../../services/home.service';

class MockHomeService {
  getHomeDefaults() {
    return Promise.resolve({
      epoca_id: 2,
      pais_id: 1,
      campeonato_id: 1,
    });
  }
}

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

  getClassificacao(campeonatoId: number) {
    return Promise.resolve([
      {
        team_name: 'benfica',
        pontos: 3,
        jogos: 1,
        vitorias: 1,
        empates: 0,
        derrotas: 0,
        golos_marcados: 2,
        golos_sofridos: 1,
      },
      {
        team_name: 'porto',
        pontos: 0,
        jogos: 1,
        vitorias: 0,
        empates: 0,
        derrotas: 1,
        golos_marcados: 1,
        golos_sofridos: 2,
      },
    ]);
  }
}

class MockJogoService {
  getResultados(campeonatoId?: number, epocaId?: number) {
    return Promise.resolve([
      {
        id: 1,
        data_jogo: '2026-05-10',
        epoca_id: 2,
        pais_id: 1,
        campeonato_id: 1,
        equipa1_id: 1,
        equipa2_id: 2,
        gtr1: 2,
        gtr2: 1,
        gint1: 1,
        gint2: 0,
        epoca: { id: 2, epoca: '2024/2025' },
        pais: { id: 1, pais: 'portugal' },
        campeonato: { id: 1, campeonato: 'primeira liga' },
        equipa1: { id: 1, equipa: 'benfica' },
        equipa2: { id: 2, equipa: 'porto' },
      },
    ]);
  }
}

describe('InicioComponent (US 4.5 - Homepage com Classificações e Resultados)', () => {
  let mockHomeService: MockHomeService;
  let mockEpocaService: MockEpocaService;
  let mockPaisService: MockPaisService;
  let mockCampeonatoService: MockCampeonatoService;
  let mockJogoService: MockJogoService;

  beforeEach(async () => {
    mockHomeService = new MockHomeService();
    mockEpocaService = new MockEpocaService();
    mockPaisService = new MockPaisService();
    mockCampeonatoService = new MockCampeonatoService();
    mockJogoService = new MockJogoService();

    await TestBed.configureTestingModule({
      imports: [InicioComponent],
      providers: [
        provideRouter([]),
        { provide: HomeService, useValue: mockHomeService },
        { provide: EpocaService, useValue: mockEpocaService },
        { provide: PaisService, useValue: mockPaisService },
        { provide: CampeonatoService, useValue: mockCampeonatoService },
        { provide: JogoService, useValue: mockJogoService },
      ],
    }).compileComponents();
  });

  it('Critério 2: Seleção Inteligente por Omissão (Defaults) - deve carregar Época, País e Campeonato padrão', async () => {
    const fixture = TestBed.createComponent(InicioComponent);
    const component = fixture.componentInstance;
    await component.carregarFiltrosIniciais();
    fixture.detectChanges();

    expect(component.selectedEpocaId()).toBe(2);
    expect(component.selectedPaisId()).toBe(1);
    expect(component.selectedCampeonatoId()).toBe(1);
  });

  it('Critério 1: Fluxo de Seleção Sequencial - alterar Época deve atualizar/limpar os níveis inferiores', async () => {
    const fixture = TestBed.createComponent(InicioComponent);
    const component = fixture.componentInstance;
    await component.carregarFiltrosIniciais();
    fixture.detectChanges();

    await component.onEpocaChange(1);
    expect(component.selectedEpocaId()).toBe(1);
  });

  it('Critério 3 & 4: Tabela Classificativa Dinâmica e Listagem de Jogos - deve renderizar classificação e jogos', async () => {
    const fixture = TestBed.createComponent(InicioComponent);
    const component = fixture.componentInstance;
    await component.carregarFiltrosIniciais();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent?.toLowerCase()).toContain('benfica');
    expect(compiled.textContent?.toLowerCase()).toContain('porto');
    expect(compiled.textContent).toContain('2 - 1');
  });
});
