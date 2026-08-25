describe('Gestão de Países - US 1.2 (E2E)', () => {
  beforeEach(() => {
    cy.clearLocalStorage();

    // Mockar a listagem de países
    cy.intercept('GET', '**/api/v1/paises', {
      statusCode: 200,
      body: [
        { id: 1, pais: 'belgica' },
        { id: 2, pais: 'espanha' },
        { id: 3, pais: 'portugal' }
      ]
    }).as('getPaises');

    // Simular login como ADMIN
    cy.visit('/', {
      onBeforeLoad(win) {
        win.localStorage.setItem('token', 'mocked-admin-token');
        win.localStorage.setItem('userName', 'Administrador Principal');
        win.localStorage.setItem('userRole', 'ADMIN');
        win.localStorage.setItem('userId', '1');
      }
    });

    cy.visit('/paises');
    cy.wait('@getPaises');
  });

  it('Critério 1: Listagem de Países ordenados', () => {
    cy.get('table').should('be.visible');
    cy.get('thead').within(() => {
      cy.contains('Países');
      cy.contains('Ações');
    });

    cy.get('tbody tr').should('have.length', 3);
    cy.get('tbody tr').eq(0).contains('belgica');
    cy.get('tbody tr').eq(1).contains('espanha');
    cy.get('tbody tr').eq(2).contains('portugal');
  });

  it('Critério 2: Criação de País com Sucesso', () => {
    cy.intercept('POST', '**/api/v1/paises', {
      statusCode: 201,
      body: { id: 4, pais: 'franca' }
    }).as('createPais');

    cy.get('button#btn-open-create-modal').click();
    cy.get('input#createPaisStr').type('Franca');
    cy.get('.modal-card form').submit();

    cy.wait('@createPais');

    cy.get('#paises-success')
      .should('be.visible')
      .should('contain.text', 'País criado com sucesso');
  });

  it('Critério 3: Impedir Países Duplicados', () => {
    cy.intercept('POST', '**/api/v1/paises', {
      statusCode: 409,
      body: { error: 'País já existente' }
    }).as('createPaisDuplicado');

    cy.get('button#btn-open-create-modal').click();
    cy.get('input#createPaisStr').type('Belgica');
    cy.get('.modal-card form').submit();

    cy.wait('@createPaisDuplicado');

    cy.get('.modal-card .alert-danger')
      .should('be.visible')
      .should('contain.text', 'País já existente');
  });

  it('Critério 4: Edição de um País', () => {
    cy.intercept('PUT', '**/api/v1/paises/1', {
      statusCode: 200,
      body: { id: 1, pais: 'belgica alterada' }
    }).as('updatePais');

    cy.get('tbody tr').eq(0).find('.btn-edit').click();
    cy.get('input#editPaisStr').clear().type('Belgica Alterada');
    cy.get('.modal-card form').submit();

    cy.wait('@updatePais');

    cy.get('#paises-success')
      .should('be.visible')
      .should('contain.text', 'País alterado com sucesso');
  });

  it('Critério 5: Eliminação de País sem Jogos', () => {
    cy.intercept('DELETE', '**/api/v1/paises/2', {
      statusCode: 200,
      body: { message: 'País eliminado com sucesso' }
    }).as('deletePais');

    cy.get('tbody tr').eq(1).find('.btn-delete').click();
    cy.get('.modal-card .btn-danger').click();

    cy.wait('@deletePais');

    cy.get('#paises-success')
      .should('be.visible')
      .should('contain.text', 'País eliminado com sucesso');
  });

  it('Critério 6: Impedir Eliminação de um País com Jogos', () => {
    cy.intercept('DELETE', '**/api/v1/paises/3', {
      statusCode: 400,
      body: { error: 'Não é possível apagar o país associado a jogos' }
    }).as('deletePaisComJogos');

    cy.get('tbody tr').eq(2).find('.btn-delete').click();
    cy.get('.modal-card .btn-danger').click();

    cy.wait('@deletePaisComJogos');

    cy.get('.modal-card .alert-danger')
      .should('be.visible')
      .should('contain.text', 'Não é possível apagar o país associado a jogos');
  });
});
