import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { vi } from 'vitest';
import { RegisterComponent } from './register.component';

describe('RegisterComponent (Teste de Integração Frontend)', () => {
  let router: Router;

  beforeEach(async () => {
    // Reset global fetch mock before each test
    vi.restoreAllMocks();

    await TestBed.configureTestingModule({
      imports: [
        RegisterComponent, // Standalone Component
        FormsModule,
      ],
      providers: [provideRouter([{ path: 'login', redirectTo: '' }])],
    }).compileComponents();

    router = TestBed.inject(Router);
  });

  it('deve ter o formulário inválido e o botão submeter desativado inicialmente', async () => {
    const fixture = TestBed.createComponent(RegisterComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges(); // Executa o ciclo de deteção novamente após a inicialização do formulário

    const compiled = fixture.nativeElement as HTMLElement;
    const submitBtn = compiled.querySelector('#btn-register-submit') as HTMLButtonElement;

    // Campos estão vazios e marcados como required
    expect(submitBtn.disabled).toBe(true);
  });

  it('deve exibir erro "Todos os campos são de preenchimento obrigatório." ao tentar submeter com campos vazios', async () => {
    const fixture = TestBed.createComponent(RegisterComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    // Invocar onSubmit diretamente com campos vazios
    await component.onSubmit();
    fixture.detectChanges();

    expect(component.errorMessage()).toBe('Todos os campos são de preenchimento obrigatório.');

    const compiled = fixture.nativeElement as HTMLElement;
    const errorAlert = compiled.querySelector('#register-error');
    expect(errorAlert?.textContent?.trim()).toBe(
      'Todos os campos são de preenchimento obrigatório.',
    );
  });

  it('deve exibir erro quando as passwords não coincidem', async () => {
    const fixture = TestBed.createComponent(RegisterComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    component.nome = 'Utilizador Teste';
    component.email = 'teste@exemplo.com';
    component.password = 'password123';
    component.passwordConfirmation = 'password456';

    await component.onSubmit();
    fixture.detectChanges();

    expect(component.errorMessage()).toBe('As passwords não coincidem.');
  });

  it('deve exibir erro quando a password tem menos de 8 caracteres', async () => {
    const fixture = TestBed.createComponent(RegisterComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    component.nome = 'Utilizador Teste';
    component.email = 'teste@exemplo.com';
    component.password = '12345';
    component.passwordConfirmation = '12345';

    await component.onSubmit();
    fixture.detectChanges();

    expect(component.errorMessage()).toBe('A password deve ter no mínimo 8 caracteres.');
  });

  it('deve exibir erro de conflito quando o email já existe na base de dados (Status 409)', async () => {
    // Mockar chamada de fetch para retornar 409 Conflict
    const mockResponse = {
      ok: false,
      status: 409,
      json: () => Promise.resolve({ error: 'Este email já se encontra associado a uma conta' }),
    };
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(mockResponse as Response);

    const fixture = TestBed.createComponent(RegisterComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    component.nome = 'Utilizador Teste';
    component.email = 'email_existente@exemplo.com';
    component.password = 'password123';
    component.passwordConfirmation = 'password123';

    await component.onSubmit();
    fixture.detectChanges();

    expect(fetchSpy).toHaveBeenCalled();
    expect(component.errorMessage()).toBe('Este email já se encontra associado a uma conta');

    const compiled = fixture.nativeElement as HTMLElement;
    const errorAlert = compiled.querySelector('#register-error');
    expect(errorAlert?.textContent?.trim()).toBe('Este email já se encontra associado a uma conta');
  });

  it('deve registar o utilizador com sucesso (Status 201) e redirecionar para a página de login', async () => {
    // Mockar chamada de fetch para retornar 201 Created
    const mockResponse = {
      ok: true,
      status: 201,
      json: () =>
        Promise.resolve({
          id: 999,
          nome: 'Novo Utilizador',
          email: 'novo@teste.com',
          role: 'USER',
        }),
    };
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(mockResponse as Response);
    const navigateSpy = vi.spyOn(router, 'navigate');

    const fixture = TestBed.createComponent(RegisterComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    component.nome = 'Novo Utilizador';
    component.email = 'novo@teste.com';
    component.password = 'password123';
    component.passwordConfirmation = 'password123';

    // Mockar timers do Vitest
    vi.useFakeTimers();

    await component.onSubmit();
    fixture.detectChanges();

    expect(fetchSpy).toHaveBeenCalled();
    expect(component.successMessage()).toBe('Conta criada com sucesso! Faça login para continuar');

    const compiled = fixture.nativeElement as HTMLElement;
    const successAlert = compiled.querySelector('#register-success');
    expect(successAlert?.textContent?.trim()).toBe(
      'Conta criada com sucesso! Faça login para continuar',
    );

    // Avança todos os timers (incluindo o setTimeout de 2s para navegação)
    vi.runAllTimers();

    expect(navigateSpy).toHaveBeenCalledWith(['/login']);

    vi.useRealTimers();
  });
});
