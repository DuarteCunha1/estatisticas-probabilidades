import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { vi } from 'vitest';
import { PaisesComponent } from './paises.component';
import { AuthService } from '../../services/auth.service';
import { PaisService } from '../../services/pais.service';

class MockAuthService {
  userId = signal<number | null>(1);
  userName = signal<string>('Admin Principal');
  userRole = signal<string>('ADMIN');
}

class MockPaisService {
  private mockPaises = [
    { id: 1, pais: 'belgica' },
    { id: 2, pais: 'espanha' },
    { id: 3, pais: 'portugal' },
  ];

  getPaises() {
    return Promise.resolve([...this.mockPaises]);
  }

  createPais(nomePais: string) {
    if (nomePais.toLowerCase().trim() === 'belgica') {
      return Promise.reject(new Error('País já existente'));
    }
    const novo = { id: 4, pais: nomePais.toLowerCase().trim() };
    this.mockPaises.push(novo);
    return Promise.resolve(novo);
  }

  updatePais(id: number, nomePais: string) {
    const p = this.mockPaises.find((item) => item.id === id);
    if (p) p.pais = nomePais.toLowerCase().trim();
    return Promise.resolve(p);
  }

  deletePais(id: number) {
    if (id === 99) {
      return Promise.reject(new Error('Não é possível apagar o país associado a jogos'));
    }
    this.mockPaises = this.mockPaises.filter((item) => item.id !== id);
    return Promise.resolve({ message: 'País eliminado com sucesso' });
  }
}

describe('PaisesComponent (Teste de Integração Frontend - US 1.2)', () => {
  let mockAuthService: MockAuthService;
  let mockPaisService: MockPaisService;

  beforeEach(async () => {
    mockAuthService = new MockAuthService();
    mockPaisService = new MockPaisService();

    await TestBed.configureTestingModule({
      imports: [PaisesComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: mockAuthService },
        { provide: PaisService, useValue: mockPaisService },
      ],
    }).compileComponents();
  });

  it('deve exibir a tabela com todos os países registados (Listagem de Países)', async () => {
    const fixture = TestBed.createComponent(PaisesComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('belgica');
    expect(compiled.textContent).toContain('espanha');
    expect(compiled.textContent).toContain('portugal');
  });

  it('deve criar um país único e exibir mensagem "País criado com sucesso"', async () => {
    const createSpy = vi.spyOn(mockPaisService, 'createPais');

    const fixture = TestBed.createComponent(PaisesComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const component = fixture.componentInstance;
    component.openCreateModal();
    component.createPaisStr = 'Franca';
    await component.onCreateSubmit();
    fixture.detectChanges();

    expect(createSpy).toHaveBeenCalledWith('Franca');
    expect(component.successMessage()).toBe('País criado com sucesso');
  });

  it('deve impedir criar país duplicado e exibir "País já existente"', async () => {
    const fixture = TestBed.createComponent(PaisesComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const component = fixture.componentInstance;
    component.openCreateModal();
    component.createPaisStr = 'Belgica';
    await component.onCreateSubmit();
    fixture.detectChanges();

    expect(component.errorMessage()).toBe('País já existente');
  });

  it('deve atualizar um país e exibir "País alterado com sucesso"', async () => {
    const updateSpy = vi.spyOn(mockPaisService, 'updatePais');

    const fixture = TestBed.createComponent(PaisesComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const component = fixture.componentInstance;
    component.openEditModal({ id: 12, pais: 'portugal' });
    component.editPaisStr = 'Portugal Continental';
    await component.onEditSubmit();
    fixture.detectChanges();

    expect(updateSpy).toHaveBeenCalledWith(12, 'Portugal Continental');
    expect(component.successMessage()).toBe('País alterado com sucesso');
  });

  it('deve eliminar um país sem jogos e exibir "País eliminado com sucesso"', async () => {
    const deleteSpy = vi.spyOn(mockPaisService, 'deletePais');

    const fixture = TestBed.createComponent(PaisesComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const component = fixture.componentInstance;
    component.openDeleteModal({ id: 2, pais: 'espanha' });
    await component.onConfirmDelete();
    fixture.detectChanges();

    expect(deleteSpy).toHaveBeenCalledWith(2);
    expect(component.successMessage()).toBe('País eliminado com sucesso');
  });

  it('deve bloquear a eliminação de um país com jogos e exibir erro', async () => {
    const fixture = TestBed.createComponent(PaisesComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const component = fixture.componentInstance;
    component.openDeleteModal({ id: 99, pais: 'italia' });
    await component.onConfirmDelete();
    fixture.detectChanges();

    expect(component.errorMessage()).toBe('Não é possível apagar o país associado a jogos');
  });
});
