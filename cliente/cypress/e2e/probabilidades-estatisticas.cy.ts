describe('US 2.2: Visualização de Estatísticas de Golos & Matrizes 6x10', () => {
  beforeEach(() => {
    // Interceptar rotas da API
    cy.intercept('GET', '**/api/v1/epocas', {
      statusCode: 200,
      body: [{ id: 2, epoca: '2024/2025' }],
    }).as('getEpocas');

    cy.intercept('GET', '**/api/v1/paises', {
      statusCode: 200,
      body: [{ id: 1, pais: 'portugal' }],
    }).as('getPaises');

    cy.intercept('GET', '**/api/v1/campeonatos', {
      statusCode: 200,
      body: [{ id: 1, campeonato: 'primeira liga', pais_id: 1 }],
    }).as('getCampeonatos');

    cy.intercept('GET', '**/api/v1/equipas', {
      statusCode: 200,
      body: [
        { id: 1, equipa: 'benfica', campeonato_id: 1, ativo: true },
        { id: 2, equipa: 'porto', campeonato_id: 1, ativo: true },
      ],
    }).as('getEquipas');

    const mock6x10 = {
      MTR: [0, 1, 2, 0, 0, 0, 0, 0, 0, 0],
      STR: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      MINT: [0, 1, 0, 0, 0, 0, 0, 0, 0, 0],
      SINT: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      M2P: [0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
      S2P: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    };

    // Interceptar endpoint de estatísticas de golos
    cy.intercept('GET', '**/api/v1/estatisticas/golos*', {
      statusCode: 200,
      body: {
        campeonato: {
          matriz6x10: mock6x10,
          TR: Array.from({ length: 10 }, () => Array(10).fill(0)),
          INT: Array.from({ length: 10 }, () => Array(10).fill(0)),
          '2P': Array.from({ length: 10 }, () => Array(10).fill(0)),
          somas: {
            TR: { marcados: 40, sofridos: 30 },
            INT: { marcados: 18, sofridos: 10 },
            '2P': { marcados: 22, sofridos: 20 },
          },
        },
        equipa1: {
          matriz6x10: mock6x10,
          TR: Array.from({ length: 10 }, () => Array(10).fill(0)),
          INT: Array.from({ length: 10 }, () => Array(10).fill(0)),
          '2P': Array.from({ length: 10 }, () => Array(10).fill(0)),
          somas: {
            TR: { marcados: 15, sofridos: 8 },
            INT: { marcados: 7, sofridos: 2 },
            '2P': { marcados: 8, sofridos: 6 },
          },
        },
        equipa2: {
          matriz6x10: mock6x10,
          TR: Array.from({ length: 10 }, () => Array(10).fill(0)),
          INT: Array.from({ length: 10 }, () => Array(10).fill(0)),
          '2P': Array.from({ length: 10 }, () => Array(10).fill(0)),
          somas: {
            TR: { marcados: 12, sofridos: 10 },
            INT: { marcados: 5, sofridos: 4 },
            '2P': { marcados: 7, sofridos: 6 },
          },
        },
      },
    }).as('getEstatisticasGolos');

    cy.intercept('GET', '**/api/v1/analise/mercado*', {
      statusCode: 200,
      body: {
        campeonato: {
          TR: { total_jogos: 10, mercado1X2: { vitoria_casa: { qtd: 5, pct: 50 }, empate: { qtd: 3, pct: 30 }, vitoria_fora: { qtd: 2, pct: 20 } }, underOver: { o25: { qtd: 4, pct: 40 } }, ambasMarcam: { sim: { qtd: 5, pct: 50 } } },
          INT: { total_jogos: 10, mercado1X2: { vitoria_casa: { qtd: 4, pct: 40 }, empate: { qtd: 4, pct: 40 }, vitoria_fora: { qtd: 2, pct: 20 } }, underOver: { o25: { qtd: 1, pct: 10 } }, ambasMarcam: { sim: { qtd: 3, pct: 30 } } },
          '2P': { total_jogos: 10, mercado1X2: { vitoria_casa: { qtd: 4, pct: 40 }, empate: { qtd: 3, pct: 30 }, vitoria_fora: { qtd: 3, pct: 30 } }, underOver: { o25: { qtd: 2, pct: 20 } }, ambasMarcam: { sim: { qtd: 4, pct: 40 } } },
        },
        equipa1: { TR: { total_jogos: 5, mercado1X2: { vitoria_casa: { qtd: 4, pct: 80 }, empate: { qtd: 1, pct: 20 }, vitoria_fora: { qtd: 0, pct: 0 } }, underOver: { o25: { qtd: 3, pct: 60 } }, ambasMarcam: { sim: { qtd: 3, pct: 60 } } } },
        equipa2: { TR: { total_jogos: 5, mercado1X2: { vitoria_casa: { qtd: 3, pct: 60 }, empate: { qtd: 1, pct: 20 }, vitoria_fora: { qtd: 1, pct: 20 } }, underOver: { o25: { qtd: 2, pct: 40 } }, ambasMarcam: { sim: { qtd: 2, pct: 40 } } } },
        modelo: { TR: { total_jogos: 100, mercado1X2: { vitoria_casa: { qtd: 0, pct: 55 }, empate: { qtd: 0, pct: 25 }, vitoria_fora: { qtd: 0, pct: 20 } }, underOver: { o25: { qtd: 0, pct: 60 } }, ambasMarcam: { sim: { qtd: 0, pct: 55 } } } },
      },
    }).as('getAnaliseMercado');

    // Simular autenticação no localStorage antes do carregamento da página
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

  it('deve exibir 3 tabelas de resumo e as matrizes 6x10 (MTR/STR/MINT/SINT/M2P/S2P x 0..9)', () => {
    // Preencher filtros em cascata
    cy.get('select#filtroEpoca').select('2');
    cy.get('select#filtroPais').select('1');
    cy.get('select#filtroCampeonato').select('1');
    cy.get('select#filtroEquipaCasa').select('1'); // Benfica
    cy.get('select#filtroEquipaFora').select('2'); // Porto

    cy.get('button#btn-analisar').click();
    cy.wait(['@getEstatisticasGolos', '@getAnaliseMercado']);

    // Verificar se as 3 tabelas de resumo foram renderizadas
    cy.get('#tabela-estatisticas-campeonato').scrollIntoView().should('be.visible');
    cy.get('#tabela-estatisticas-casa').should('be.visible');
    cy.get('#tabela-estatisticas-fora').should('be.visible');

    // Verificar cálculo da 2ª Parte (22 - 20) na tabela do campeonato
    cy.get('#tabela-estatisticas-campeonato tbody tr').eq(2).should('contain', '22');
    cy.get('#tabela-estatisticas-campeonato tbody tr').eq(2).should('contain', '20');

    // Verificar se as 3 Matrizes 6x10 estão visíveis
    cy.get('#seccao-matrizes-6x10').scrollIntoView().should('be.visible');
    cy.get('#matriz-campeonato-6x10').scrollIntoView().should('be.visible');
    cy.get('#matriz-casa-6x10').scrollIntoView().should('be.visible');
    cy.get('#matriz-fora-6x10').scrollIntoView().should('be.visible');

    // Verificar se as linhas MTR, STR, MINT, SINT, M2P, S2P existem no DOM
    cy.get('#matriz-campeonato-6x10 tbody tr').should('have.length', 6);
    cy.get('#matriz-campeonato-6x10 tbody tr').eq(0).should('contain', 'MTR');
    cy.get('#matriz-campeonato-6x10 tbody tr').eq(1).should('contain', 'STR');
    cy.get('#matriz-campeonato-6x10 tbody tr').eq(2).should('contain', 'MINT');
    cy.get('#matriz-campeonato-6x10 tbody tr').eq(3).should('contain', 'SINT');
    cy.get('#matriz-campeonato-6x10 tbody tr').eq(4).should('contain', 'M2P');
    cy.get('#matriz-campeonato-6x10 tbody tr').eq(5).should('contain', 'S2P');
  });
});
