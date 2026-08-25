describe('US 3.5: Gestão de Perfil de Utilizador', () => {
  beforeEach(() => {
    // Interceptar rotas de utilizador reutilizadas (PUT /{id} e DELETE /{id})
    cy.intercept('PUT', '**/api/v1/utilizadores/2', (req) => {
      if (req.body.nome) {
        req.reply({
          statusCode: 200,
          body: {
            id: 2,
            nome: req.body.nome,
            email: 'user@teste.com',
            role: 'USER',
          },
        });
      } else if (req.body.password) {
        if (req.body.currentPassword === 'Errada123') {
          req.reply({
            statusCode: 400,
            body: { error: 'Palavra-passe atual incorreta.' },
          });
        } else {
          req.reply({
            statusCode: 200,
            body: {
              id: 2,
              nome: 'Utilizador Teste',
              email: 'user@teste.com',
              role: 'USER',
            },
          });
        }
      }
    }).as('updateUtilizador');

    cy.intercept('DELETE', '**/api/v1/utilizadores/2', (req) => {
      if (req.body.password === 'passIncorreta') {
        req.reply({
          statusCode: 400,
          body: { error: 'Palavra-passe de confirmação incorreta.' },
        });
      } else {
        req.reply({
          statusCode: 200,
          body: { message: 'Utilizador removido com sucesso' },
        });
      }
    }).as('deleteUtilizador');

    // Simular autenticação no localStorage antes do carregamento da página
    cy.visit('/perfil', {
      onBeforeLoad(win) {
        win.localStorage.setItem('userName', 'Utilizador Teste');
        win.localStorage.setItem('userRole', 'USER');
        win.localStorage.setItem('userId', '2');
        win.localStorage.setItem('token', 'fake-jwt-token-user');
      },
    });
  });

  it('Critério 1: Alteração do Nome de Utilizador - deve atualizar nome', () => {
    cy.get('input#inputNome').should('have.value', 'Utilizador Teste');
    cy.get('input#inputNome').clear().type('Novo Nome Perfil');
    cy.get('button#btn-guardar-nome').click();

    cy.wait('@updateUtilizador');
    cy.contains('.alert-success', 'Perfil atualizado com sucesso!').scrollIntoView().should('be.visible');
  });

  it('Critério 2: Alteração de Palavra-passe - exibe erro com password atual incorreta', () => {
    cy.get('input#inputPassAtual').type('Errada123');
    cy.get('input#inputNovaPass').type('NovaPass123');
    cy.get('input#inputConfirmaPass').type('NovaPass123');
    cy.get('button#btn-alterar-pass').click();

    cy.wait('@updateUtilizador');
    cy.contains('.alert-danger', 'Palavra-passe atual incorreta.').scrollIntoView().should('be.visible');
  });

  it('Critério 3: Eliminação de Conta - modal crítico de confirmação e redirecionamento', () => {
    cy.get('button#btn-abrir-modal-eliminar').click();
    cy.get('.modal-card').should('be.visible');

    // Tentar com password errada
    cy.get('input#passwordConfirmEliminar').type('passIncorreta');
    cy.get('button#btn-confirmar-eliminar').click();

    cy.wait('@deleteUtilizador');
    cy.contains('.alert-danger', 'Palavra-passe de confirmação incorreta.').scrollIntoView().should('be.visible');

    // Tentar com password correta
    cy.get('input#passwordConfirmEliminar').clear().type('PassCorreta123');
    cy.get('button#btn-confirmar-eliminar').click();

    cy.wait('@deleteUtilizador');
    cy.url().should('include', '/inicio');
  });
});
