describe('US 2.4 - Comparação de Probabilidades vs. Realidade Histórica', () => {
  beforeEach(() => {
    cy.intercept('GET', '**/api/v1/epocas', {
      statusCode: 200,
      body: [
        { id: 2, epoca: '2024/2025' },
        { id: 1, epoca: '2023/2024' },
      ],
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

    cy.intercept('GET', '**/api/v1/estatisticas/golos*', {
      statusCode: 200,
      body: {
        campeonato: {
          matriz6x10: {
            MTR: [5, 3, 2, 0, 0, 0, 0, 0, 0, 0],
            STR: [4, 4, 2, 0, 0, 0, 0, 0, 0, 0],
            MINT: [6, 3, 1, 0, 0, 0, 0, 0, 0, 0],
            SINT: [5, 4, 1, 0, 0, 0, 0, 0, 0, 0],
            M2P: [4, 4, 2, 0, 0, 0, 0, 0, 0, 0],
            S2P: [4, 4, 2, 0, 0, 0, 0, 0, 0, 0],
          },
          TR: Array.from({ length: 10 }, () => Array(10).fill(0)),
          INT: Array.from({ length: 10 }, () => Array(10).fill(0)),
          '2P': Array.from({ length: 10 }, () => Array(10).fill(0)),
          somas: {
            TR: { marcados: 25, sofridos: 20 },
            INT: { marcados: 10, sofridos: 8 },
            '2P': { marcados: 15, sofridos: 12 },
          },
        },
        equipa1: {
          matriz6x10: {
            MTR: [3, 4, 1, 0, 0, 0, 0, 0, 0, 0],
            STR: [2, 3, 3, 0, 0, 0, 0, 0, 0, 0],
            MINT: [4, 3, 1, 0, 0, 0, 0, 0, 0, 0],
            SINT: [3, 3, 2, 0, 0, 0, 0, 0, 0, 0],
            M2P: [3, 3, 2, 0, 0, 0, 0, 0, 0, 0],
            S2P: [2, 4, 2, 0, 0, 0, 0, 0, 0, 0],
          },
          TR: Array.from({ length: 10 }, () => Array(10).fill(0)),
          INT: Array.from({ length: 10 }, () => Array(10).fill(0)),
          '2P': Array.from({ length: 10 }, () => Array(10).fill(0)),
          somas: {
            TR: { marcados: 15, sofridos: 10 },
            INT: { marcados: 6, sofridos: 4 },
            '2P': { marcados: 9, sofridos: 6 },
          },
        },
        equipa2: {
          matriz6x10: {
            MTR: [2, 3, 3, 0, 0, 0, 0, 0, 0, 0],
            STR: [3, 4, 1, 0, 0, 0, 0, 0, 0, 0],
            MINT: [3, 3, 2, 0, 0, 0, 0, 0, 0, 0],
            SINT: [4, 3, 1, 0, 0, 0, 0, 0, 0, 0],
            M2P: [2, 4, 2, 0, 0, 0, 0, 0, 0, 0],
            S2P: [3, 3, 2, 0, 0, 0, 0, 0, 0, 0],
          },
          TR: Array.from({ length: 10 }, () => Array(10).fill(0)),
          INT: Array.from({ length: 10 }, () => Array(10).fill(0)),
          '2P': Array.from({ length: 10 }, () => Array(10).fill(0)),
          somas: {
            TR: { marcados: 12, sofridos: 15 },
            INT: { marcados: 5, sofridos: 6 },
            '2P': { marcados: 7, sofridos: 9 },
          },
        },
      },
    }).as('getEstatisticasGolos');

    cy.intercept('GET', '**/api/v1/analise/mercado*', {
      statusCode: 200,
      body: {
        campeonato: {
          TR: {
            total_jogos: 10,
            mercado1X2: {
              vitoria_casa: { qtd: 5, pct: 50 },
              empate: { qtd: 3, pct: 30 },
              vitoria_fora: { qtd: 2, pct: 20 },
            },
            underOver: {
              o05: { qtd: 8, pct: 80 },
              u05: { qtd: 2, pct: 20 },
              o15: { qtd: 6, pct: 60 },
              u15: { qtd: 4, pct: 40 },
              o25: { qtd: 4, pct: 40 },
              u25: { qtd: 6, pct: 60 },
              o35: { qtd: 2, pct: 20 },
              u35: { qtd: 8, pct: 80 },
              o45: { qtd: 1, pct: 10 },
              u45: { qtd: 9, pct: 90 },
            },
            ambasMarcam: {
              sim: { qtd: 5, pct: 50 },
              nao: { qtd: 5, pct: 50 },
            },
          },
          INT: {
            total_jogos: 10,
            mercado1X2: {
              vitoria_casa: { qtd: 4, pct: 40 },
              empate: { qtd: 4, pct: 40 },
              vitoria_fora: { qtd: 2, pct: 20 },
            },
            underOver: {
              o05: { qtd: 5, pct: 50 },
              u05: { qtd: 5, pct: 50 },
              o15: { qtd: 3, pct: 30 },
              u15: { qtd: 7, pct: 70 },
              o25: { qtd: 1, pct: 10 },
              u25: { qtd: 9, pct: 90 },
              o35: { qtd: 0, pct: 0 },
              u35: { qtd: 10, pct: 100 },
              o45: { qtd: 0, pct: 0 },
              u45: { qtd: 10, pct: 100 },
            },
            ambasMarcam: {
              sim: { qtd: 3, pct: 30 },
              nao: { qtd: 7, pct: 70 },
            },
          },
          '2P': {
            total_jogos: 10,
            mercado1X2: {
              vitoria_casa: { qtd: 4, pct: 40 },
              empate: { qtd: 3, pct: 30 },
              vitoria_fora: { qtd: 3, pct: 30 },
            },
            underOver: {
              o05: { qtd: 6, pct: 60 },
              u05: { qtd: 4, pct: 40 },
              o15: { qtd: 4, pct: 40 },
              u15: { qtd: 6, pct: 60 },
              o25: { qtd: 2, pct: 20 },
              u25: { qtd: 8, pct: 80 },
              o35: { qtd: 1, pct: 10 },
              u35: { qtd: 9, pct: 90 },
              o45: { qtd: 0, pct: 0 },
              u45: { qtd: 10, pct: 100 },
            },
            ambasMarcam: {
              sim: { qtd: 4, pct: 40 },
              nao: { qtd: 6, pct: 60 },
            },
          },
        },
        equipa1_casa: {
          TR: {
            total_jogos: 5,
            mercado1X2: {
              vitoria_casa: { qtd: 4, pct: 80 },
              empate: { qtd: 1, pct: 20 },
              vitoria_fora: { qtd: 0, pct: 0 },
            },
            underOver: { o25: { qtd: 3, pct: 60 } },
            ambasMarcam: { sim: { qtd: 3, pct: 60 } },
          },
        },
        equipa2_fora: {
          TR: {
            total_jogos: 5,
            mercado1X2: {
              vitoria_casa: { qtd: 3, pct: 60 },
              empate: { qtd: 1, pct: 20 },
              vitoria_fora: { qtd: 1, pct: 20 },
            },
            underOver: { o25: { qtd: 2, pct: 40 } },
            ambasMarcam: { sim: { qtd: 2, pct: 40 } },
          },
        },
        modelo: {
          TR: {
            total_jogos: 100,
            mercado1X2: {
              vitoria_casa: { qtd: 0, pct: 55 },
              empate: { qtd: 0, pct: 25 },
              vitoria_fora: { qtd: 0, pct: 20 },
            },
            underOver: { o25: { qtd: 0, pct: 60 } },
            ambasMarcam: { sim: { qtd: 0, pct: 55 } },
          },
          INT: {
            total_jogos: 100,
            mercado1X2: {
              vitoria_casa: { qtd: 0, pct: 40 },
              empate: { qtd: 0, pct: 40 },
              vitoria_fora: { qtd: 0, pct: 20 },
            },
            underOver: { o25: { qtd: 0, pct: 10 } },
            ambasMarcam: { sim: { qtd: 0, pct: 30 } },
          },
          '2P': {
            total_jogos: 100,
            mercado1X2: {
              vitoria_casa: { qtd: 0, pct: 45 },
              empate: { qtd: 0, pct: 35 },
              vitoria_fora: { qtd: 0, pct: 20 },
            },
            underOver: { o25: { qtd: 0, pct: 35 } },
            ambasMarcam: { sim: { qtd: 0, pct: 45 } },
          },
        },
      },
    }).as('getAnaliseMercado');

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

  it('deve exibir a Tabela de Comparação Integrada com colunas Modelo, Real Eq. 1, Real Eq. 2 e Alerta de Discrepância', () => {
    cy.get('select#filtroEpoca').select('2');
    cy.get('select#filtroPais').select('1');
    cy.get('select#filtroCampeonato').select('1');
    cy.get('select#filtroEquipaCasa').select('1');
    cy.get('select#filtroEquipaFora').select('2');

    cy.get('button#btn-analisar').click();
    cy.wait(['@getEstatisticasGolos', '@getAnaliseMercado']);

    cy.get('#seccao-comparacao-us24').scrollIntoView().should('be.visible');
    cy.get('#tabela-comparacao-mercado').should('be.visible');

    // Verificar headers de coluna
    cy.get('#tabela-comparacao-mercado th').eq(1).should('contain.text', 'Probabilidade Modelo (%)');
    cy.get('#tabela-comparacao-mercado th').eq(2).should('contain.text', 'BENFICA (%)');
    cy.get('#tabela-comparacao-mercado th').eq(3).should('contain.text', 'PORTO (%)');

    // Verificar seletor de períodos (TR, INT, 2P)
    cy.get('#btn-comp-int').click();
    cy.get('#btn-comp-2p').click();
    cy.get('#btn-comp-tr').click();
  });
});
