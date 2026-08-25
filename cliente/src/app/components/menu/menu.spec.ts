import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { MenuComponent } from './menu.component';
import { AuthService, UserRole } from '../../services/auth.service';

// Mock do AuthService para simular alteração de perfis de utilizador
class MockAuthService {
  private roleSignal = signal<UserRole>('GUEST');
  userRole = this.roleSignal.asReadonly();

  setRole(role: UserRole) {
    this.roleSignal.set(role);
  }
}

describe('MenuComponent (Teste de Integração Frontend)', () => {
  let mockAuthService: MockAuthService;

  beforeEach(async () => {
    mockAuthService = new MockAuthService();

    await TestBed.configureTestingModule({
      imports: [
        MenuComponent, // O MenuComponent é Standalone
      ],
      providers: [provideRouter([]), { provide: AuthService, useValue: mockAuthService }],
    }).compileComponents();
  });

  it('deve renderizar apenas as opções básicas (Início, Acerca) para perfil GUEST (Visitante)', () => {
    mockAuthService.setRole('GUEST');
    const fixture = TestBed.createComponent(MenuComponent);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;

    // Opções básicas devem estar presentes
    expect(compiled.textContent).toContain('Início');
    expect(compiled.textContent).toContain('Acerca');

    // Opções de utilizador autenticado (USER / ADMIN) não devem estar presentes
    expect(compiled.textContent).not.toContain('Probabilidades');
    expect(compiled.textContent).not.toContain('Utilizadores');
    expect(compiled.textContent).not.toContain('Épocas');
    expect(compiled.textContent).not.toContain('Jogos');
  });

  it('deve renderizar a opção Probabilidades para perfil USER, mas ocultar rotas administrativas', () => {
    mockAuthService.setRole('USER');
    const fixture = TestBed.createComponent(MenuComponent);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;

    // Deve conter opções básicas e Probabilidades
    expect(compiled.textContent).toContain('Início');
    expect(compiled.textContent).toContain('Acerca');
    expect(compiled.textContent).toContain('Probabilidades');

    // Rotas administrativas (ADMIN) devem continuar ocultas do DOM
    expect(compiled.textContent).not.toContain('Utilizadores');
    expect(compiled.textContent).not.toContain('Épocas');
    expect(compiled.textContent).not.toContain('Países');
    expect(compiled.textContent).not.toContain('Jogos');
  });

  it('deve renderizar todas as opções administrativas usando a directiva *appHasRole quando o perfil é ADMIN', () => {
    mockAuthService.setRole('ADMIN');
    const fixture = TestBed.createComponent(MenuComponent);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;

    // Deve renderizar as opções de utilizador comum
    expect(compiled.textContent).toContain('Início');
    expect(compiled.textContent).toContain('Acerca');
    expect(compiled.textContent).toContain('Probabilidades');

    // Como as tags LI de admin estão envoltas na diretiva Standalone HasRoleDirective (*appHasRole),
    // a presença delas no DOM prova a integração correta do componente com a diretiva e o serviço.
    expect(compiled.textContent).toContain('Utilizadores');
    expect(compiled.textContent).toContain('Épocas');
    expect(compiled.textContent).toContain('Países');
    expect(compiled.textContent).toContain('Campeonatos');
    expect(compiled.textContent).toContain('Equipas');
    expect(compiled.textContent).toContain('Jogos');
  });
});
