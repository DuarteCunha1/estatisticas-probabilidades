describe('Autenticação e Sessão (E2E)', () => {
  beforeEach(() => {
    cy.clearLocalStorage();
  });

  it('Cenário: Tratamento de Erros de Credenciais (Credenciais inválidas)', () => {
    cy.intercept('POST', '**/auth/login', {
      statusCode: 401,
      body: { error: 'Credenciais inválidas. Por favor, tente novamente.' }
    }).as('loginFail');

    cy.visit('/login');

    cy.get('input#email').type('email_invalido@teste.com');
    cy.get('input#password').type('wrong_password');

    cy.get('button#btn-login-submit').click();

    cy.wait('@loginFail');

    cy.get('#login-error')
      .scrollIntoView()
      .should('be.visible')
      .should('contain.text', 'Credenciais inválidas. Por favor, tente novamente.');
  });

  it('Cenário: Autenticação Segura (JWT) e Redireccionamento Pós-Login', () => {
    cy.intercept('POST', '**/auth/login', {
      statusCode: 200,
      body: {
        token: 'mocked-jwt-token-12345',
        nome: 'Duarte',
        role: 'USER'
      }
    }).as('loginSuccess');

    cy.visit('/login');

    cy.get('input#email').type('duarte@teste.com');
    cy.get('input#password').type('password123');

    cy.get('button#btn-login-submit').click();

    cy.wait('@loginSuccess');

    // Verificar se os dados foram persistidos no localStorage
    cy.window().then((win) => {
      expect(win.localStorage.getItem('token')).to.eq('mocked-jwt-token-12345');
      expect(win.localStorage.getItem('userName')).to.eq('Duarte');
      expect(win.localStorage.getItem('userRole')).to.eq('USER');
    });

    cy.url().should('include', '/inicio');

    cy.get('app-header')
      .should('contain.text', 'Bem vindo, Duarte');
  });

  it('Cenário: Encerramento de Sessão (Logout)', () => {
    cy.visit('/', {
      onBeforeLoad(win) {
        win.localStorage.setItem('token', 'mocked-jwt-token-12345');
        win.localStorage.setItem('userName', 'Duarte');
        win.localStorage.setItem('userRole', 'USER');
      }
    });

    cy.get('app-header')
      .should('contain.text', 'Bem vindo, Duarte');

    cy.get('app-header').contains('Sair').click();

    cy.url().should('include', '/inicio');

    cy.window().then((win) => {
      expect(win.localStorage.getItem('token')).to.be.null;
      expect(win.localStorage.getItem('userName')).to.be.null;
      expect(win.localStorage.getItem('userRole')).to.be.null;
    });

    cy.get('app-header')
      .should('contain.text', 'Bem vindo, Convidado')
      .should('contain.text', 'Entrar')
      .should('contain.text', 'Registar');
  });

  it('Cenário: Bloqueio de Acesso Direto a Rotas Protegidas após Logout', () => {
    cy.visit('/probabilidades');

    cy.url().should('include', '/login');

    cy.visit('/admin/jogos');

    cy.url().should('include', '/inicio');
  });
});
