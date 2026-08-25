import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { vi } from 'vitest';
import { JogosComponent } from './jogos.component';
import { AuthService } from '../../services/auth.service';
import { JogoService, CreateJogoPayload } from '../../services/jogo.service';
import { EpocaService } from '../../services/epoca.service';
import { PaisService } from '../../services/pais.service';
import { CampeonatoService } from '../../services/campeonato.service';
import { EquipaService } from '../../services/equipa.service';

class MockAuthService {
  userId = signal<number | null>(1);
  userName = signal<string>('Admin Principal');
  userRole = signal<string>('ADMIN');
}

class MockEpocaService {
  getEpocas() {
    return Promise.resolve([
      { id: 1, epoca: '2024/2025' },
      { id: 2, epoca: '2025/2026' },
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
      { id: 1, campeonato: 'primeira liga', pais_id: 1, pais: { id: 1, pais: 'portugal' } },
      { id: 2, campeonato: 'laliga', pais_id: 2, pais: { id: 2, pais: 'espanha' } },
    ]);
  }
}

class MockEquipaService {
  getEquipas() {
    return Promise.resolve([
      { id: 1, equipa: 'benfica', campeonato_id: 1 },
      { id: 2, equipa: 'porto', campeonato_id: 1 },
      { id: 3, equipa: 'sporting', campeonato_id: 1 },
      { id: 4, equipa: 'real madrid', campeonato_id: 2 },
      { id: 5, equipa: 'barcelona', campeonato_id: 2 },
    ]);
  }
}

class MockJogoService {
  private mockJogos = [
    {
      id: 1,
      data_jogo: '2026-04-20',
      epoca_id: 1,
      pais_id: 1,
      campeonato_id: 1,
      equipa1_id: 1,
      equipa2_id: 2,
      gtr1: 2,
      gtr2: 1,
      gint1: 1,
      gint2: 0,
      epoca: { id: 1, epoca: '2024/2025' },
      pais: { id: 1, pais: 'portugal' },
      campeonato: { id: 1, campeonato: 'primeira liga' },
      equipa1: { id: 1, equipa: 'benfica' },
      equipa2: { id: 2, equipa: 'porto' },
    },
  ];

  getJogos() {
    return Promise.resolve([...this.mockJogos]);
  }

  createJogo(payload: CreateJogoPayload) {
    if (payload.equipa1_id === payload.equipa2_id) {
      return Promise.reject(
        new Error('A equipa da casa não pode ser a mesma que a equipa de fora'),
      );
    }

    const novo = {
      id: this.mockJogos.length + 1,
      ...payload,
      epoca: { id: payload.epoca_id, epoca: '2024/2025' },
      pais: { id: payload.pais_id, pais: 'portugal' },
      campeonato: { id: payload.campeonato_id, campeonato: 'primeira liga' },
      equipa1: { id: payload.equipa1_id, equipa: 'benfica' },
      equipa2: { id: payload.equipa2_id, equipa: 'porto' },
    };
    this.mockJogos.push(novo);
    return Promise.resolve(novo);
  }

  updateJogo(id: number, payload: CreateJogoPayload) {
    const jg = this.mockJogos.find((j) => j.id === id);
    if (jg) {
      Object.assign(jg, payload);
    }
    return Promise.resolve(jg);
  }

  deleteJogo(id: number) {
    this.mockJogos = this.mockJogos.filter((j) => j.id !== id);
    return Promise.resolve({ message: 'Jogo eliminado com sucesso' });
  }
}

describe('JogosComponent (Teste de Integração Frontend - US 1.5)', () => {
  let mockAuthService: MockAuthService;
  let mockJogoService: MockJogoService;
  let mockEpocaService: MockEpocaService;
  let mockPaisService: MockPaisService;
  let mockCampeonatoService: MockCampeonatoService;
  let mockEquipaService: MockEquipaService;

  beforeEach(async () => {
    mockAuthService = new MockAuthService();
    mockJogoService = new MockJogoService();
    mockEpocaService = new MockEpocaService();
    mockPaisService = new MockPaisService();
    mockCampeonatoService = new MockCampeonatoService();
    mockEquipaService = new MockEquipaService();

    await TestBed.configureTestingModule({
      imports: [JogosComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: mockAuthService },
        { provide: JogoService, useValue: mockJogoService },
        { provide: EpocaService, useValue: mockEpocaService },
        { provide: PaisService, useValue: mockPaisService },
        { provide: CampeonatoService, useValue: mockCampeonatoService },
        { provide: EquipaService, useValue: mockEquipaService },
      ],
    }).compileComponents();
  });

  it('Critério 1 & Tabela: deve carregar e exibir a lista de jogos registados', async () => {
    const fixture = TestBed.createComponent(JogosComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();
    await component.loadData();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const content = compiled.textContent?.toLowerCase() || '';
    expect(content).toContain('20/04/2026');
    expect(content).toContain('benfica');
    expect(content).toContain('porto');
    expect(content).toContain('2 - 1');
  });

  it('Critério 2: Filtro Dinâmico de Equipas - ao selecionar um Campeonato, deve filtrar apenas equipas desse campeonato', async () => {
    const fixture = TestBed.createComponent(JogosComponent);
    const component = fixture.componentInstance;
    await component.loadData();
    fixture.detectChanges();

    component.openCreateModal();
    // Seleciona Campeonato 1 (Primeira Liga)
    component.onCampeonatoChange(1, false);

    const equipasFiltradas = component.equipasFiltradasForm();
    expect(equipasFiltradas.length).toBe(3);
    expect(equipasFiltradas.map((e) => e.equipa)).toEqual(['benfica', 'porto', 'sporting']);
    expect(equipasFiltradas.some((e) => e.equipa === 'real madrid')).toBe(false);

    // Mudar para Campeonato 2 (LaLiga)
    component.onCampeonatoChange(2, false);
    const equipasFiltradasLaliga = component.equipasFiltradasForm();
    expect(equipasFiltradasLaliga.length).toBe(2);
    expect(equipasFiltradasLaliga.map((e) => e.equipa)).toEqual(['real madrid', 'barcelona']);
  });

  it('Critério 3: Validação de Equipas Distintas - deve impedir gravação se Equipa Casa == Equipa Fora com a mensagem exata', async () => {
    const fixture = TestBed.createComponent(JogosComponent);
    const component = fixture.componentInstance;
    await component.loadData();
    fixture.detectChanges();

    component.openCreateModal();
    component.createEpocaId = 1;
    component.createPaisId = 1;
    component.createCampeonatoId = 1;
    component.createDataJogo = '2026-05-10';
    component.createEquipa1Id = 1; // Benfica
    component.createEquipa2Id = 1; // Benfica (mesma)
    component.createGtr1 = 1;
    component.createGtr2 = 0;
    component.createGint1 = 0;
    component.createGint2 = 0;

    await component.onCreateSubmit();
    fixture.detectChanges();

    expect(component.errorMessage()).toBe(
      'A equipa da casa não pode ser a mesma que a equipa de fora',
    );
  });

  it('Critério 4: Obrigatoriedade de Marcadores (Golos) - deve validar que golos TR e INT são numéricos e não nulos', async () => {
    const fixture = TestBed.createComponent(JogosComponent);
    const component = fixture.componentInstance;
    await component.loadData();
    fixture.detectChanges();

    component.openCreateModal();
    component.createEpocaId = 1;
    component.createPaisId = 1;
    component.createCampeonatoId = 1;
    component.createDataJogo = '2026-05-10';
    component.createEquipa1Id = 1;
    component.createEquipa2Id = 2;
    component.createGtr1 = null; // em falta!

    await component.onCreateSubmit();
    fixture.detectChanges();

    expect(component.errorMessage()).toBe(
      'É obrigatória a inserção de golos no Tempo Regulamentar e ao Intervalo',
    );
  });

  it('Critério 6: Mensagem de Sucesso - deve registar jogo válido e exibir "Jogo registado com sucesso"', async () => {
    const createSpy = vi.spyOn(mockJogoService, 'createJogo');

    const fixture = TestBed.createComponent(JogosComponent);
    const component = fixture.componentInstance;
    await component.loadData();
    fixture.detectChanges();

    component.openCreateModal();
    component.createEpocaId = 1;
    component.createPaisId = 1;
    component.createCampeonatoId = 1;
    component.createDataJogo = '2026-05-10';
    component.createEquipa1Id = 1;
    component.createEquipa2Id = 2;
    component.createGtr1 = 3;
    component.createGtr2 = 1;
    component.createGint1 = 1;
    component.createGint2 = 0;

    await component.onCreateSubmit();
    fixture.detectChanges();

    expect(createSpy).toHaveBeenCalledWith({
      epoca_id: 1,
      pais_id: 1,
      campeonato_id: 1,
      equipa1_id: 1,
      equipa2_id: 2,
      data_jogo: '2026-05-10',
      gtr1: 3,
      gtr2: 1,
      gint1: 1,
      gint2: 0,
    });
    expect(component.successMessage()).toBe('Jogo registado com sucesso');
  });

  it('Critério 7: Múltiplos jogos a registar via clipboard - deve processar texto colado e importar jogos', async () => {
    const createSpy = vi.spyOn(mockJogoService, 'createJogo');

    const fixture = TestBed.createComponent(JogosComponent);
    const component = fixture.componentInstance;
    await component.loadData();
    fixture.detectChanges();

    component.openImportModal();
    component.importEpocaId = 1;
    component.importPaisId = 1;
    component.importCampeonatoId = 1;

    // Simula colagem de texto com 2 jogos (10 colunas: Data, Época, País, Campeonato, Equipa1, Equipa2, gtr1, gtr2, gint1, gint2)
    const textoColado = `2026-05-12 ; 2024/2025 ; Portugal ; Primeira Liga ; Benfica ; Porto ; 2 ; 0 ; 1 ; 0\n2026-05-13 ; 2024/2025 ; Portugal ; Primeira Liga ; Porto ; Sporting ; 1 ; 1 ; 0 ; 0`;
    component.textoManualImport = textoColado;
    component.processarTexto(textoColado);

    expect(component.totalSelecionadosImport()).toBe(2);

    await component.onConfirmImport();
    fixture.detectChanges();

    expect(createSpy).toHaveBeenCalledTimes(2);
    expect(component.successMessage()).toBe('2 jogos registados com sucesso!');
  });

  it('deve processar formato de resultado com dois pontos ("2:1")', async () => {
    const fixture = TestBed.createComponent(JogosComponent);
    const component = fixture.componentInstance;
    await component.loadData();

    component.openImportModal();

    const textoColado = `28/01/2026 ; 2024/2025 ; Portugal ; Primeira Liga ; Benfica ; Porto ; 2:1 ; 1:0`;
    component.textoManualImport = textoColado;
    component.processarTexto(textoColado);

    const jogos = component.jogosImportar();
    expect(jogos.length).toBe(1);
    expect(jogos[0].valido).toBe(true);
    expect(jogos[0].gtr1).toBe(2);
    expect(jogos[0].gtr2).toBe(1);
    expect(jogos[0].gint1).toBe(1);
    expect(jogos[0].gint2).toBe(0);
  });

  it('deve identificar "2-2" como TR e "(1-0)" com parênteses como INT', async () => {
    const fixture = TestBed.createComponent(JogosComponent);
    const component = fixture.componentInstance;
    await component.loadData();

    component.openImportModal();

    const textoColado = `28/01/2026 ; 2024/2025 ; Portugal ; Primeira Liga ; Benfica ; Porto ; 2-2 ; (1-0)`;
    component.textoManualImport = textoColado;
    component.processarTexto(textoColado);

    const jogos = component.jogosImportar();
    expect(jogos.length).toBe(1);
    expect(jogos[0].valido).toBe(true);
    expect(jogos[0].gtr1).toBe(2);
    expect(jogos[0].gtr2).toBe(2);
    expect(jogos[0].gint1).toBe(1);
    expect(jogos[0].gint2).toBe(0);
  });

  it('deve processar formato intercalado "Data ; Equipa1 ; TR ; Equipa2 ; INT"', async () => {
    const fixture = TestBed.createComponent(JogosComponent);
    const component = fixture.componentInstance;
    await component.loadData();

    component.openImportModal();

    const textoColado = `Wed 28 Jan ; 2024/2025 ; Portugal ; Primeira Liga ; Benfica ; 2-1 ; Porto ; (1-0)`;
    component.textoManualImport = textoColado;
    component.processarTexto(textoColado);

    const jogos = component.jogosImportar();
    expect(jogos.length).toBe(1);
    expect(jogos[0].valido).toBe(true);
    expect(jogos[0].equipa1_nome.toLowerCase()).toBe('benfica');
    expect(jogos[0].equipa2_nome.toLowerCase()).toBe('porto');
    expect(jogos[0].gtr1).toBe(2);
    expect(jogos[0].gtr2).toBe(1);
    expect(jogos[0].gint1).toBe(1);
    expect(jogos[0].gint2).toBe(0);
  });
});
