describe('Controlo de Acesso Baseado em Perfis - RBAC (E2E)', () => {
  beforeEach(() => {
    cy.clearLocalStorage();
  });

  it('Cenário: Proteção da Interface de Navegação (Menu) para utilizadores USER e GUEST', () => {
    cy.visit('/', {
      onBeforeLoad(win) {
        win.localStorage.setItem('token', 'mocked-user-token');
        win.localStorage.setItem('userName', 'Utilizador Comum');
        win.localStorage.setItem('userRole', 'USER');
      }
    });

    cy.get('app-header').should('contain.text', 'Bem vindo, Utilizador Comum');

    cy.get('app-menu').within(() => {
      cy.contains('Início').should('be.visible');
      cy.contains('Probabilidades').should('be.visible');
      cy.contains('Acerca').should('be.visible');

      cy.contains('Utilizadores').should('not.exist');
      cy.contains('Épocas').should('not.exist');
      cy.contains('Países').should('not.exist');
      cy.contains('Campeonatos').should('not.exist');
      cy.contains('Equipas').should('not.exist');
      cy.contains('Jogos').should('not.exist');
    });

    cy.clearLocalStorage();
    cy.visit('/');

    cy.get('app-header').should('contain.text', 'Bem vindo, Convidado');

    cy.get('app-menu').within(() => {
      cy.contains('Início').should('be.visible');
      cy.contains('Acerca').should('be.visible');

      cy.contains('Probabilidades').should('not.exist');
      cy.contains('Utilizadores').should('not.exist');
      cy.contains('Épocas').should('not.exist');
    });
  });

  it('Cenário: Acesso Completo ao Menu para perfil ADMIN (appHasRole Directiva)', () => {
    cy.visit('/', {
      onBeforeLoad(win) {
        win.localStorage.setItem('token', 'mocked-admin-token');
        win.localStorage.setItem('userName', 'Administrador');
        win.localStorage.setItem('userRole', 'ADMIN');
      }
    });

    cy.get('app-header').should('contain.text', 'Bem vindo, Administrador');

    cy.get('app-menu').within(() => {
      cy.contains('Início').should('be.visible');
      cy.contains('Probabilidades').should('be.visible');
      cy.contains('Acerca').should('be.visible');

      cy.contains('Utilizadores').should('be.visible');
      cy.contains('Épocas').should('be.visible');
      cy.contains('Países').should('be.visible');
      cy.contains('Campeonatos').should('be.visible');
      cy.contains('Equipas').should('be.visible');
      cy.contains('Jogos').should('be.visible');
    });
  });

  it('Cenário: Bloqueio de Acesso Direto via URL (Frontend Guards)', () => {
    cy.visit('/', {
      onBeforeLoad(win) {
        win.localStorage.setItem('token', 'mocked-user-token');
        win.localStorage.setItem('userName', 'Utilizador Comum');
        win.localStorage.setItem('userRole', 'USER');
      }
    });

    cy.visit('/admin/jogos');
    cy.url().should('include', '/inicio');

    cy.visit('/admin/campeonatos');
    cy.url().should('include', '/inicio');

    cy.visit('/utilizadores');
    cy.url().should('include', '/inicio');

    cy.clearLocalStorage();

    cy.visit('/probabilidades');
    cy.url().should('include', '/login');
  });
});
