describe('Gestão de Campeonatos - US 1.3 (E2E)', () => {
  beforeEach(() => {
    cy.clearLocalStorage();

    // Mockar a listagem de países para o dropdown
    cy.intercept('GET', '**/api/v1/paises', {
      statusCode: 200,
      body: [
        { id: 2, pais: 'espanha' },
        { id: 3, pais: 'italia' },
        { id: 1, pais: 'portugal' }
      ]
    }).as('getPaises');

    // Mockar a listagem de campeonatos
    cy.intercept('GET', '**/api/v1/campeonatos', {
      statusCode: 200,
      body: [
        { id: 1, campeonato: 'segunda liga', pais_id: 1, pais: { id: 1, pais: 'portugal' } },
        { id: 2, campeonato: 'serie a', pais_id: 3, pais: { id: 3, pais: 'italia' } }
      ]
    }).as('getCampeonatos');

    // Simular login como ADMIN
    cy.visit('/', {
      onBeforeLoad(win) {
        win.localStorage.setItem('token', 'mocked-admin-token');
        win.localStorage.setItem('userName', 'Administrador Principal');
        win.localStorage.setItem('userRole', 'ADMIN');
        win.localStorage.setItem('userId', '1');
      }
    });

    cy.visit('/campeonatos');
    cy.wait(['@getCampeonatos', '@getPaises']);
  });

  it('Critério 3: Visualização da Lista de Campeonatos (colunas País e Campeonato)', () => {
    cy.get('table').should('be.visible');
    cy.get('thead').within(() => {
      cy.contains('País');
      cy.contains('Campeonato');
      cy.contains('Ações');
    });

    cy.get('tbody tr').should('have.length', 2);
    cy.get('tbody tr').eq(0).contains('portugal');
    cy.get('tbody tr').eq(0).contains('segunda liga');
    cy.get('tbody tr').eq(1).contains('italia');
    cy.get('tbody tr').eq(1).contains('serie a');
  });

  it('Critério 4: Dropdown Alimentada Dinamicamente com Países por Ordem Alfabética', () => {
    cy.get('button#btn-open-create-modal').click();
    cy.get('select#createPaisId option').should('have.length', 4); // Placeholder + 3 países
    cy.get('select#createPaisId option').eq(1).should('have.text', 'espanha');
    cy.get('select#createPaisId option').eq(2).should('have.text', 'italia');
    cy.get('select#createPaisId option').eq(3).should('have.text', 'portugal');
  });

  it('Critério 1: Obrigatoriedade de Seleção de País', () => {
    cy.get('button#btn-open-create-modal').click();
    cy.get('input#createCampeonatoStr').type('LaLiga');
    cy.get('.modal-card form').submit();

    cy.get('.modal-card .alert-danger')
      .should('be.visible')
      .should('contain.text', 'A seleção de um país é obrigatória');
  });

  it('Critério 2: Criação de Campeonato com Sucesso', () => {
    cy.intercept('POST', '**/api/v1/campeonatos', {
      statusCode: 201,
      body: { id: 3, campeonato: 'segunda liga', pais_id: 1 }
    }).as('createCampeonato');

    cy.get('button#btn-open-create-modal').click();
    cy.get('input#createCampeonatoStr').type('Segunda Liga');
    cy.get('select#createPaisId').select('portugal');
    cy.get('.modal-card form').submit();

    cy.wait('@createCampeonato');

    cy.get('#campeonatos-success')
      .should('be.visible')
      .should('contain.text', 'Campeonato criado com sucesso');
  });

  it('Critério 2 (Duplicado): Impedir Campeonato Duplicado', () => {
    cy.intercept('POST', '**/api/v1/campeonatos', {
      statusCode: 409,
      body: { error: 'Campeonato já existe' }
    }).as('createCampeonatoDuplicado');

    cy.get('button#btn-open-create-modal').click();
    cy.get('input#createCampeonatoStr').type('Serie A');
    cy.get('select#createPaisId').select('italia');
    cy.get('.modal-card form').submit();

    cy.wait('@createCampeonatoDuplicado');

    cy.get('.modal-card .alert-danger')
      .should('be.visible')
      .should('contain.text', 'Campeonato já existente na base de dados');
  });

  it('Critério 5: Edição de Associação de País', () => {
    cy.intercept('PUT', '**/api/v1/campeonatos/1', {
      statusCode: 200,
      body: { id: 1, campeonato: 'segunda liga', pais_id: 2 }
    }).as('updateCampeonato');

    cy.get('tbody tr').eq(0).find('.btn-edit').click();
    cy.get('select#editPaisId').select('espanha');
    cy.get('.modal-card form').submit();

    cy.wait('@updateCampeonato');

    cy.get('#campeonatos-success')
      .should('be.visible')
      .should('contain.text', 'Alteração com sucesso');
  });

  it('Critério 6: Eliminação de Campeonato sem Jogos', () => {
    cy.intercept('DELETE', '**/api/v1/campeonatos/1', {
      statusCode: 200,
      body: { message: 'Campeonato eliminado com sucesso' }
    }).as('deleteCampeonato');

    cy.get('tbody tr').eq(0).find('.btn-delete').click();
    cy.get('.modal-card .btn-danger').click();

    cy.wait('@deleteCampeonato');

    cy.get('#campeonatos-success')
      .should('be.visible')
      .should('contain.text', 'Campeonato eliminado com sucesso');
  });

  it('Critério 7: Impedir Eliminação de Campeonato com Jogos', () => {
    cy.intercept('DELETE', '**/api/v1/campeonatos/2', {
      statusCode: 400,
      body: { error: 'Não é possível apagar um campeonato associado a jogos' }
    }).as('deleteCampeonatoComJogos');

    cy.get('tbody tr').eq(1).find('.btn-delete').click();
    cy.get('.modal-card .btn-danger').click();

    cy.wait('@deleteCampeonatoComJogos');

    cy.get('.modal-card .alert-danger')
      .should('be.visible')
      .should('contain.text', 'Não é possível apagar um campeonato associado a jogos');
  });
});
