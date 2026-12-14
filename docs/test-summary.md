# Test Summary Report – Sauce Demo

**Proyecto:** Sauce Demo (https://www.saucedemo.com)  
**Autor:** Nicolás Ojeda – QA Analyst / QA Automation Jr  
**Fecha de ejecución:** 2026-12-13  
**Entorno verificado:** Windows 11 · Node.js v24.20.0 · Cypress 13.17.0 (Electron 118 headless) + CI GitHub Actions (Chrome headless en Ubuntu)

---

## 1. Resumen ejecutivo

Se ejecutó el **100% de los 15 casos de prueba planificados** sobre el ambiente en vivo de Sauce Demo, combinando una suite E2E automatizada en Cypress para los flujos funcionales/negativos críticos y ejecución exploratoria dirigida sobre los perfiles especiales de prueba (`problem_user`, `performance_glitch_user`, `error_user`).

| Métrica | Valor | Porcentaje |
|---|---:|---:|
| **Casos planificados** | 15 | 100% |
| **Casos ejecutados** | 15 | 100% |
| **Casos automatizados (Cypress E2E)** | 12 | 80% |
| **Casos exploratorios verificados en vivo** | 3 | 20% |
| **Pasaron (flujo `standard_user` + validaciones negativas)** | 12 | 80% |
| **Fallaron (defectos intencionales confirmados en perfiles especiales)** | 3 | 20% |
| **Bloqueados / No ejecutados** | 0 | 0% |

> **Nota sobre criterios de evaluación:** Los 3 casos marcados como `Falló (Bug intencional)` corresponden a defectos sembrados deliberadamente por Sauce Demo en `problem_user`, `performance_glitch_user` y `error_user`. En el flujo de negocio estándar (`standard_user` y validaciones de seguridad/formulario), el **100% de los casos (12/12)** pasó sin errores.

---

## 2. Cobertura por módulo

| Módulo | Casos | Automatizados (Cypress) | Exploratorios | Pasaron | Fallaron (Bug intencional) |
|---|---:|---:|---:|---:|---:|
| **Login** (`TC-001` a `TC-004`) | 4 | 4 | 0 | 4 | 0 |
| **Catálogo** (`TC-005` a `TC-007`) | 3 | 2 | 1 | 2 | 1 (`BUG-001`) |
| **Carrito** (`TC-008` a `TC-010`) | 3 | 3 | 0 | 3 | 0 |
| **Checkout** (`TC-011` a `TC-013`, `TC-015`) | 4 | 3 | 1 | 3 | 1 (`error_user`) |
| **Rendimiento** (`TC-014`) | 1 | 0 | 1 | 0 | 1 (`performance_glitch_user`) |
| **Total** | **15** | **12** | **3** | **12** | **3** |

---

## 3. Validaciones de negocio automatizadas en Cypress

La suite [`cypress/e2e/checkout.cy.js`](../cypress/e2e/checkout.cy.js) utiliza el custom command `cy.login(username, password)` definido en [`cypress/support/commands.js`](../cypress/support/commands.js), selectores estables `data-test` y valida:

- **Autenticación positiva y negativa:** acceso correcto con `standard_user`, bloqueo explícito para `locked_out_user`, rechazo de credenciales inválidas y validación de campos vacíos.
- **Integridad del catálogo:** existencia de los 6 productos, precios en formato `$XX.XX`, imágenes efectivamente cargadas (`naturalWidth > 0`) y ordenamiento numérico real ascendente (`Price (low to high)`).
- **Gestión de carrito:** actualización del badge, transición de botones `Add to cart` / `Remove` y persistencia al agregar múltiples ítems.
- **Cálculo financiero en Checkout (`checkout-step-two`):** extracción dinámica de precios de los productos agregados, verificación de `SUM(ítems) === Subtotal`, cálculo del impuesto del 8% (`ROUND(Subtotal * 0.08, 2) === Tax`), validación exacta de `Subtotal + Tax === Total`, confirmación final (`Thank you for your order!`) y vaciado del carrito.
- **Validaciones negativas y cancelación:** mensajes de error individuales para `First Name`, `Last Name` y `Postal Code` vacíos, y preservación del carrito al cancelar en `checkout-step-one`.

---

## 4. Defectos y hallazgos verificados en vivo

| Ref / Caso | Perfil | Severidad | Comportamiento observado el 2026-12-13 | Artefacto |
|---|---|---|---|---|
| **`BUG-001`** (`TC-007`) | `problem_user` | Media | Las 6 imágenes del catálogo cargan el mismo asset `/assets/sl-404-Cq1a9k9X.jpg` (perro) en vez de la imagen de cada producto. | [`docs/bugs/BUG-001.md`](./bugs/BUG-001.md) |
| **`TC-014`** | `performance_glitch_user` | Baja | El inicio de sesión hasta `/inventory.html` demoró **5,927 ms** frente a **842 ms** de `standard_user` (~7x más lento, ~5 s de demora artificial). | [`docs/casos-de-prueba-saucedemo.csv`](./casos-de-prueba-saucedemo.csv) |
| **`TC-015`** | `error_user` | Alta (en ese perfil) | En `checkout-step-one`, tipear en `Last Name` lanza `TypeError: Cannot read properties of undefined (reading 'value')` y el campo permanece vacío; en `checkout-step-two`, click en `Finish` lanza `TypeError: Da.cesetRart is not a function` impidiendo finalizar la compra. | [`docs/casos-de-prueba-saucedemo.csv`](./casos-de-prueba-saucedemo.csv) |

---

## 5. Riesgos residuales y recomendación

- **Flujo productivo estándar (`standard_user`):** **Apto** — 12/12 casos críticos automatizados en verde, incluyendo integridad de precios e impuestos.
- **Limitaciones del ambiente demo:** Sauce Demo no expone una base de datos real ni API REST pública persistente; por ello, las validaciones de backend/persistencia se complementan de forma demostrativa con consultas T-SQL reales en [`docs/sql-validation-examples.md`](./sql-validation-examples.md).

---

## 6. Enlaces a artefactos

- Plan de pruebas: [`test-plan-saucedemo.md`](../test-plan-saucedemo.md)
- Matriz de 15 casos de prueba: [`docs/casos-de-prueba-saucedemo.csv`](./casos-de-prueba-saucedemo.csv)
- Reporte de defecto con evidencia: [`docs/bugs/BUG-001.md`](./bugs/BUG-001.md)
- Suite E2E Cypress: [`cypress/e2e/checkout.cy.js`](../cypress/e2e/checkout.cy.js)
- Pipeline CI GitHub Actions: [`.github/workflows/cypress.yml`](../.github/workflows/cypress.yml)
- Validación de datos SQL Server: [`docs/sql-validation-examples.md`](./sql-validation-examples.md)
