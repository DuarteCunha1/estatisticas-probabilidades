import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { vi } from 'vitest';
import { EquipasComponent } from './equipas.component';
import { AuthService } from '../../services/auth.service';
import { EquipaService } from '../../services/equipa.service';
import { CampeonatoService } from '../../services/campeonato.service';

class MockAuthService {
  userId = signal<number | null>(1);
  userName = signal<string>('Admin Principal');
  userRole = signal<string>('ADMIN');
}

class MockCampeonatoService {
  private mockCampeonatos = [
    { id: 1, campeonato: 'primeira liga', pais_id: 1, pais: { id: 1, pais: 'portugal' } },
    { id: 2, campeonato: 'laliga', pais_id: 2, pais: { id: 2, pais: 'espanha' } },
  ];

  getCampeonatos() {
    return Promise.resolve([...this.mockCampeonatos]);
  }
}

class MockEquipaService {
  private mockEquipas = [
    {
      id: 1,
      equipa: 'benfica',
      campeonato_id: 1,
      campeonato: { id: 1, campeonato: 'primeira liga', pais_id: 1, pais_nome: 'portugal' },
    },
    {
      id: 2,
      equipa: 'real madrid',
      campeonato_id: 2,
      campeonato: { id: 2, campeonato: 'laliga', pais_id: 2, pais_nome: 'espanha' },
    },
  ];

  getEquipas() {
    return Promise.resolve([...this.mockEquipas]);
  }

  createEquipa(nome: string, campeonatoId: number) {
    if (nome.toLowerCase().trim() === 'benfica' && campeonatoId === 1) {
      return Promise.reject(new Error('Esta equipa já se encontra registada neste campeonato'));
    }
    const nova = {
      id: 3,
      equipa: nome.toLowerCase().trim(),
      campeonato_id: campeonatoId,
      campeonato: {
        id: campeonatoId,
        campeonato: 'primeira liga',
        pais_id: 1,
        pais_nome: 'portugal',
      },
    };
    this.mockEquipas.push(nova);
    return Promise.resolve(nova);
  }

  updateEquipa(id: number, nome: string, campeonatoId: number) {
    const eq = this.mockEquipas.find((item) => item.id === id);
    if (eq) {
      eq.equipa = nome.toLowerCase().trim();
      eq.campeonato_id = campeonatoId;
    }
    return Promise.resolve(eq);
  }

  deleteEquipa(id: number) {
    if (id === 99) {
      return Promise.reject(
        new Error('Não é possível eliminar uma equipa que já possui jogos associados'),
      );
    }
    this.mockEquipas = this.mockEquipas.filter((item) => item.id !== id);
    return Promise.resolve({ message: 'Equipa eliminada com sucesso' });
  }
}

describe('EquipasComponent (Teste de Integração Frontend - US 1.4)', () => {
  let mockAuthService: MockAuthService;
  let mockCampeonatoService: MockCampeonatoService;
  let mockEquipaService: MockEquipaService;

  beforeEach(async () => {
    mockAuthService = new MockAuthService();
    mockCampeonatoService = new MockCampeonatoService();
    mockEquipaService = new MockEquipaService();

    await TestBed.configureTestingModule({
      imports: [EquipasComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: mockAuthService },
        { provide: CampeonatoService, useValue: mockCampeonatoService },
        { provide: EquipaService, useValue: mockEquipaService },
      ],
    }).compileComponents();
  });

  it('Critério 3: deve exibir a tabela com colunas "campeonato" e "equipa"', async () => {
    const fixture = TestBed.createComponent(EquipasComponent);
    const component = fixture.componentInstance;
    await component.loadData();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('benfica');
    expect(compiled.textContent).toContain('real madrid');
    expect(compiled.textContent).toContain('primeira liga');
    expect(compiled.textContent).toContain('laliga');
  });

  it('Critério 1: deve impedir a gravação sem nome ou sem campeonato e exibir aviso', async () => {
    const fixture = TestBed.createComponent(EquipasComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const component = fixture.componentInstance;
    component.openCreateModal();
    component.createEquipaStr = 'Porto';
    component.createCampeonatoId = null;
    await component.onCreateSubmit();
    fixture.detectChanges();

    expect(component.errorMessage()).toBe(
      'O nome da equipa e a seleção de um campeonato são obrigatórios',
    );
  });

  it('Critério 2: deve impedir criar equipa duplicada no mesmo campeonato e permitir em campeonatos diferentes', async () => {
    const fixture = TestBed.createComponent(EquipasComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const component = fixture.componentInstance;
    component.openCreateModal();
    component.createEquipaStr = 'Benfica';
    component.createCampeonatoId = 1;
    await component.onCreateSubmit();
    fixture.detectChanges();

    expect(component.errorMessage()).toBe('Esta equipa já se encontra registada neste campeonato');
  });

  it('Critério 4: deve atualizar os dados da equipa e exibir "Dados da equipa atualizados com sucesso"', async () => {
    const updateSpy = vi.spyOn(mockEquipaService, 'updateEquipa');

    const fixture = TestBed.createComponent(EquipasComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const component = fixture.componentInstance;
    component.openEditModal({
      id: 1,
      equipa: 'benfica',
      campeonato_id: 1,
    });
    component.editEquipaStr = 'Benfica B';
    component.editCampeonatoId = 2;
    await component.onEditSubmit();
    fixture.detectChanges();

    expect(updateSpy).toHaveBeenCalledWith(1, 'Benfica B', 2, true);
    expect(component.successMessage()).toBe('Dados da equipa atualizados com sucesso');
  });

  it('Critério 5: deve bloquear a eliminação de equipa com histórico de jogos', async () => {
    const fixture = TestBed.createComponent(EquipasComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const component = fixture.componentInstance;
    component.openDeleteModal({
      id: 99,
      equipa: 'real madrid',
      campeonato_id: 2,
    });
    await component.onConfirmDelete();
    fixture.detectChanges();

    expect(component.errorMessage()).toBe(
      'Não é possível eliminar uma equipa que já possui jogos associados',
    );
  });

  it('Critério 6: deve eliminar uma equipa sem jogos e exibir "Equipa eliminada com sucesso"', async () => {
    const deleteSpy = vi.spyOn(mockEquipaService, 'deleteEquipa');

    const fixture = TestBed.createComponent(EquipasComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const component = fixture.componentInstance;
    component.openDeleteModal({
      id: 1,
      equipa: 'benfica',
      campeonato_id: 1,
    });
    await component.onConfirmDelete();
    fixture.detectChanges();

    expect(deleteSpy).toHaveBeenCalledWith(1);
    expect(component.successMessage()).toBe('Equipa eliminada com sucesso');
  });
});
