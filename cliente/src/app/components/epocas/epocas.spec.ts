import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { vi } from 'vitest';
import { EpocasComponent } from './epocas.component';
import { AuthService } from '../../services/auth.service';
import { EpocaService } from '../../services/epoca.service';

class MockAuthService {
  userId = signal<number | null>(1);
  userName = signal<string>('Admin Principal');
  userRole = signal<string>('ADMIN');
}

class MockEpocaService {
  private mockEpocas = [
    { id: 2, epoca: '2024/2025' },
    { id: 1, epoca: '2023/2024' },
  ];

  getEpocas() {
    return Promise.resolve([...this.mockEpocas]);
  }

  createEpoca(epocaStr: string) {
    const nova = { id: 3, epoca: epocaStr };
    this.mockEpocas.unshift(nova);
    return Promise.resolve(nova);
  }

  updateEpoca(id: number, epocaStr: string) {
    const ep = this.mockEpocas.find((e) => e.id === id);
    if (ep) ep.epoca = epocaStr;
    return Promise.resolve(ep);
  }

  deleteEpoca(id: number) {
    this.mockEpocas = this.mockEpocas.filter((e) => e.id !== id);
    return Promise.resolve({ message: 'Época removida com sucesso' });
  }
}

describe('EpocasComponent (Teste de Integração Frontend)', () => {
  let mockAuthService: MockAuthService;
  let mockEpocaService: MockEpocaService;

  beforeEach(async () => {
    mockAuthService = new MockAuthService();
    mockEpocaService = new MockEpocaService();

    await TestBed.configureTestingModule({
      imports: [EpocasComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: mockAuthService },
        { provide: EpocaService, useValue: mockEpocaService },
      ],
    }).compileComponents();
  });

  it('deve exibir a tabela com as épocas carregadas', async () => {
    const fixture = TestBed.createComponent(EpocasComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.textContent).toContain('2024/2025');
    expect(compiled.textContent).toContain('2023/2024');
  });

  it('deve abrir o modal de criação e criar uma nova época com sucesso', async () => {
    const createSpy = vi.spyOn(mockEpocaService, 'createEpoca');

    const fixture = TestBed.createComponent(EpocasComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const component = fixture.componentInstance;
    component.openCreateModal();
    fixture.detectChanges();

    component.createEpocaStr = '2025/2026';
    await component.onCreateSubmit();
    fixture.detectChanges();

    expect(createSpy).toHaveBeenCalledWith('2025/2026');
  });

  it('deve validar o formato da época ao criar (deve falhar se for inválido)', async () => {
    const fixture = TestBed.createComponent(EpocasComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const component = fixture.componentInstance;
    component.openCreateModal();
    component.createEpocaStr = '2025-2026'; // Formato inválido, deve ser YYYY/YYYY
    await component.onCreateSubmit();
    fixture.detectChanges();

    expect(component.errorMessage()).toContain('Formato inválido');
  });

  it('deve permitir eliminar uma época', async () => {
    const deleteSpy = vi.spyOn(mockEpocaService, 'deleteEpoca');

    const fixture = TestBed.createComponent(EpocasComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const component = fixture.componentInstance;
    const epocas = component.epocas();
    component.openDeleteModal(epocas[0]);
    await component.onConfirmDelete();
    fixture.detectChanges();

    expect(deleteSpy).toHaveBeenCalledWith(2);
  });
});
