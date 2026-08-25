describe('Gestão de Utilizadores e Perfis (E2E)', () => {
  beforeEach(() => {
    cy.clearLocalStorage();

    // Mockar a listagem de utilizadores
    cy.intercept('GET', '**/api/v1/utilizadores', {
      statusCode: 200,
      body: [
        {
          id: 1,
          nome: 'Administrador Principal',
          email: 'admin@teste.com',
          role: 'ADMIN',
          criado_em: '2026-06-17T11:00:00.000Z',
          atualizado_em: '2026-06-17T11:00:00.000Z'
        },
        {
          id: 2,
          nome: 'Utilizador Comum',
          email: 'user@teste.com',
          role: 'USER',
          criado_em: '2026-06-17T10:00:00.000Z',
          atualizado_em: '2026-06-17T10:00:00.000Z'
        },
        {
          id: 4,
          nome: 'Administrador de Raiz',
          email: 'admin@estatisticasprobabilidades.com',
          role: 'ADMIN',
          criado_em: '2026-06-17T09:00:00.000Z',
          atualizado_em: '2026-06-17T09:00:00.000Z'
        }
      ]
    }).as('getUsers');

    // Simular login como ADMIN com id 1
    cy.visit('/', {
      onBeforeLoad(win) {
        win.localStorage.setItem('token', 'mocked-admin-token');
        win.localStorage.setItem('userName', 'Administrador Principal');
        win.localStorage.setItem('userRole', 'ADMIN');
        win.localStorage.setItem('userId', '1');
      }
    });

    cy.visit('/utilizadores');
    cy.wait('@getUsers');
  });

  it('Cenário 1: Painel de Listagem de Utilizadores', () => {
    // Verificar se a tabela está visível e contém as colunas corretas
    cy.get('table').should('be.visible');
    cy.get('thead').within(() => {
      cy.contains('Nome');
      cy.contains('Email');
      cy.contains('Perfil');
      cy.contains('Data de Registo');
      cy.contains('Ações');
    });

    // Verificar se os dados mockados aparecem nas linhas correspondentes
    cy.get('tbody tr').should('have.length', 3);
    cy.get('tbody tr').eq(0).contains('Administrador Principal');
    cy.get('tbody tr').eq(0).contains('admin@teste.com');
    cy.get('tbody tr').eq(0).contains('ADMIN');

    cy.get('tbody tr').eq(1).contains('Utilizador Comum');
    cy.get('tbody tr').eq(1).contains('user@teste.com');

    cy.get('tbody tr').eq(2).contains('Administrador de Raiz');
    cy.get('tbody tr').eq(2).contains('admin@estatisticasprobabilidades.com');
    cy.get('tbody tr').eq(2).contains('ADMIN');
  });

  it('Cenário 2: Atribuição e Alteração de Perfis (Roles)', () => {
    // Intercetar a atualização de Role (PUT)
    cy.intercept('PUT', '**/api/v1/utilizadores/2', {
      statusCode: 200,
      body: {
        id: 2,
        nome: 'Utilizador Comum',
        email: 'user@teste.com',
        role: 'ADMIN',
        criado_em: '2026-06-17T10:00:00.000Z',
        atualizado_em: '2026-06-17T12:00:00.000Z'
      }
    }).as('updateRole');

    // Alterar o select da segunda linha para ADMIN
    cy.get('tbody tr').eq(1).find('.role-select').select('ADMIN');

    // Clicar em guardar na segunda linha
    cy.get('tbody tr').eq(1).find('.btn-save-role').click();

    cy.wait('@updateRole');

    // Validar mensagem de sucesso
    cy.get('#user-mgmt-success')
      .should('be.visible')
      .should('contain.text', 'Role de utilizador atualizado com sucesso');
  });

  it('Cenário 3: Criação de Utilizadores com Password Segura', () => {
    cy.intercept('POST', '**/api/v1/utilizadores', {
      statusCode: 201,
      body: {
        id: 3,
        nome: 'Novo User Administrador',
        email: 'novo.admin@teste.com',
        role: 'ADMIN',
        criado_em: new Date().toISOString(),
        atualizado_em: new Date().toISOString()
      }
    }).as('createUser');

    // Abrir ou focar no formulário de criação
    cy.get('button#btn-open-create-modal').click();

    // Validar se o input de password tem type="password"
    cy.get('input#create-password').should('have.attr', 'type', 'password');

    // Preencher o formulário
    cy.get('input#create-nome').type('Novo User Administrador');
    cy.get('input#create-email').type('novo.admin@teste.com');
    cy.get('input#create-password').type('AdminPassword123');
    cy.get('select#create-role').select('ADMIN');

    // Submeter
    cy.get('button#btn-create-submit').click();

    cy.wait('@createUser');

    // Verificar mensagem de sucesso ou adição automática à listagem
    cy.get('#user-mgmt-success')
      .should('be.visible')
      .should('contain.text', 'Utilizador criado com sucesso');
  });

  it('Cenário 4: Eliminação de Utilizadores com Confirmação e Bloqueio de Auto-Eliminação', () => {
    cy.intercept('DELETE', '**/api/v1/utilizadores/2', {
      statusCode: 200,
      body: { message: 'Utilizador removido com sucesso' }
    }).as('deleteUser');

    // 1. Validar que o ADMIN logado (id 1) pode apagar-se e alterar o seu próprio perfil
    // A primeira linha (Admin Principal, id 1) deve ter os botões e select ativos
    cy.get('tbody tr').eq(0).find('.btn-delete').should('not.be.disabled');
    cy.get('tbody tr').eq(0).find('.role-select').should('not.be.disabled');
    cy.get('tbody tr').eq(0).find('.btn-save-role').should('not.be.disabled');

    // 1.5. Validar que o ADMIN de raiz (email admin@estatisticasprobabilidades.com, linha 2) não pode ser alterado nem eliminado
    cy.get('tbody tr').eq(2).find('.btn-delete').should('be.disabled');
    cy.get('tbody tr').eq(2).find('.role-select').should('be.disabled');
    cy.get('tbody tr').eq(2).find('.btn-save-role').should('be.disabled');

    // 2. Apagar outro utilizador (id 2)
    // O botão eliminar da segunda linha deve estar ativo
    cy.get('tbody tr').eq(1).find('.btn-delete').should('not.be.disabled').click();

    // A modal de confirmação de exclusão deve ficar visível
    cy.get('#delete-confirm-modal').should('be.visible');

    // O botão confirmar deve iniciar desativado
    cy.get('button#btn-confirm-delete').should('be.disabled');

    // Introduzir a password de confirmação
    cy.get('input#delete-confirm-password').type('adminPassword123');

    // Clicar em Confirmar na modal
    cy.get('button#btn-confirm-delete').should('not.be.disabled').click();

    cy.wait('@deleteUser');

    // Verificar mensagem de sucesso de eliminação
    cy.get('#user-mgmt-success')
      .should('be.visible')
      .should('contain.text', 'Utilizador removido com sucesso');
  });
});
