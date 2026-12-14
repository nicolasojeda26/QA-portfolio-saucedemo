# Test Plan – Sauce Demo E-commerce

**Proyecto:** Sauce Demo (https://www.saucedemo.com)  
**Autor:** Nicolás Ojeda – QA Analyst / QA Automation Jr  
**Fecha de creación:** Agosto 2026  
**Última actualización:** Diciembre 2026  
**Versión:** 1.1

---

## 1. Introducción

Este documento define la estrategia de pruebas para la aplicación web **Sauce Demo**, un sitio de e-commerce utilizado como entorno de práctica de QA. El objetivo es validar el correcto funcionamiento de los flujos críticos de negocio: autenticación, catálogo de productos, carrito de compras y proceso de checkout, así como documentar defectos y automatizar las validaciones principales con Cypress e integración continua (CI).

Este Test Plan forma parte de un portafolio profesional de QA orientado a demostrar criterio de diseño de pruebas, trazabilidad entre casos manuales y automatizados, documentación técnica de defectos y validación de integridad de datos.

## 2. Alcance

### 2.1 Dentro del alcance
- Módulo de Login (autenticación de usuarios válidos, bloqueados y validaciones negativas)
- Listado, visualización y ordenamiento de productos en el catálogo
- Carrito de compras (agregar, quitar, múltiples ítems y consistencia del contador)
- Proceso de Checkout (datos del cliente, validaciones negativas de campos obligatorios, resumen de compra con cálculo de subtotal + impuestos = total, cancelación y finalización)
- Validación de perfiles especiales de prueba (`standard_user`, `locked_out_user`, `problem_user`, `performance_glitch_user`, `error_user`)

### 2.2 Fuera del alcance
- Pruebas de carga y estrés a nivel de infraestructura
- Pruebas de seguridad ofensiva (penetration testing)
- Compatibilidad con navegadores legacy (IE11 o inferior)

## 3. Estrategia de pruebas

| Tipo de prueba | Aplica | Herramienta / Evidencia |
|---|---|---|
| Funcional (manual) | Sí | Ejecución sobre [casos-de-prueba-saucedemo.csv](./docs/casos-de-prueba-saucedemo.csv) |
| Exploratoria | Sí | Sesiones dirigidas sobre usuarios con defectos/latencia (`problem_user`, `performance_glitch_user`, `error_user`) |
| Regresión | Sí | Re-ejecución automática en cada push/PR mediante GitHub Actions |
| Automatizada (E2E) | Sí (flujo crítico y validaciones negativas) | Cypress ([`cypress/e2e/checkout.cy.js`](./cypress/e2e/checkout.cy.js)) |
| Validación de datos (referencia backend) | Complementaria | Consultas T-SQL aplicadas a e-commerce ([`docs/sql-validation-examples.md`](./docs/sql-validation-examples.md)) |
| Usabilidad | Parcial | Observación durante ejecución manual/exploratoria |

## 4. Usuarios de prueba

Sauce Demo provee usuarios predefinidos, cada uno pensado para exponer comportamientos distintos:

| Usuario | Comportamiento esperado |
|---|---|
| `standard_user` | Flujo normal sin errores |
| `locked_out_user` | Debe ser bloqueado al intentar loguearse |
| `problem_user` | Presenta bugs visuales/funcionales intencionales |
| `performance_glitch_user` | Presenta demoras de carga anormales |
| `error_user` | Presenta errores en checkout |
| `visual_user` | Presenta diferencias visuales sutiles |

*(Contraseña para todos: `secret_sauce`)*

## 5. Ambiente de pruebas

- **URL:** https://www.saucedemo.com
- **Navegadores:** Chrome / Electron (CI headless en Ubuntu vía GitHub Actions y ejecución local)
- **Resoluciones:** Desktop 1280x720 (Cypress) / 1920x1080 (manual), Mobile 375x667 (simulado)
- **Datos de prueba:** Usuarios predefinidos del sistema (ver sección 4)

## 6. Criterios de entrada y salida

**Criterios de entrada:**
- Ambiente accesible y estable (`HTTP 200` en `https://www.saucedemo.com`)
- Casos de prueba diseñados y revisados
- Suite de automatización ejecutable localmente y en CI

**Criterios de salida:**
- 100% de los casos críticos ejecutados con resultado documentado
- Suite E2E de Cypress en verde en ejecución local y CI
- Sin bugs críticos o bloqueantes abiertos sin triage
- Reporte de resultados documentado ([`docs/test-summary.md`](./docs/test-summary.md))

## 7. Entregables

- Casos de prueba trazables: [`docs/casos-de-prueba-saucedemo.csv`](./docs/casos-de-prueba-saucedemo.csv)
- Reporte de defecto documentado con evidencia: [`docs/bugs/BUG-001.md`](./docs/bugs/BUG-001.md)
- Suite de automatización E2E en Cypress: [`cypress/e2e/checkout.cy.js`](./cypress/e2e/checkout.cy.js)
- Pipeline de CI en GitHub Actions: [`.github/workflows/cypress.yml`](./.github/workflows/cypress.yml)
- Resumen de ejecución (Test Summary Report): [`docs/test-summary.md`](./docs/test-summary.md)
- Ejemplos de validación de datos en SQL Server: [`docs/sql-validation-examples.md`](./docs/sql-validation-examples.md)

## 8. Riesgos

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Comportamientos intencionalmente rotos en usuarios `problem`/`error` pueden confundirse con bugs reales del sistema base | Medio | Documentar claramente qué usuario se usó en cada caso y separar fallos intencionales del flujo `standard_user` |
| La aplicación pública de demo puede cambiar o presentar latencia sin aviso | Bajo | Versionar capturas de pantalla, fechas reales de ejecución y timeouts controlados en Cypress |
| Dependencia de selectores frágiles de CSS en automatización | Medio | Priorizar atributos estables `data-test` provistos por la aplicación |
