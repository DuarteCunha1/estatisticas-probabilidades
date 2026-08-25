import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PerfilComponent } from './perfil.component';
import { AuthService } from '../../services/auth.service';
import { UtilizadorService } from '../../services/utilizador.service';

class MockAuthService {
  userId = () => 2;
  userName = () => 'Utilizador Original';
  userRole = () => 'USER';
  isLoggedIn = () => true;
  updateName = (_nome: string) => {};
  logout = () => {};
}

class MockUtilizadorService {
  updateUtilizador(id: number, payload: any) {
    if (payload.nome === '') {
      return Promise.reject(new Error('O nome não pode ser vazio'));
    }
    return Promise.resolve({
      id,
      nome: payload.nome || 'Utilizador Original',
      email: 'user@teste.com',
      role: 'USER',
    });
  }

  deleteUtilizador(id: number, passwordConfirm: string) {
    if (passwordConfirm !== 'password123') {
      return Promise.reject(new Error('Password de confirmação incorreta'));
    }
    return Promise.resolve({ message: 'Utilizador removido com sucesso' });
  }
}

describe('PerfilComponent (US 3.5 - Gestão de Perfil de Utilizador)', () => {
  let mockAuthService: MockAuthService;
  let mockUtilizadorService: MockUtilizadorService;

  beforeEach(async () => {
    mockAuthService = new MockAuthService();
    mockUtilizadorService = new MockUtilizadorService();

    await TestBed.configureTestingModule({
      imports: [PerfilComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: mockAuthService },
        { provide: UtilizadorService, useValue: mockUtilizadorService },
      ],
    }).compileComponents();
  });

  it('Critério 1: Alteração do Nome de Utilizador - deve atualizar nome e rejeitar valores vazios', async () => {
    const fixture = TestBed.createComponent(PerfilComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    expect(component.nomeInput()).toBe('Utilizador Original');

    // Tentar guardar nome inválido (apenas espaços)
    component.nomeInput.set('   ');
    await component.onGuardarNome();
    expect(component.erroNome()).toContain('válido');

    // Guardar nome válido
    component.nomeInput.set('Utilizador Novo');
    await component.onGuardarNome();
    expect(component.sucessoNome()).toContain('sucesso');
  });

  it('Critério 2: Alteração de Palavra-passe - deve validar passwords antes de submeter', async () => {
    const fixture = TestBed.createComponent(PerfilComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    component.passAtual.set('pass123');
    component.novaPass.set('12345'); // Menos de 8 caracteres
    component.confimaPass.set('12345');

    await component.onAlterarPassword();
    expect(component.erroPassword()).toContain('8 caracteres');

    // Passwords não coincidem
    component.novaPass.set('Password123');
    component.confimaPass.set('Password456');

    await component.onAlterarPassword();
    expect(component.erroPassword()).toContain('não coincidem');
  });

  it('Critério 3: Eliminação de Conta - deve abrir modal e exigir confirmação com palavra-passe', async () => {
    const fixture = TestBed.createComponent(PerfilComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    expect(component.showModalEliminar()).toBe(false);

    component.abrirModalEliminar();
    expect(component.showModalEliminar()).toBe(true);

    component.passwordConfirmEliminar.set('errada');
    await component.onConfirmarEliminarConta();
    expect(component.erroModalEliminar()).toBeTruthy();
  });
});
