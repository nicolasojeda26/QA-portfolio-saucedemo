/**
 * Custom Commands de Cypress – Sauce Demo
 * Autor: Nicolás Ojeda – QA Analyst / QA Automation Jr
 */

/**
 * Inicia sesión en Sauce Demo completando credenciales y haciendo click en Login.
 * Soporta credenciales vacías para pruebas negativas.
 *
 * @param {string} [username] - Nombre de usuario (ej. 'standard_user')
 * @param {string} [password] - Contraseña (ej. 'secret_sauce')
 */
Cypress.Commands.add('login', (username, password) => {
  if (username) {
    cy.get('[data-test="username"]').clear().type(username);
  }
  if (password) {
    cy.get('[data-test="password"]').clear().type(password, { log: false });
  }
  cy.get('[data-test="login-button"]').click();
});
