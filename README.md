# Portafolio QA – Nicolás Ojeda

[![Cypress E2E Tests](https://github.com/nicolasojeda26/QA-portfolio-saucedemo/actions/workflows/cypress.yml/badge.svg)](https://github.com/nicolasojeda26/QA-portfolio-saucedemo/actions/workflows/cypress.yml)

**QA Analyst / QA Automation Jr (Cypress)** y **Analista Programador en Sistemas (UNNE)**, con **2 años de experiencia previa como desarrollador** trabajando con **GeneXus, SQL Server y APIs REST**.

Este repositorio muestra un ciclo completo de aseguramiento de calidad aplicado sobre [Sauce Demo](https://www.saucedemo.com), combinando planificación de pruebas, casos trazables legibles directamente en GitHub, reporte de defectos con evidencia real, automatización E2E ejecutable con **Cypress + GitHub Actions** y consultas de validación de integridad en **SQL Server**.

---

## 📂 Contenido del repositorio

| Artefacto | Descripción |
|---|---|
| [`test-plan-saucedemo.md`](./test-plan-saucedemo.md) | Plan de pruebas: alcance, estrategia, usuarios de prueba, criterios de entrada/salida y riesgos |
| [`docs/casos-de-prueba-saucedemo.csv`](./docs/casos-de-prueba-saucedemo.csv) | 15 casos de prueba funcionales, negativos y exploratorios con trazabilidad y resultados verificados |
| [`docs/bugs/BUG-001.md`](./docs/bugs/BUG-001.md) | Reporte de defecto con formato estándar de industria, análisis técnico y captura de evidencia |
| [`docs/test-summary.md`](./docs/test-summary.md) | Resumen ejecutivo de ejecución (cobertura manual, exploratoria y automatizada E2E) |
| [`docs/sql-validation-examples.md`](./docs/sql-validation-examples.md) | 6 consultas SQL Server (T-SQL) aplicadas a QA: integridad cabecera/detalle, totales, duplicados, stock y estados |
| [`cypress/e2e/checkout.cy.js`](./cypress/e2e/checkout.cy.js) | Suite E2E ejecutable en Cypress con custom command `cy.login` y validaciones de reglas de negocio (`subtotal + impuestos = total`) |
| [`.github/workflows/cypress.yml`](./.github/workflows/cypress.yml) | Pipeline de CI en GitHub Actions (Chrome headless en cada push/PR + artifacts de screenshots/videos ante fallos) |

---

## 🛠️ Skills demostrados

- Diseño de Test Plans, matrices de prueba y trazabilidad de casos manuales y automatizados
- Testing funcional, negativo, de regresión y exploratorio sobre perfiles con defectos intencionales
- Documentación de bugs con formato profesional (severidad, prioridad, entorno, precondiciones, pasos reproducibles y evidencia)
- Automatización E2E con **Cypress** (`baseUrl`, custom commands, selectores `data-test`, validaciones aritméticas de checkout)
- Integración continua con **GitHub Actions** y diagnóstico mediante artifacts (screenshots/videos)
- Validación de datos backend con **SQL Server (T-SQL)** y criterio técnico respaldado por experiencia previa en desarrollo (**GeneXus, SQL Server, APIs REST**)

---

## 🚀 Cómo ejecutar la suite E2E localmente

### Requisitos previos
- [Node.js](https://nodejs.org/) v20 o superior (incluye `npm`)

### Pasos

```bash
# 1. Clonar el repositorio
git clone https://github.com/nicolasojeda26/QA-portfolio-saucedemo.git
cd QA-portfolio-saucedemo

# 2. Instalar dependencias
npm ci

# 3. Ejecutar la suite completa en modo headless
npm test

# (Opcional) Abrir el Test Runner interactivo de Cypress
npm run cy:open
```

---

## 🎯 Hoja de ruta

- [x] Documentar Test Plan, 15 casos de prueba en formato GitHub-friendly (`.csv`) y reporte de defecto (`BUG-001.md`)
- [x] Agregar reporte de ejecución (`docs/test-summary.md`) con cobertura real verificada
- [x] Estructurar proyecto Cypress ejecutable con custom commands y validaciones de negocio
- [x] Integrar ejecución automatizada en CI con GitHub Actions
- [x] Incorporar ejemplos de validación de datos en SQL Server aplicados a QA
- [ ] Sumar colección de pruebas de API REST (Postman / Newman) integrada al pipeline

---

📧 Contacto: ojedanicolas1b@gmail.com · 🔗 LinkedIn: [Nicolás Ojeda](https://www.linkedin.com/in/nicolas-ojeda-634235256/)
