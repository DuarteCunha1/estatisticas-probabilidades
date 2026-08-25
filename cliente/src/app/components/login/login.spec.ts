import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { vi } from 'vitest';
import { LoginComponent } from './login.component';
import { AuthService } from '../../services/auth.service';

describe('LoginComponent (Teste de Integração Frontend)', () => {
  let router: Router;
  let authService: AuthService;

  beforeEach(async () => {
    // Limpar o localStorage de testes anteriores e restaurar mocks do Vitest
    localStorage.clear();
    vi.restoreAllMocks();

    await TestBed.configureTestingModule({
      imports: [
        LoginComponent, // Componente Standalone
        FormsModule,
      ],
      providers: [provideRouter([{ path: 'inicio', redirectTo: '' }])],
    }).compileComponents();

    router = TestBed.inject(Router);
    authService = TestBed.inject(AuthService);
  });

  it('deve ter o formulário inválido e o botão de submit desativado inicialmente', async () => {
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges(); // Atualiza vinculação no Zoneless

    const compiled = fixture.nativeElement as HTMLElement;
    const submitBtn = compiled.querySelector('#btn-login-submit') as HTMLButtonElement;

    expect(submitBtn.disabled).toBe(true);
  });

  it('deve exibir mensagem de erro "Credenciais inválidas. Por favor, tente novamente." se as credenciais estiverem erradas (HTTP 401)', async () => {
    // Mock do fetch para simular credenciais incorretas (status 401)
    const mockResponse = {
      ok: false,
      status: 401,
      json: () => Promise.resolve({ error: 'Credenciais inválidas. Por favor, tente novamente.' }),
    };
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(mockResponse as Response);

    const fixture = TestBed.createComponent(LoginComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    component.email = 'invalido@teste.com';
    component.password = 'senhaerrada';

    await component.onSubmit();
    fixture.detectChanges();

    expect(fetchSpy).toHaveBeenCalled();
    expect(component.errorMessage()).toBe('Credenciais inválidas. Por favor, tente novamente.');

    const compiled = fixture.nativeElement as HTMLElement;
    const errorAlert = compiled.querySelector('#login-error');
    expect(errorAlert?.textContent?.trim()).toBe(
      'Credenciais inválidas. Por favor, tente novamente.',
    );
  });

  it('deve autenticar o utilizador com sucesso (HTTP 200), guardar o JWT e redirecionar para a página inicial', async () => {
    // Mock do fetch para retornar sucesso com JWT, nome e role
    const mockResponse = {
      ok: true,
      status: 200,
      json: () =>
        Promise.resolve({
          token: 'mocked-jwt-token-999',
          nome: 'Duarte Silva',
          role: 'USER',
        }),
    };
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(mockResponse as Response);
    const navigateSpy = vi.spyOn(router, 'navigate');

    const fixture = TestBed.createComponent(LoginComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    component.email = 'duarte@teste.com';
    component.password = 'password123';

    await component.onSubmit();
    fixture.detectChanges();

    expect(fetchSpy).toHaveBeenCalled();
    expect(component.errorMessage()).toBeNull();

    // Validar se o token e utilizador foram armazenados no localStorage
    expect(localStorage.getItem('token')).toBe('mocked-jwt-token-999');
    expect(localStorage.getItem('userName')).toBe('Duarte Silva');
    expect(localStorage.getItem('userRole')).toBe('USER');

    // Validar se os signals do AuthService foram atualizados
    expect(authService.userName()).toBe('Duarte Silva');
    expect(authService.userRole()).toBe('USER');

    // Validar redirecionamento para a página inicial
    expect(navigateSpy).toHaveBeenCalledWith(['/inicio']);
  });
});
