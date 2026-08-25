describe('Gestão de Épocas (E2E)', () => {
  beforeEach(() => {
    cy.clearLocalStorage();

    // Mockar a listagem de épocas
    cy.intercept('GET', '**/api/v1/epocas', {
      statusCode: 200,
      body: [
        { id: 2, epoca: '2024/2025' },
        { id: 1, epoca: '2023/2024' }
      ]
    }).as('getEpocas');

    // Simular login como ADMIN
    cy.visit('/', {
      onBeforeLoad(win) {
        win.localStorage.setItem('token', 'mocked-admin-token');
        win.localStorage.setItem('userName', 'Administrador Principal');
        win.localStorage.setItem('userRole', 'ADMIN');
        win.localStorage.setItem('userId', '1');
      }
    });

    cy.visit('/epocas');
    cy.wait('@getEpocas');
  });

  it('Cenário 1: Painel de Listagem de Épocas', () => {
    cy.get('table').should('be.visible');
    cy.get('thead').within(() => {
      cy.contains('Épocas');
      cy.contains('Ações');
    });

    cy.get('tbody tr').should('have.length', 2);
    cy.get('tbody tr').eq(0).contains('2024/2025');
    cy.get('tbody tr').eq(1).contains('2023/2024');
  });

  it('Cenário 2: Criação de Nova Época com Sucesso', () => {
    cy.intercept('POST', '**/api/v1/epocas', {
      statusCode: 201,
      body: { id: 3, epoca: '2025/2026' }
    }).as('createEpoca');

    cy.get('button#btn-open-create-modal').click();
    cy.get('input#createEpocaStr').type('2025/2026');
    cy.get('form').submit();

    cy.wait('@createEpoca');

    cy.get('#epocas-success')
      .should('be.visible')
      .should('contain.text', 'Época criada com sucesso');
  });

  it('Cenário 3: Validação de Formato de Época Incorreto', () => {
    cy.get('button#btn-open-create-modal').click();
    cy.get('input#createEpocaStr').type('2025-2026'); // Formato inválido
    cy.get('form').submit();

    cy.get('.modal-card .alert-danger')
      .should('be.visible')
      .should('contain.text', 'Formato inválido');
  });

  it('Cenário 4: Edição de uma Época', () => {
    cy.intercept('PUT', '**/api/v1/epocas/2', {
      statusCode: 200,
      body: { id: 2, epoca: '2024/2025' }
    }).as('updateEpoca');

    cy.get('tbody tr').eq(0).find('.btn-edit').click();
    cy.get('input#editEpocaStr').clear().type('2024/2025');
    cy.get('.modal-card form').submit();

    cy.wait('@updateEpoca');

    cy.get('#epocas-success')
      .should('be.visible')
      .should('contain.text', 'Época atualizada com sucesso');
  });

  it('Cenário 5: Eliminação de uma Época', () => {
    cy.intercept('DELETE', '**/api/v1/epocas/2', {
      statusCode: 200,
      body: { message: 'Época removida com sucesso' }
    }).as('deleteEpoca');

    cy.get('tbody tr').eq(0).find('.btn-delete').click();
    cy.get('.modal-card .btn-danger').click();

    cy.wait('@deleteEpoca');

    cy.get('#epocas-success')
      .should('be.visible')
      .should('contain.text', 'Época removida com sucesso');
  });
});
