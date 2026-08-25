describe('Gestão de Jogos - US 1.5 (E2E)', () => {
  beforeEach(() => {
    cy.clearLocalStorage();

    // Mock das Épocas
    cy.intercept('GET', '**/api/v1/epocas', {
      statusCode: 200,
      body: [
        { id: 1, epoca: '2024/2025' },
        { id: 2, epoca: '2025/2026' }
      ]
    }).as('getEpocas');

    // Mock dos Países
    cy.intercept('GET', '**/api/v1/paises', {
      statusCode: 200,
      body: [
        { id: 1, pais: 'portugal' },
        { id: 2, pais: 'espanha' }
      ]
    }).as('getPaises');

    // Mock dos Campeonatos
    cy.intercept('GET', '**/api/v1/campeonatos', {
      statusCode: 200,
      body: [
        { id: 1, campeonato: 'primeira liga', pais_id: 1, pais: { id: 1, pais: 'portugal' } },
        { id: 2, campeonato: 'laliga', pais_id: 2, pais: { id: 2, pais: 'espanha' } }
      ]
    }).as('getCampeonatos');

    // Mock das Equipas
    cy.intercept('GET', '**/api/v1/equipas', {
      statusCode: 200,
      body: [
        { id: 1, equipa: 'benfica', campeonato_id: 1 },
        { id: 2, equipa: 'porto', campeonato_id: 1 },
        { id: 3, equipa: 'sporting', campeonato_id: 1 },
        { id: 4, equipa: 'real madrid', campeonato_id: 2 },
        { id: 5, equipa: 'barcelona', campeonato_id: 2 }
      ]
    }).as('getEquipas');

    // Mock dos Jogos
    cy.intercept('GET', '**/api/v1/jogos', {
      statusCode: 200,
      body: [
        {
          id: 1,
          data_jogo: '2026-04-20',
          epoca_id: 1,
          pais_id: 1,
          campeonato_id: 1,
          equipa1_id: 1,
          equipa2_id: 2,
          gtr1: 2,
          gtr2: 1,
          gint1: 1,
          gint2: 0,
          epoca: { id: 1, epoca: '2024/2025' },
          pais: { id: 1, pais: 'portugal' },
          campeonato: { id: 1, campeonato: 'primeira liga' },
          equipa1: { id: 1, equipa: 'benfica' },
          equipa2: { id: 2, equipa: 'porto' }
        }
      ]
    }).as('getJogos');

    // Simular login como ADMIN
    cy.visit('/', {
      onBeforeLoad(win) {
        win.localStorage.setItem('token', 'mocked-admin-token');
        win.localStorage.setItem('userName', 'Administrador Principal');
        win.localStorage.setItem('userRole', 'ADMIN');
        win.localStorage.setItem('userId', '1');
      }
    });

    cy.visit('/jogos');
    cy.wait(['@getJogos', '@getEpocas', '@getPaises', '@getCampeonatos', '@getEquipas']);
  });

  it('Critério 1: Listagem dos jogos registados', () => {
    cy.get('table').should('be.visible');
    cy.get('tbody tr').should('have.length', 1);
    cy.get('tbody tr').eq(0).contains('20/04/2026');
    cy.get('tbody tr').eq(0).contains('Benfica');
    cy.get('tbody tr').eq(0).contains('Porto');
    cy.get('tbody tr').eq(0).contains('2 - 1');
  });

  it('Critério 2: Filtro Dinâmico de Equipas por Campeonato', () => {
    cy.contains('button', 'Registar Jogo').click();
    cy.get('select#createCampeonato').select('1');

    // Verifica se apenas as equipas do campeonato 1 estão disponíveis
    cy.get('select#createEquipa1 option').should('have.length', 4);
    cy.get('select#createEquipa1').contains('Benfica');
    cy.get('select#createEquipa1').contains('Porto');
    cy.get('select#createEquipa1').contains('Sporting');
    cy.get('select#createEquipa1').contains('Real Madrid').should('not.exist');
  });

  it('Critério 3: Validação de Equipas Distintas (Equipa Casa == Equipa Fora)', () => {
    cy.contains('button', 'Registar Jogo').click();
    cy.get('select#createEpoca').select('1');
    cy.get('select#createPais').select('1');
    cy.get('select#createCampeonato').select('1');
    cy.get('select#createEquipa1').select('1'); // Benfica
    cy.get('select#createEquipa2').select('1'); // Benfica
    cy.get('input#createDataJogo').type('2026-05-10');
    cy.get('input#createGtr1').type('1');
    cy.get('input#createGtr2').type('0');
    cy.get('input#createGint1').type('0');
    cy.get('input#createGint2').type('0');

    cy.get('.modal-content form').submit();

    cy.get('.modal-content .alert-danger')
      .scrollIntoView()
      .should('contain.text', 'A equipa da casa não pode ser a mesma que a equipa de fora');
  });

  it('Critério 4 & 6: Criação de Jogo com Sucesso e Mensagem', () => {
    cy.intercept('POST', '**/api/v1/jogos', {
      statusCode: 201,
      body: {
        id: 2,
        data_jogo: '2026-05-10',
        epoca_id: 1,
        pais_id: 1,
        campeonato_id: 1,
        equipa1_id: 1,
        equipa2_id: 2,
        gtr1: 2,
        gtr2: 0,
        gint1: 1,
        gint2: 0
      }
    }).as('createJogo');

    cy.contains('button', 'Registar Jogo').click();
    cy.get('select#createEpoca').select('1');
    cy.get('select#createPais').select('1');
    cy.get('select#createCampeonato').select('1');
    cy.get('select#createEquipa1').select('1'); // Benfica
    cy.get('select#createEquipa2').select('2'); // Porto
    cy.get('input#createDataJogo').type('2026-05-10');
    cy.get('input#createGtr1').type('2');
    cy.get('input#createGtr2').type('0');
    cy.get('input#createGint1').type('1');
    cy.get('input#createGint2').type('0');

    cy.get('.modal-content form').submit();

    cy.wait('@createJogo');

    cy.get('.alert-success')
      .scrollIntoView()
      .should('contain.text', 'Jogo registado com sucesso');
  });

  it('Critério 7: Registo de Múltiplos Jogos via Clipboard', () => {
    cy.intercept('POST', '**/api/v1/jogos', {
      statusCode: 201,
      body: { id: 3 }
    }).as('createJogoBatch');

    cy.contains('button', 'Importar da Área de Transferência').click();
    cy.get('select#importEpoca').select('1');
    cy.get('select#importCampeonato').select('1');

    const texto = '2026-05-12 ; 2024/2025 ; Portugal ; Primeira Liga ; Benfica ; Porto ; 2 ; 1 ; 1 ; 0';
    cy.get('textarea#textoManual').clear().type(texto, { parseSpecialCharSequences: false });

    cy.get('.preview-table tbody tr').should('have.length', 1);
    cy.get('.preview-table tbody tr').contains('Benfica');
    cy.get('.preview-table tbody tr').contains('Porto');
    cy.get('.preview-table tbody tr').contains('Válido');

    cy.contains('button', 'Registar 1 Jogos').click();

    cy.wait('@createJogoBatch');

    cy.get('.alert-success')
      .scrollIntoView()
      .should('contain.text', '1 jogo registado com sucesso!');
  });
});
