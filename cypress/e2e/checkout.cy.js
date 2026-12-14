/**
 * Suite de automatización E2E – Sauce Demo
 * Autor: Nicolás Ojeda – QA Analyst / QA Automation Jr
 *
 * Cobertura automatizada trazada a docs/casos-de-prueba-saucedemo.csv:
 * - Autenticación: login válido (TC-001), usuario bloqueado (TC-002), credenciales inválidas (TC-003), campos vacíos (TC-004)
 * - Catálogo: verificación de 6 productos (TC-005) y ordenamiento por precio ascendente (TC-006)
 * - Carrito: agregar (TC-008), quitar (TC-009) y múltiples productos (TC-010)
 * - Checkout: flujo E2E completo con validación aritmética de subtotal + impuestos = total (TC-011),
 *             validaciones negativas de campos obligatorios (TC-012) y cancelación preservando carrito (TC-013)
 *
 * Ejecución local: npm test (o npx cypress run --spec "cypress/e2e/checkout.cy.js")
 */

const parsePrice = (text) => {
  const match = text.match(/(\d+(?:\.\d{1,2})?)/);
  if (!match) {
    throw new Error(`No se pudo extraer un precio numérico de: "${text}"`);
  }
  return Number(match[1]);
};

describe('Sauce Demo - Suite E2E (Autenticación, Catálogo, Carrito y Checkout)', () => {
  beforeEach(() => {
    cy.visit('/');
  });

  context('Módulo de Autenticación', () => {
    it('TC-001: Login exitoso con usuario estándar', () => {
      cy.login('standard_user', 'secret_sauce');

      cy.url().should('include', '/inventory.html');
      cy.get('[data-test="title"]').should('have.text', 'Products');
      cy.get('.inventory_item').should('have.length', 6);
    });

    it('TC-002: Login bloqueado con usuario locked_out_user', () => {
      cy.login('locked_out_user', 'secret_sauce');

      cy.url().should('not.include', '/inventory.html');
      cy.get('[data-test="error"]')
        .should('be.visible')
        .and('contain.text', 'Sorry, this user has been locked out.');
    });

    it('TC-003: Login rechazado con credenciales inválidas', () => {
      cy.login('usuario_inexistente', 'password_incorrecto');

      cy.get('[data-test="error"]')
        .should('be.visible')
        .and('contain.text', 'Username and password do not match');
    });

    it('TC-004: Login rechazado con campos vacíos', () => {
      cy.login('', '');

      cy.get('[data-test="error"]')
        .should('be.visible')
        .and('contain.text', 'Username is required');
    });
  });

  context('Módulo de Catálogo', () => {
    beforeEach(() => {
      cy.login('standard_user', 'secret_sauce');
      cy.url().should('include', '/inventory.html');
    });

    it('TC-005: Visualización completa del catálogo de 6 productos', () => {
      cy.get('.inventory_item').should('have.length', 6).each(($item) => {
        cy.wrap($item).find('.inventory_item_name').invoke('text').should('not.be.empty');
        cy.wrap($item).find('.inventory_item_price').invoke('text').should('match', /^\$\d+\.\d{2}$/);
        cy.wrap($item)
          .find('img.inventory_item_img')
          .should('be.visible')
          .and(($img) => {
            expect($img[0].naturalWidth).to.be.greaterThan(0);
          });
        cy.wrap($item).find('button').should('contain.text', 'Add to cart');
      });
    });

    it('TC-006: Ordenamiento de productos por precio (menor a mayor)', () => {
      cy.get('[data-test="product-sort-container"]').select('lohi');

      cy.get('.inventory_item_price').then(($prices) => {
        const displayedPrices = [...$prices].map((el) => parsePrice(el.innerText));
        const expectedSorted = [...displayedPrices].sort((a, b) => a - b);

        expect(displayedPrices).to.have.length(6);
        expect(displayedPrices).to.deep.equal(expectedSorted);
      });
    });
  });

  context('Módulo de Carrito', () => {
    beforeEach(() => {
      cy.login('standard_user', 'secret_sauce');
      cy.url().should('include', '/inventory.html');
    });

    it('TC-008: Agregar un producto al carrito actualiza contador y botón', () => {
      cy.get('[data-test="add-to-cart-sauce-labs-backpack"]').click();
      cy.get('[data-test="shopping-cart-badge"]').should('have.text', '1');
      cy.get('[data-test="remove-sauce-labs-backpack"]').should('be.visible');
    });

    it('TC-009: Quitar un producto del carrito limpia el contador y restaura el botón', () => {
      cy.get('[data-test="add-to-cart-sauce-labs-backpack"]').click();
      cy.get('[data-test="shopping-cart-badge"]').should('have.text', '1');

      cy.get('[data-test="remove-sauce-labs-backpack"]').click();
      cy.get('[data-test="shopping-cart-badge"]').should('not.exist');
      cy.get('[data-test="add-to-cart-sauce-labs-backpack"]').should('be.visible');
    });

    it('TC-010: Agregar múltiples productos y verificar consistencia en el carrito', () => {
      cy.get('[data-test="add-to-cart-sauce-labs-backpack"]').click();
      cy.get('[data-test="add-to-cart-sauce-labs-bike-light"]').click();
      cy.get('[data-test="add-to-cart-sauce-labs-bolt-t-shirt"]').click();

      cy.get('[data-test="shopping-cart-badge"]').should('have.text', '3');
      cy.get('[data-test="shopping-cart-link"]').click();

      cy.url().should('include', '/cart.html');
      cy.get('.cart_item').should('have.length', 3);
      cy.contains('.inventory_item_name', 'Sauce Labs Backpack').should('be.visible');
      cy.contains('.inventory_item_name', 'Sauce Labs Bike Light').should('be.visible');
      cy.contains('.inventory_item_name', 'Sauce Labs Bolt T-Shirt').should('be.visible');
    });
  });

  context('Módulo de Checkout y Reglas de Negocio', () => {
    beforeEach(() => {
      cy.login('standard_user', 'secret_sauce');
      cy.url().should('include', '/inventory.html');
    });

    it('TC-011: Flujo completo de compra validando suma de ítems, subtotal + impuestos = total y confirmación', () => {
      // Agregar 2 productos para validar la suma dinámica de ítems y cálculo de impuestos
      cy.get('[data-test="add-to-cart-sauce-labs-backpack"]').click();
      cy.get('[data-test="add-to-cart-sauce-labs-bike-light"]').click();
      cy.get('[data-test="shopping-cart-badge"]').should('have.text', '2');

      // Ir al carrito y verificar ítems
      cy.get('[data-test="shopping-cart-link"]').click();
      cy.url().should('include', '/cart.html');
      cy.get('.cart_item').should('have.length', 2);

      // Checkout Step One: datos del cliente
      cy.get('[data-test="checkout"]').click();
      cy.url().should('include', '/checkout-step-one.html');
      cy.get('[data-test="firstName"]').type('Nicolás');
      cy.get('[data-test="lastName"]').type('Ojeda');
      cy.get('[data-test="postalCode"]').type('3400');
      cy.get('[data-test="continue"]').click();

      // Checkout Step Two: validación de reglas de negocio (ítems -> subtotal -> impuesto 8% -> total)
      cy.url().should('include', '/checkout-step-two.html');
      cy.get('.summary_info').should('be.visible');

      cy.get('.cart_item .inventory_item_price').then(($prices) => {
        const itemPrices = [...$prices].map((el) => parsePrice(el.innerText));
        const expectedSubtotal = Number(
          itemPrices.reduce((acc, price) => acc + price, 0).toFixed(2)
        );

        cy.get('[data-test="subtotal-label"]')
          .invoke('text')
          .then((subtotalText) => {
            const displayedSubtotal = parsePrice(subtotalText);
            expect(displayedSubtotal, 'Subtotal debe coincidir con la suma de los ítems').to.equal(
              expectedSubtotal
            );

            cy.get('[data-test="tax-label"]')
              .invoke('text')
              .then((taxText) => {
                const displayedTax = parsePrice(taxText);
                const expectedTax = Number((displayedSubtotal * 0.08).toFixed(2));
                expect(displayedTax, 'Impuesto debe corresponder al 8% del subtotal').to.equal(
                  expectedTax
                );

                cy.get('[data-test="total-label"]')
                  .invoke('text')
                  .then((totalText) => {
                    const displayedTotal = parsePrice(totalText);
                    const expectedTotal = Number((displayedSubtotal + displayedTax).toFixed(2));
                    expect(
                      displayedTotal,
                      'Total debe ser exactamente igual a Subtotal + Impuestos'
                    ).to.equal(expectedTotal);
                  });
              });
          });
      });

      // Finalizar compra y validar confirmación + vaciado de carrito
      cy.get('[data-test="finish"]').click();
      cy.url().should('include', '/checkout-complete.html');
      cy.get('[data-test="complete-header"]').should('have.text', 'Thank you for your order!');
      cy.get('[data-test="shopping-cart-badge"]').should('not.exist');
    });

    it('TC-012: Validación negativa de campos obligatorios en Checkout Step One', () => {
      cy.get('[data-test="add-to-cart-sauce-labs-backpack"]').click();
      cy.get('[data-test="shopping-cart-link"]').click();
      cy.get('[data-test="checkout"]').click();
      cy.url().should('include', '/checkout-step-one.html');

      // 1) Sin First Name
      cy.get('[data-test="lastName"]').type('Ojeda');
      cy.get('[data-test="postalCode"]').type('3400');
      cy.get('[data-test="continue"]').click();
      cy.get('[data-test="error"]')
        .should('be.visible')
        .and('contain.text', 'Error: First Name is required');

      // 2) Sin Last Name
      cy.get('[data-test="firstName"]').type('Nicolás');
      cy.get('[data-test="lastName"]').clear();
      cy.get('[data-test="continue"]').click();
      cy.get('[data-test="error"]')
        .should('be.visible')
        .and('contain.text', 'Error: Last Name is required');

      // 3) Sin Postal Code
      cy.get('[data-test="lastName"]').type('Ojeda');
      cy.get('[data-test="postalCode"]').clear();
      cy.get('[data-test="continue"]').click();
      cy.get('[data-test="error"]')
        .should('be.visible')
        .and('contain.text', 'Error: Postal Code is required');
    });

    it('TC-013: Cancelar checkout regresa al carrito sin perder los productos', () => {
      cy.get('[data-test="add-to-cart-sauce-labs-backpack"]').click();
      cy.get('[data-test="shopping-cart-link"]').click();
      cy.get('[data-test="checkout"]').click();
      cy.url().should('include', '/checkout-step-one.html');

      cy.get('[data-test="cancel"]').click();
      cy.url().should('include', '/cart.html');
      cy.get('.cart_item').should('have.length', 1);
      cy.contains('.inventory_item_name', 'Sauce Labs Backpack').should('be.visible');
      cy.get('[data-test="shopping-cart-badge"]').should('have.text', '1');
    });
  });
});
