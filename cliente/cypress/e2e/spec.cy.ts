describe('Layout Principal (Smoke Test)', () => {
  it('Deve exibir os componentes principais do layout', () => {
    cy.visit('/');

    cy.get('app-header').should('be.visible').contains('Estatísticas e Probabilidades');

    cy.get('app-menu').should('be.visible');

    cy.get('main.content router-outlet').should('exist');

    cy.get('app-footer').should('be.visible').contains(`© ${new Date().getFullYear()}`);
  });
});
