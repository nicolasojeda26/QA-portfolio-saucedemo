# Validación de Datos con SQL Server (T-SQL) aplicada a QA

**Autor:** Nicolás Ojeda – QA Analyst / QA Automation Jr (2 años de experiencia previa como desarrollador en GeneXus, SQL Server y APIs REST)

> En entornos reales de e-commerce y sistemas transaccionales, validar únicamente la UI no es suficiente: un flujo puede mostrar `"Thank you for your order!"` en pantalla mientras persiste datos inconsistentes en base de datos. Este documento muestra consultas reales de **SQL Server (T-SQL)** utilizadas en testing de integración, regresión y validación post-checkout sobre un modelo relacional equivalente al dominio de **Sauce Demo**.

---

## Modelo de datos de referencia

```text
Products     (ProductId PK, Sku, Name, UnitPrice, StockQuantity, IsActive)
Orders       (OrderId PK, CustomerId, FirstName, LastName, PostalCode,
              Status, Subtotal, TaxAmount, TotalAmount, CreatedAt, CompletedAt)
OrderItems   (OrderItemId PK, OrderId FK -> Orders, ProductId FK -> Products,
              Quantity, UnitPrice)
Payments     (PaymentId PK, OrderId FK -> Orders, PaymentStatus, Amount, ProcessedAt)
```

---

## 1. Integridad cabecera vs. detalle (`LEFT JOIN` + `GROUP BY` / `HAVING`)

**Objetivo QA:** Verificar que toda orden confirmada tenga al menos un ítem asociado y que el `Subtotal` almacenado en la cabecera (`Orders`) coincida exactamente con la suma de `Quantity * UnitPrice` en el detalle (`OrderItems`).

**Cuándo ejecutarla:** Después de pruebas E2E de checkout con múltiples ítems (`TC-010`, `TC-011`) o tras cambios en la lógica de carrito/facturación.

```sql
SELECT
    o.OrderId,
    o.Subtotal AS HeaderSubtotal,
    ISNULL(SUM(oi.Quantity * oi.UnitPrice), 0) AS DetailSubtotal,
    COUNT(oi.OrderItemId) AS ItemCount
FROM dbo.Orders AS o
LEFT JOIN dbo.OrderItems AS oi
    ON oi.OrderId = o.OrderId
WHERE o.Status = 'COMPLETED'
GROUP BY
    o.OrderId,
    o.Subtotal
HAVING
    COUNT(oi.OrderItemId) = 0
    OR ABS(o.Subtotal - ISNULL(SUM(oi.Quantity * oi.UnitPrice), 0)) > 0.001;
```

**Criterio de aceptación:** `0 filas`. Cualquier fila devuelta indica una orden huérfana sin detalle o una desincronización financiera entre cabecera y renglones.

---

## 2. Validación de cálculo de impuestos y total (`Subtotal + Tax = Total`)

**Objetivo QA:** Comprobar a nivel de base de datos la misma regla de negocio validada en `checkout-step-two` por Cypress: `TaxAmount` debe corresponder al 8% del `Subtotal` (redondeado a 2 decimales) y `TotalAmount` debe igualar `Subtotal + TaxAmount`.

**Cuándo ejecutarla:** En pruebas de regresión de checkout, promociones o actualizaciones de reglas impositivas.

```sql
SELECT
    o.OrderId,
    o.Subtotal,
    o.TaxAmount,
    CAST(ROUND(o.Subtotal * 0.08, 2) AS DECIMAL(10, 2)) AS ExpectedTax,
    o.TotalAmount,
    CAST(ROUND(o.Subtotal + o.TaxAmount, 2) AS DECIMAL(10, 2)) AS ExpectedTotal
FROM dbo.Orders AS o
WHERE o.Status IN ('PENDING_PAYMENT', 'COMPLETED')
  AND (
      ABS(o.TaxAmount - ROUND(o.Subtotal * 0.08, 2)) > 0.01
      OR ABS(o.TotalAmount - ROUND(o.Subtotal + o.TaxAmount, 2)) > 0.01
  );
```

**Criterio de aceptación:** `0 filas`. Permite detectar errores de redondeo flotante o inconsistencias entre frontend y backend.

---

## 3. Detección de duplicados (`GROUP BY` / `HAVING`)

**Objetivo QA:** Detectar (A) órdenes duplicadas por doble click en *Finish* o reintentos sin idempotencia en APIs REST dentro de una ventana de 60 segundos, y (B) productos repetidos en filas separadas dentro de la misma orden.

**Cuándo ejecutarla:** En pruebas de concurrencia, doble envío de formularios y reintentos de endpoints `POST /orders`.

```sql
-- 3A. Órdenes potencialmente duplicadas del mismo cliente y monto en <= 60 segundos
SELECT
    o1.CustomerId,
    o1.OrderId AS FirstOrderId,
    o2.OrderId AS DuplicateOrderId,
    o1.TotalAmount,
    DATEDIFF(SECOND, o1.CreatedAt, o2.CreatedAt) AS SecondsApart
FROM dbo.Orders AS o1
INNER JOIN dbo.Orders AS o2
    ON o1.CustomerId = o2.CustomerId
   AND o1.TotalAmount = o2.TotalAmount
   AND o1.OrderId < o2.OrderId
   AND ABS(DATEDIFF(SECOND, o1.CreatedAt, o2.CreatedAt)) <= 60
WHERE o1.Status <> 'CANCELLED'
  AND o2.Status <> 'CANCELLED';

-- 3B. Mismo producto duplicado en múltiples renglones dentro de la misma orden
SELECT
    oi.OrderId,
    oi.ProductId,
    COUNT(*) AS DuplicateRows
FROM dbo.OrderItems AS oi
GROUP BY
    oi.OrderId,
    oi.ProductId
HAVING COUNT(*) > 1;
```

**Criterio de aceptación:** `0 filas` en ambas consultas. Si aparecen filas en 3A, falta control de idempotencia; si aparecen en 3B, falta consolidar cantidades por `ProductId` o restricción `UNIQUE (OrderId, ProductId)`.

---

## 4. Control de inventario y validación de stock (`INNER JOIN` + agregación)

**Objetivo QA:** Verificar que ninguna venta haya dejado productos con stock negativo, ni órdenes confirmadas con productos inactivos o cantidades inválidas (`<= 0`).

**Cuándo ejecutarla:** Tras pruebas de checkout concurrente, cancelaciones o ajustes de stock.

```sql
-- 4A. Productos con stock negativo o inconsistente
SELECT
    p.ProductId,
    p.Sku,
    p.Name,
    p.StockQuantity
FROM dbo.Products AS p
WHERE p.StockQuantity < 0;

-- 4B. Órdenes confirmadas que incluyen productos inactivos o cantidades <= 0
SELECT
    o.OrderId,
    p.ProductId,
    p.Sku,
    p.IsActive,
    oi.Quantity,
    oi.UnitPrice
FROM dbo.Orders AS o
INNER JOIN dbo.OrderItems AS oi
    ON oi.OrderId = o.OrderId
INNER JOIN dbo.Products AS p
    ON p.ProductId = oi.ProductId
WHERE o.Status = 'COMPLETED'
  AND (
      p.IsActive = 0
      OR oi.Quantity <= 0
      OR oi.UnitPrice <= 0
  );
```

**Criterio de aceptación:** `0 filas`. Garantiza que las reglas de stock y catálogo activo se respeten también en persistencia.

---

## 5. Control de estados y consistencia con pagos (`LEFT JOIN` / `CASE`)

**Objetivo QA:** Identificar estados imposibles o transiciones inválidas entre `Orders` y `Payments` (por ejemplo: orden `COMPLETED` sin pago `APPROVED`, orden `CANCELLED` con cobro aprobado, o fecha de finalización anterior a la creación).

**Cuándo ejecutarla:** En pruebas de integración con pasarelas de pago, timeouts de red y flujos de cancelación (`TC-013`).

```sql
SELECT
    o.OrderId,
    o.Status AS OrderStatus,
    p.PaymentStatus,
    o.TotalAmount AS OrderTotal,
    p.Amount AS PaidAmount,
    o.CreatedAt,
    o.CompletedAt,
    CASE
        WHEN o.Status = 'COMPLETED' AND ISNULL(p.PaymentStatus, '') <> 'APPROVED'
            THEN 'Orden completada sin pago aprobado'
        WHEN o.Status = 'CANCELLED' AND p.PaymentStatus = 'APPROVED'
            THEN 'Orden cancelada con pago aprobado'
        WHEN p.PaymentStatus = 'APPROVED' AND ABS(o.TotalAmount - p.Amount) > 0.01
            THEN 'Monto cobrado difiere del total de la orden'
        WHEN o.CompletedAt IS NOT NULL AND o.CompletedAt < o.CreatedAt
            THEN 'Fecha de finalización anterior a la creación'
        WHEN o.Status = 'COMPLETED' AND o.CompletedAt IS NULL
            THEN 'Orden completada sin timestamp CompletedAt'
    END AS InconsistencyReason
FROM dbo.Orders AS o
LEFT JOIN dbo.Payments AS p
    ON p.OrderId = o.OrderId
WHERE (o.Status = 'COMPLETED' AND ISNULL(p.PaymentStatus, '') <> 'APPROVED')
   OR (o.Status = 'CANCELLED' AND p.PaymentStatus = 'APPROVED')
   OR (p.PaymentStatus = 'APPROVED' AND ABS(o.TotalAmount - p.Amount) > 0.01)
   OR (o.CompletedAt IS NOT NULL AND o.CompletedAt < o.CreatedAt)
   OR (o.Status = 'COMPLETED' AND o.CompletedAt IS NULL);
```

**Criterio de aceptación:** `0 filas`. Cada fila incluye un diagnóstico explícito en `InconsistencyReason` listo para adjuntar en un reporte de bug.

---

## 6. Validación de obligatoriedad de datos en backend (correlación con `TC-012`)

**Objetivo QA:** Asegurar que los campos obligatorios validados en UI (`FirstName`, `LastName`, `PostalCode`) tampoco puedan persistirse nulos o en blanco al consumir directamente la API REST (bypass de validaciones de frontend).

**Cuándo ejecutarla:** Después de pruebas negativas de API (Postman/REST) o cambios en validadores de backend.

```sql
SELECT
    o.OrderId,
    o.Status,
    o.FirstName,
    o.LastName,
    o.PostalCode,
    o.CreatedAt
FROM dbo.Orders AS o
WHERE o.Status IN ('PENDING_PAYMENT', 'COMPLETED')
  AND (
      NULLIF(LTRIM(RTRIM(o.FirstName)), '') IS NULL
      OR NULLIF(LTRIM(RTRIM(o.LastName)), '') IS NULL
      OR NULLIF(LTRIM(RTRIM(o.PostalCode)), '') IS NULL
  );
```

**Criterio de aceptación:** `0 filas`. Confirma que las validaciones críticas de negocio están aplicadas tanto en la interfaz como en la capa de servidor/base de datos.
