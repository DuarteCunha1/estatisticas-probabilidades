import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { vi } from 'vitest';
import { CampeonatosComponent } from './campeonatos.component';
import { AuthService } from '../../services/auth.service';
import { CampeonatoService } from '../../services/campeonato.service';
import { PaisService } from '../../services/pais.service';

class MockAuthService {
  userId = signal<number | null>(1);
  userName = signal<string>('Admin Principal');
  userRole = signal<string>('ADMIN');
}

class MockPaisService {
  private mockPaises = [
    { id: 2, pais: 'espanha' },
    { id: 3, pais: 'italia' },
    { id: 1, pais: 'portugal' },
  ];

  getPaises() {
    return Promise.resolve([...this.mockPaises]);
  }
}

class MockCampeonatoService {
  private mockCampeonatos = [
    { id: 1, campeonato: 'segunda liga', pais_id: 1, pais: { id: 1, pais: 'portugal' } },
    { id: 2, campeonato: 'serie a', pais_id: 3, pais: { id: 3, pais: 'italia' } },
  ];

  getCampeonatos() {
    return Promise.resolve([...this.mockCampeonatos]);
  }

  createCampeonato(nome: string, paisId: number) {
    if (nome.toLowerCase().trim() === 'serie a') {
      return Promise.reject(new Error('Campeonato já existente'));
    }
    const novo = {
      id: 3,
      campeonato: nome.toLowerCase().trim(),
      pais_id: paisId,
      pais: { id: paisId, pais: 'portugal' },
    };
    this.mockCampeonatos.push(novo);
    return Promise.resolve(novo);
  }

  updateCampeonato(id: number, nome: string, paisId: number) {
    const c = this.mockCampeonatos.find((item) => item.id === id);
    if (c) {
      c.campeonato = nome.toLowerCase().trim();
      c.pais_id = paisId;
    }
    return Promise.resolve(c);
  }

  deleteCampeonato(id: number) {
    if (id === 99) {
      return Promise.reject(new Error('Não é possível apagar um campeonato associado a jogos'));
    }
    this.mockCampeonatos = this.mockCampeonatos.filter((item) => item.id !== id);
    return Promise.resolve({ message: 'Campeonato eliminado com sucesso' });
  }
}

describe('CampeonatosComponent (Teste de Integração Frontend - US 1.3)', () => {
  let mockAuthService: MockAuthService;
  let mockPaisService: MockPaisService;
  let mockCampeonatoService: MockCampeonatoService;

  beforeEach(async () => {
    mockAuthService = new MockAuthService();
    mockPaisService = new MockPaisService();
    mockCampeonatoService = new MockCampeonatoService();

    await TestBed.configureTestingModule({
      imports: [CampeonatosComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: mockAuthService },
        { provide: PaisService, useValue: mockPaisService },
        { provide: CampeonatoService, useValue: mockCampeonatoService },
      ],
    }).compileComponents();
  });

  it('Critério 3 & 4: deve exibir a tabela com colunas "País" e "Campeonato" e carregar países no dropdown dinamicamente', async () => {
    const fixture = TestBed.createComponent(CampeonatosComponent);
    const component = fixture.componentInstance;
    await component.loadData();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('segunda liga');
    expect(compiled.textContent).toContain('serie a');
    expect(compiled.textContent).toContain('portugal');
    expect(compiled.textContent).toContain('italia');

    component.openCreateModal();
    fixture.detectChanges();

    expect(component.paisesDisponiveis().length).toBe(3);
    // Ordenados por ordem alfabética
    expect(component.paisesDisponiveis()[0].pais).toBe('espanha');
    expect(component.paisesDisponiveis()[1].pais).toBe('italia');
    expect(component.paisesDisponiveis()[2].pais).toBe('portugal');
  });

  it('Critério 1: deve impedir a gravação se nenhum país for selecionado', async () => {
    const fixture = TestBed.createComponent(CampeonatosComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const component = fixture.componentInstance;
    component.openCreateModal();
    component.createCampeonatoStr = 'LaLiga';
    component.createPaisId = null;
    await component.onCreateSubmit();
    fixture.detectChanges();

    expect(component.errorMessage()).toBe('A seleção de um país é obrigatória');
  });

  it('Critério 2: deve criar um campeonato com sucesso e exibir mensagem "Campeonato criado com sucesso"', async () => {
    const createSpy = vi.spyOn(mockCampeonatoService, 'createCampeonato');

    const fixture = TestBed.createComponent(CampeonatosComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const component = fixture.componentInstance;
    component.openCreateModal();
    component.createCampeonatoStr = 'Segunda Liga';
    component.createPaisId = 1;
    await component.onCreateSubmit();
    fixture.detectChanges();

    expect(createSpy).toHaveBeenCalledWith('Segunda Liga', 1);
    expect(component.successMessage()).toBe('Campeonato criado com sucesso');
  });

  it('Critério 2 (duplicado): deve exibir erro se o campeonato já existir na base de dados', async () => {
    const fixture = TestBed.createComponent(CampeonatosComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const component = fixture.componentInstance;
    component.openCreateModal();
    component.createCampeonatoStr = 'Serie A';
    component.createPaisId = 3;
    await component.onCreateSubmit();
    fixture.detectChanges();

    expect(component.errorMessage()).toBe('Campeonato já existente na base de dados');
  });

  it('Critério 5: deve atualizar a associação de país/campeonato e exibir "Alteração com sucesso"', async () => {
    const updateSpy = vi.spyOn(mockCampeonatoService, 'updateCampeonato');

    const fixture = TestBed.createComponent(CampeonatosComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const component = fixture.componentInstance;
    component.openEditModal({ id: 1, campeonato: 'segunda liga', pais_id: 1 });
    component.editCampeonatoStr = 'Segunda Liga';
    component.editPaisId = 2; // Alterando país para Espanha (ID 2)
    await component.onEditSubmit();
    fixture.detectChanges();

    expect(updateSpy).toHaveBeenCalledWith(1, 'Segunda Liga', 2);
    expect(component.successMessage()).toBe('Alteração com sucesso');
  });

  it('Critério 6: deve eliminar um campeonato sem jogos e exibir "Campeonato eliminado com sucesso"', async () => {
    const deleteSpy = vi.spyOn(mockCampeonatoService, 'deleteCampeonato');

    const fixture = TestBed.createComponent(CampeonatosComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const component = fixture.componentInstance;
    component.openDeleteModal({ id: 1, campeonato: 'segunda liga', pais_id: 1 });
    await component.onConfirmDelete();
    fixture.detectChanges();

    expect(deleteSpy).toHaveBeenCalledWith(1);
    expect(component.successMessage()).toBe('Campeonato eliminado com sucesso');
  });

  it('Critério 7: deve bloquear a eliminação de um campeonato com jogos e exibir o aviso correto', async () => {
    const fixture = TestBed.createComponent(CampeonatosComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const component = fixture.componentInstance;
    component.openDeleteModal({ id: 99, campeonato: 'premier league', pais_id: 1 });
    await component.onConfirmDelete();
    fixture.detectChanges();

    expect(component.errorMessage()).toBe('Não é possível apagar um campeonato associado a jogos');
  });
});
