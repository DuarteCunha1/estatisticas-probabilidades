describe('Gestão de Equipas - US 1.4 (E2E)', () => {
  beforeEach(() => {
    cy.clearLocalStorage();

    // Mockar a listagem de campeonatos para o dropdown (País - Campeonato)
    cy.intercept('GET', '**/api/v1/campeonatos', {
      statusCode: 200,
      body: [
        { id: 1, campeonato: 'primeira liga', pais_id: 1, pais: { id: 1, pais: 'portugal' } },
        { id: 2, campeonato: 'laliga', pais_id: 2, pais: { id: 2, pais: 'espanha' } }
      ]
    }).as('getCampeonatos');

    // Mockar a listagem de equipas
    cy.intercept('GET', '**/api/v1/equipas', {
      statusCode: 200,
      body: [
        {
          id: 1,
          equipa: 'benfica',
          campeonato_id: 1,
          campeonato: { id: 1, campeonato: 'primeira liga', pais_id: 1, pais_nome: 'portugal' }
        },
        {
          id: 2,
          equipa: 'real madrid',
          campeonato_id: 2,
          campeonato: { id: 2, campeonato: 'laliga', pais_id: 2, pais_nome: 'espanha' }
        }
      ]
    }).as('getEquipas');

    // Simular login como ADMIN
    cy.visit('/', {
      onBeforeLoad(win) {
        win.localStorage.setItem('token', 'mocked-admin-token');
        win.localStorage.setItem('userName', 'Administrador Principal');
        win.localStorage.setItem('userRole', 'ADMIN');
        win.localStorage.setItem('userId', '1');
      }
    });

    cy.visit('/equipas');
    cy.wait(['@getEquipas', '@getCampeonatos']);
  });

  it('Critério 3: Listagem por Campeonato (colunas campeonato e equipa)', () => {
    cy.get('table').should('be.visible');
    cy.get('thead').within(() => {
      cy.contains('Campeonato');
      cy.contains('Equipa');
      cy.contains('Ações');
    });

    cy.get('tbody tr').should('have.length', 2);
    cy.get('tbody tr').eq(0).contains('portugal - primeira liga');
    cy.get('tbody tr').eq(0).contains('benfica');
    cy.get('tbody tr').eq(1).contains('espanha - laliga');
    cy.get('tbody tr').eq(1).contains('real madrid');
  });

  it('Critério 1: Criação de Equipa com Campos Obrigatórios', () => {
    cy.get('button#btn-open-create-modal').click();
    cy.get('input#createEquipaStr').type('Porto');
    cy.get('.modal-card form').submit();

    cy.get('.modal-card .alert-danger')
      .should('be.visible')
      .should('contain.text', 'O nome da equipa e a seleção de um campeonato são obrigatórios');
  });

  it('Critério 2: Prevenção de Equipas Duplicadas no Mesmo Campeonato', () => {
    cy.intercept('POST', '**/api/v1/equipas', {
      statusCode: 409,
      body: { error: 'Esta equipa já se encontra registada neste campeonato' }
    }).as('createEquipaDuplicada');

    cy.get('button#btn-open-create-modal').click();
    cy.get('input#createEquipaStr').type('Benfica');
    cy.get('select#createCampeonatoId').select('portugal - primeira liga');
    cy.get('.modal-card form').submit();

    cy.wait('@createEquipaDuplicada');

    cy.get('.modal-card .alert-danger')
      .should('be.visible')
      .should('contain.text', 'Esta equipa já se encontra registada neste campeonato');
  });

  it('Critério 4: Edição de Equipa', () => {
    cy.intercept('PUT', '**/api/v1/equipas/1', {
      statusCode: 200,
      body: { id: 1, equipa: 'benfica b', campeonato_id: 2 }
    }).as('updateEquipa');

    cy.get('tbody tr').eq(0).find('.btn-edit').click();
    cy.get('input#editEquipaStr').clear().type('Benfica B');
    cy.get('select#editCampeonatoId').select('espanha - laliga');
    cy.get('.modal-card form').submit();

    cy.wait('@updateEquipa');

    cy.get('#equipas-success')
      .should('be.visible')
      .should('contain.text', 'Dados da equipa atualizados com sucesso');
  });

  it('Critério 5: Impedir Eliminação de Equipas com Histórico de Jogos', () => {
    cy.intercept('DELETE', '**/api/v1/equipas/2', {
      statusCode: 400,
      body: { error: 'Não é possível eliminar uma equipa que já possui jogos associados' }
    }).as('deleteEquipaComJogos');

    cy.get('tbody tr').eq(1).find('.btn-delete').click();
    cy.get('.modal-card .btn-danger').click();

    cy.wait('@deleteEquipaComJogos');

    cy.get('.modal-card .alert-danger')
      .should('be.visible')
      .should('contain.text', 'Não é possível eliminar uma equipa que já possui jogos associados');
  });

  it('Critério 6: Eliminação com Sucesso', () => {
    cy.intercept('DELETE', '**/api/v1/equipas/1', {
      statusCode: 200,
      body: { message: 'Equipa eliminada com sucesso' }
    }).as('deleteEquipa');

    cy.get('tbody tr').eq(0).find('.btn-delete').click();
    cy.get('.modal-card .btn-danger').click();

    cy.wait('@deleteEquipa');

    cy.get('#equipas-success')
      .should('be.visible')
      .should('contain.text', 'Equipa eliminada com sucesso');
  });
});
