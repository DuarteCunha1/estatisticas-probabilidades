describe('US 2.1: Seleção de Filtros para Análise de Jogo', () => {
  beforeEach(() => {
    // Interceptar API de Épocas
    cy.intercept('GET', '**/api/v1/epocas', {
      statusCode: 200,
      body: [
        { id: 2, epoca: '2024/2025' },
        { id: 1, epoca: '2023/2024' },
      ],
    }).as('getEpocas');

    // Interceptar API de Países
    cy.intercept('GET', '**/api/v1/paises', {
      statusCode: 200,
      body: [
        { id: 1, pais: 'portugal' },
        { id: 2, pais: 'espanha' },
      ],
    }).as('getPaises');

    // Interceptar API de Campeonatos
    cy.intercept('GET', '**/api/v1/campeonatos', {
      statusCode: 200,
      body: [
        { id: 1, campeonato: 'primeira liga', pais_id: 1 },
        { id: 2, campeonato: 'la liga', pais_id: 2 },
      ],
    }).as('getCampeonatos');

    // Interceptar API de Equipas
    cy.intercept('GET', '**/api/v1/equipas', {
      statusCode: 200,
      body: [
        { id: 1, equipa: 'benfica', campeonato_id: 1, ativo: true },
        { id: 2, equipa: 'porto', campeonato_id: 1, ativo: true },
        { id: 3, equipa: 'sporting', campeonato_id: 1, ativo: true },
        { id: 4, equipa: 'real madrid', campeonato_id: 2, ativo: true },
      ],
    }).as('getEquipas');

    // Simular autenticação de utilizador registado (USER) em AuthService antes do carregamento da página
    cy.visit('/probabilidades', {
      onBeforeLoad(win) {
        win.localStorage.setItem('userName', 'Utilizador Teste');
        win.localStorage.setItem('userRole', 'USER');
        win.localStorage.setItem('userId', '2');
        win.localStorage.setItem('token', 'fake-jwt-token-user');
      },
    });

    cy.wait(['@getEpocas', '@getPaises', '@getCampeonatos', '@getEquipas']);
  });

  it('Critério 1 & 2: Desativação e Ativação Sequencial (Cascata)', () => {
    cy.get('select#filtroEpoca').should('be.enabled');
    cy.get('select#filtroPais').should('be.disabled');
    cy.get('select#filtroCampeonato').should('be.disabled');
    cy.get('select#filtroEquipaCasa').should('be.disabled');
    cy.get('select#filtroEquipaFora').should('be.disabled');
    cy.get('button#btn-analisar').should('be.disabled');

    // Selecionar Época
    cy.get('select#filtroEpoca').select('2');
    cy.get('select#filtroPais').should('be.enabled');

    // Selecionar País
    cy.get('select#filtroPais').select('1');
    cy.get('select#filtroCampeonato').should('be.enabled');

    // Selecionar Campeonato
    cy.get('select#filtroCampeonato').select('1');
    cy.get('select#filtroEquipaCasa').should('be.enabled');

    // Selecionar Equipa Casa
    cy.get('select#filtroEquipaCasa').select('1');
    cy.get('select#filtroEquipaFora').should('be.enabled');

    // Selecionar Equipa Fora
    cy.get('select#filtroEquipaFora').select('2');
    cy.get('button#btn-analisar').should('be.enabled');
  });

  it('Critério 3 & 5: Reset de Estado ao alterar Época ou País', () => {
    // Preencher sequencialmente
    cy.get('select#filtroEpoca').select('2');
    cy.get('select#filtroPais').select('1');
    cy.get('select#filtroCampeonato').select('1');
    cy.get('select#filtroEquipaCasa').select('1');
    cy.get('select#filtroEquipaFora').select('2');

    // Alterar País -> reseta Campeonato, Casa, Fora
    cy.get('select#filtroPais').select('2');
    cy.get('select#filtroCampeonato').should('contain', 'Selecionar Campeonato');
    cy.get('select#filtroEquipaCasa').should('be.disabled');
    cy.get('select#filtroEquipaFora').should('be.disabled');

    // Re-selecionar e alterar Época -> reseta todos os níveis inferiores
    cy.get('select#filtroPais').select('1');
    cy.get('select#filtroCampeonato').select('1');
    cy.get('select#filtroEquipaCasa').select('1');
    cy.get('select#filtroEquipaFora').select('2');

    cy.get('select#filtroEpoca').select('1');
    cy.get('select#filtroPais').should('contain', 'Selecionar País');
    cy.get('select#filtroCampeonato').should('be.disabled');
  });

  it('Critério 4: Validação de Equipas Distintas', () => {
    cy.get('select#filtroEpoca').select('2');
    cy.get('select#filtroPais').select('1');
    cy.get('select#filtroCampeonato').select('1');
    cy.get('select#filtroEquipaCasa').select('1'); // Benfica

    // Opções de Equipa Fora não devem conter Benfica (id: 1)
    cy.get('select#filtroEquipaFora option[value="1"]').should('not.exist');
  });
});
