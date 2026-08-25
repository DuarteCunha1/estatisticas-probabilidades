import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { vi } from 'vitest';
import { UtilizadoresComponent } from './utilizadores.component';
import { AuthService } from '../../services/auth.service';
import { UtilizadorService } from '../../services/utilizador.service';

// Mock do AuthService
class MockAuthService {
  userId = signal<number | null>(1); // Admin logado tem ID 1
  userName = signal<string>('Admin Principal');
  userRole = signal<string>('ADMIN');
}

// Mock do UtilizadorService
class MockUtilizadorService {
  private mockUsers = [
    {
      id: 1,
      nome: 'Admin Principal',
      email: 'admin@teste.com',
      role: 'ADMIN',
      criado_em: '2026-06-17T10:00:00.000Z',
      atualizado_em: '2026-06-17T10:00:00.000Z',
    },
    {
      id: 2,
      nome: 'Utilizador Comum',
      email: 'user@teste.com',
      role: 'USER',
      criado_em: '2026-06-17T09:00:00.000Z',
      atualizado_em: '2026-06-17T09:00:00.000Z',
    },
    {
      id: 4,
      nome: 'Admin Raiz',
      email: 'admin@estatisticasprobabilidades.com',
      role: 'ADMIN',
      criado_em: '2026-06-17T08:00:00.000Z',
      atualizado_em: '2026-06-17T08:00:00.000Z',
    },
  ];

  getUtilizadores() {
    return Promise.resolve(this.mockUsers);
  }

  updateUtilizadorRole(id: number, role: string) {
    return Promise.resolve({ id, role, message: 'Role de utilizador atualizado com sucesso' });
  }

  createUtilizador(payload: any) {
    return Promise.resolve({ id: 3, ...payload, criado_em: new Date().toISOString() });
  }

  deleteUtilizador(id: number, password?: string) {
    return Promise.resolve({ message: 'Utilizador removido com sucesso' });
  }
}

describe('UtilizadoresComponent (Teste de Integração Frontend)', () => {
  let mockAuthService: MockAuthService;
  let mockUtilizadorService: MockUtilizadorService;

  beforeEach(async () => {
    mockAuthService = new MockAuthService();
    mockUtilizadorService = new MockUtilizadorService();

    await TestBed.configureTestingModule({
      imports: [
        UtilizadoresComponent, // Componente Standalone
      ],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: mockAuthService },
        { provide: UtilizadorService, useValue: mockUtilizadorService },
      ],
    }).compileComponents();
  });

  it('deve exibir a tabela de utilizadores com os dados corretos', async () => {
    const fixture = TestBed.createComponent(UtilizadoresComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;

    // Verifica se os nomes e e-mails são exibidos
    expect(compiled.textContent).toContain('Admin Principal');
    expect(compiled.textContent).toContain('admin@teste.com');
    expect(compiled.textContent).toContain('Utilizador Comum');
    expect(compiled.textContent).toContain('user@teste.com');
  });

  it('deve desativar o botão de eliminar, o select de role e o botão guardar apenas para o administrador de raiz e permitir para os outros', async () => {
    const fixture = TestBed.createComponent(UtilizadoresComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;

    // Obter todos os botões de eliminação
    const deleteButtons = compiled.querySelectorAll('.btn-delete');
    expect(deleteButtons.length).toBe(3);

    const btnSelfDelete = deleteButtons[0] as HTMLButtonElement; // Admin Principal (ID 1)
    const btnOtherDelete = deleteButtons[1] as HTMLButtonElement; // Utilizador Comum (ID 2)
    const btnRootDelete = deleteButtons[2] as HTMLButtonElement; // Admin Raiz (ID 4)

    // O admin logado tem ID 1, botão de auto-eliminação deve estar ativo
    expect(btnSelfDelete.disabled).toBe(false);
    // O utilizador comum tem ID 2, botão deve estar ativo
    expect(btnOtherDelete.disabled).toBe(false);
    // O admin de raiz tem o email protegido, botão deve estar desativado
    expect(btnRootDelete.disabled).toBe(true);

    // Obter selects de roles
    const roleSelects = compiled.querySelectorAll('.role-select');
    expect(roleSelects.length).toBe(3);
    const selectSelf = roleSelects[0] as HTMLSelectElement;
    const selectOther = roleSelects[1] as HTMLSelectElement;
    const selectRoot = roleSelects[2] as HTMLSelectElement;
    expect(selectSelf.disabled).toBe(false);
    expect(selectOther.disabled).toBe(false);
    expect(selectRoot.disabled).toBe(true);

    // Obter botões de guardar role
    const saveButtons = compiled.querySelectorAll('.btn-save-role');
    expect(saveButtons.length).toBe(3);
    const btnSaveSelf = saveButtons[0] as HTMLButtonElement;
    const btnSaveOther = saveButtons[1] as HTMLButtonElement;
    const btnSaveRoot = saveButtons[2] as HTMLButtonElement;
    expect(btnSaveSelf.disabled).toBe(false);
    expect(btnSaveOther.disabled).toBe(false);
    expect(btnSaveRoot.disabled).toBe(true);
  });

  it('deve chamar o serviço para atualizar a role ao mudar no select e salvar', async () => {
    const updateSpy = vi.spyOn(mockUtilizadorService, 'updateUtilizadorRole');

    const fixture = TestBed.createComponent(UtilizadoresComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;

    // Encontrar o select de roles da segunda linha (ID 2) e o botão guardar
    const selects = compiled.querySelectorAll('.role-select');
    const saveButtons = compiled.querySelectorAll('.btn-save-role');

    const select = selects[1] as HTMLSelectElement;
    select.value = 'ADMIN';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const saveBtn = saveButtons[1] as HTMLButtonElement;
    saveBtn.click();
    fixture.detectChanges();

    expect(updateSpy).toHaveBeenCalledWith(2, 'ADMIN');
  });

  it('nunca deve expor a password no HTML em circunstância alguma', async () => {
    const fixture = TestBed.createComponent(UtilizadoresComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).not.toContain('password');
    expect(compiled.innerHTML).not.toContain('hash_seguro');
  });
});
