describe('US 4.5: Homepage com Classificações e Resultados', () => {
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

    // Interceptar API de Defaults da Homepage
    cy.intercept('GET', '**/api/v1/home/defaults', {
      statusCode: 200,
      body: {
        epoca_id: 2,
        pais_id: 1,
        campeonato_id: 1,
      },
    }).as('getHomeDefaults');

    // Interceptar API de Classificação
    cy.intercept('GET', '**/api/v1/campeonatos/1/classificacao', {
      statusCode: 200,
      body: [
        {
          team_name: 'benfica',
          pontos: 3,
          jogos: 1,
          vitorias: 1,
          empates: 0,
          derrotas: 0,
          golos_marcados: 2,
          golos_sofridos: 1,
        },
        {
          team_name: 'porto',
          pontos: 0,
          jogos: 1,
          vitorias: 0,
          empates: 0,
          derrotas: 1,
          golos_marcados: 1,
          golos_sofridos: 2,
        },
      ],
    }).as('getClassificacao');

    // Interceptar API de Resultados de Jogos
    cy.intercept('GET', '**/api/v1/jogos/resultados*', {
      statusCode: 200,
      body: [
        {
          id: 1,
          data_jogo: '2026-05-10',
          epoca_id: 2,
          pais_id: 1,
          campeonato_id: 1,
          equipa1_id: 1,
          equipa2_id: 2,
          gtr1: 2,
          gtr2: 1,
          gint1: 1,
          gint2: 0,
          epoca: { id: 2, epoca: '2024/2025' },
          pais: { id: 1, pais: 'portugal' },
          campeonato: { id: 1, campeonato: 'primeira liga' },
          equipa1: { id: 1, equipa: 'benfica' },
          equipa2: { id: 2, equipa: 'porto' },
        },
      ],
    }).as('getResultados');

    cy.visit('/inicio');
    cy.wait([
      '@getEpocas',
      '@getPaises',
      '@getCampeonatos',
      '@getHomeDefaults',
      '@getClassificacao',
      '@getResultados',
    ]);
  });

  it('Critério 2: Seleção Inteligente por Omissão (Defaults)', () => {
    cy.get('select#filtroEpoca').should('have.value', '2');
    cy.get('select#filtroPais').should('have.value', '1');
    cy.get('select#filtroCampeonato').should('have.value', '1');
  });

  it('Critério 3: Tabela Classificativa Dinâmica', () => {
    cy.get('#tabela-classificacao').should('exist');
    cy.get('#tabela-classificacao').scrollIntoView();
    cy.get('#tabela-classificacao tbody tr').should('have.length', 2);
    cy.get('#tabela-classificacao tbody tr').eq(0).should('contain.text', 'Benfica');
    cy.get('#tabela-classificacao tbody tr').eq(0).should('contain.text', '3'); // PTS
  });

  it('Critério 4: Listagem de Jogos Realizados', () => {
    cy.get('#tabela-resultados').should('exist');
    cy.get('#tabela-resultados').scrollIntoView();
    cy.get('#tabela-resultados tbody tr').should('have.length', 1);
    cy.get('#tabela-resultados tbody tr').eq(0).should('contain.text', 'Benfica');
    cy.get('#tabela-resultados tbody tr').eq(0).should('contain.text', 'Porto');
    cy.get('#tabela-resultados tbody tr').eq(0).should('contain.text', '2 - 1');
  });

  it('Critério 1: Fluxo de Seleção Sequencial - alterar País atualiza Campeonatos', () => {
    cy.get('select#filtroPais').select('2'); // Espanha
    cy.get('select#filtroCampeonato').should('have.value', '2'); // La Liga
  });
});
