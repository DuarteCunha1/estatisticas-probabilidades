describe('Registo de Utilizador (E2E)', () => {
  beforeEach(() => {
    cy.visit('/register');
  });

  it('Cenário: Tentar submeter o formulário de registo completamente vazio', () => {
    // Verificar se os campos têm atributos 'required' e se o formulário não é submetido
    cy.get('input#nome').should('have.attr', 'required');
    cy.get('input#email').should('have.attr', 'required');
    cy.get('input#password').should('have.attr', 'required');
    cy.get('input#passwordConfirmation').should('have.attr', 'required');
    
    // Opcionalmente, verificar se o botão "Criar Conta" está desativado
    cy.get('button#btn-register-submit').should('be.disabled');
  });

  it('Cenário: Tentar registar com um email que já existe (Erro de Conflito)', () => {
    // Intercetar o pedido POST de registo para simular o erro 409
    cy.intercept('POST', '**/auth/register', {
      statusCode: 409,
      body: { error: 'Este email já se encontra associado a uma conta' }
    }).as('registerConflict');

    cy.get('input#nome').type('Utilizador Teste');
    cy.get('input#email').type('test@example.com');
    cy.get('input#password').type('password123');
    cy.get('input#passwordConfirmation').type('password123');

    cy.get('button#btn-register-submit').should('not.be.disabled').click();

    cy.wait('@registerConflict');

    // Verificar se a mensagem de erro correspondente é exibida na página
    cy.get('#register-error')
      .scrollIntoView()
      .should('be.visible')
      .should('contain.text', 'Este email já se encontra associado a uma conta');
  });

  it('Cenário: Password Curta', () => {
    cy.get('input#nome').type('Utilizador Teste');
    cy.get('input#email').type('novo_user@email.com');
    cy.get('input#password').type('12345');
    cy.get('input#passwordConfirmation').type('12345');

    cy.get('button#btn-register-submit').click();

    // Verificar se exibe o erro correspondente
    cy.get('#register-error')
      .scrollIntoView()
      .should('be.visible')
      .should('contain.text', 'A password deve ter no mínimo 8 caracteres.');
  });

  it('Cenário: Passwords não coincidem', () => {
    cy.get('input#nome').type('Utilizador Teste');
    cy.get('input#email').type('novo_user@email.com');
    cy.get('input#password').type('password123');
    cy.get('input#passwordConfirmation').type('password456');

    cy.get('button#btn-register-submit').click();

    // Verificar se exibe o erro correspondente
    cy.get('#register-error')
      .scrollIntoView()
      .should('be.visible')
      .should('contain.text', 'As passwords não coincidem.');
  });

  it('Cenário: Testar o fluxo completo de um registo bem-sucedido', () => {
    // Intercetar o pedido POST de registo com sucesso
    cy.intercept('POST', '**/auth/register', {
      statusCode: 201,
      body: { id: 123, nome: 'Novo Utilizador', email: 'novo_user@email.com', role: 'USER' }
    }).as('registerSuccess');

    cy.get('input#nome').type('Novo Utilizador');
    cy.get('input#email').type('novo_user@email.com');
    cy.get('input#password').type('password123');
    cy.get('input#passwordConfirmation').type('password123');

    cy.get('button#btn-register-submit').click();

    cy.wait('@registerSuccess');

    // Verificar se exibe mensagem de sucesso
    cy.get('#register-success')
      .should('be.visible')
      .should('contain.text', 'Conta criada com sucesso! Faça login para continuar');

    // Garantir redirecionamento para login
    cy.url().should('include', '/login');
  });
});
