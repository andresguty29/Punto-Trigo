/*
    Datos masivos de prueba - Punto Trigo
    -------------------------------------
    Agrega 200 productos y 150 insumos de inventario, con sus movimientos,
    para revisar como se ve el sistema con muchos registros.

    - Ejecutar despues de Seed_Datos_Prueba.sql (usa los proveedores activos
      que existan; si no hay ninguno, los registros quedan sin proveedor).
    - Se puede ejecutar varias veces: no duplica lo que ya existe.
    - Los productos creados tienen codigo MAS-0001 en adelante y los
      movimientos el motivo "Dato masivo de prueba".

    Para ocultar estos datos despues, sin borrar nada:

        UPDATE dbo.Producto_TB SET Id_Estado = 2 WHERE Codigo LIKE 'MAS-%';

        UPDATE dbo.Inventario_TB SET Id_Estado = 2
        WHERE Id_Inventario IN (SELECT Id_Inventario FROM dbo.MovimientoInventario_TB
                                WHERE Motivo = 'Dato masivo de prueba');
*/

SET NOCOUNT ON;
SET XACT_ABORT ON;
SET QUOTED_IDENTIFIER ON; -- Requerido por el indice filtrado de Producto_TB

BEGIN TRANSACTION;

-- Proveedores activos, numerados para repartirlos entre los registros
DECLARE @Proveedores TABLE (Numero INT IDENTITY(0,1), Id_Proveedor UNIQUEIDENTIFIER);
INSERT INTO @Proveedores (Id_Proveedor)
SELECT Id_Proveedor FROM dbo.Proveedor_TB WHERE Id_Estado = 1;

DECLARE @TotalProveedores INT = (SELECT COUNT(*) FROM @Proveedores);

-- ═══════════════════════════════════════════════════════
-- PRODUCTOS (20 tipos x 10 variedades = 200)
-- ═══════════════════════════════════════════════════════
;WITH Tipos (T, Tipo, Precio) AS (
    SELECT * FROM (VALUES
        (0, 'Pan', 800), (1, 'Baguette', 1200), (2, 'Croissant', 900), (3, 'Galleta', 400),
        (4, 'Torta', 8500), (5, 'Queque', 6500), (6, 'Empanada', 950), (7, 'Dona', 700),
        (8, 'Muffin', 850), (9, 'Rollo', 1100), (10, 'Enchilada', 900), (11, 'Pastel', 1300),
        (12, 'Brownie', 1000), (13, 'Cupcake', 950), (14, 'Trenza', 1050), (15, 'Oreja', 600),
        (16, 'Tartaleta', 1400), (17, 'Bollo', 500), (18, 'Cangrejo', 750), (19, 'Flauta', 800)
    ) v (T, Tipo, Precio)
),
Variedades (V, Variedad, Extra) AS (
    SELECT * FROM (VALUES
        (0, 'de vainilla', 0), (1, 'de chocolate', 250), (2, 'de queso', 200), (3, 'integral', 150),
        (4, 'de canela', 100), (5, 'de guayaba', 150), (6, 'de coco', 150), (7, 'de fresa', 200),
        (8, 'de dulce de leche', 300), (9, 'de la casa', 50)
    ) v (V, Variedad, Extra)
),
Nuevos AS (
    SELECT ROW_NUMBER() OVER (ORDER BY T, V) AS N,
           CONCAT(Tipo, ' ', Variedad) AS Nombre,
           Precio + Extra AS Precio
    FROM Tipos CROSS JOIN Variedades
)
INSERT INTO dbo.Producto_TB
    (Id_Producto, Id_Estado, Id_Proveedor, Nombre_Producto, Precio_Venta, Stock_Actual, Imagen_Path, Codigo)
SELECT NEWID(),
       CASE WHEN n.N % 17 = 0 THEN 2 ELSE 1 END,          -- algunos inactivos
       p.Id_Proveedor,
       n.Nombre,
       n.Precio,
       CASE WHEN n.N % 13 = 0 THEN 0 ELSE (n.N * 7) % 120 + 1 END, -- algunos sin stock
       NULL,
       CONCAT('MAS-', RIGHT(CONCAT('0000', n.N), 4))
FROM Nuevos n
LEFT JOIN @Proveedores p ON p.Numero = n.N % NULLIF(@TotalProveedores, 0)
WHERE NOT EXISTS (
    SELECT 1 FROM dbo.Producto_TB x
    WHERE x.Codigo = CONCAT('MAS-', RIGHT(CONCAT('0000', n.N), 4))
       OR x.Nombre_Producto = n.Nombre
);

PRINT CONCAT('Productos agregados: ', @@ROWCOUNT);

-- Ilustracion segun el tipo de producto (primera palabra del nombre).
-- Los archivos estan en Web/wwwroot/images/productos/muestra.
-- No reemplaza las imagenes que se hayan subido desde el sistema.
UPDATE dbo.Producto_TB
SET Imagen_Path = CONCAT('/images/productos/muestra/',
                         LOWER(LEFT(Nombre_Producto, CHARINDEX(' ', Nombre_Producto + ' ') - 1)), '.svg')
WHERE Codigo LIKE 'MAS-%' AND Imagen_Path IS NULL;

-- ═══════════════════════════════════════════════════════
-- INVENTARIO (25 insumos x 6 presentaciones = 150)
-- ═══════════════════════════════════════════════════════
DECLARE @Insumos TABLE (
    N INT, Id_Inventario UNIQUEIDENTIFIER, Nombre NVARCHAR(100), Unidad NVARCHAR(20),
    Stock DECIMAL(10,2), Minimo DECIMAL(10,2), Id_Proveedor UNIQUEIDENTIFIER
);

;WITH Bases (B, Base, Unidad) AS (
    SELECT * FROM (VALUES
        (0, 'Harina', 'kg'), (1, 'Azucar', 'kg'), (2, 'Sal', 'kg'), (3, 'Levadura', 'kg'),
        (4, 'Mantequilla', 'kg'), (5, 'Margarina', 'kg'), (6, 'Manteca', 'kg'), (7, 'Leche', 'L'),
        (8, 'Crema', 'L'), (9, 'Aceite', 'L'), (10, 'Huevos', 'unidad'), (11, 'Chocolate', 'kg'),
        (12, 'Cocoa', 'kg'), (13, 'Canela', 'g'), (14, 'Vainilla', 'ml'), (15, 'Queso', 'kg'),
        (16, 'Jalea', 'kg'), (17, 'Coco rallado', 'kg'), (18, 'Pasas', 'kg'), (19, 'Nueces', 'kg'),
        (20, 'Avena', 'kg'), (21, 'Miel', 'L'), (22, 'Polvo de hornear', 'kg'),
        (23, 'Dulce de leche', 'kg'), (24, 'Cajas de empaque', 'unidad')
    ) v (B, Base, Unidad)
),
Presentaciones (P, Presentacion) AS (
    SELECT * FROM (VALUES
        (0, 'estandar'), (1, 'premium'), (2, 'economica'), (3, 'importada'),
        (4, 'nacional'), (5, 'a granel')
    ) v (P, Presentacion)
),
Nuevos AS (
    SELECT ROW_NUMBER() OVER (ORDER BY B, P) AS N,
           CONCAT(Base, ' ', Presentacion) AS Nombre,
           Unidad
    FROM Bases CROSS JOIN Presentaciones
)
INSERT INTO @Insumos (N, Id_Inventario, Nombre, Unidad, Stock, Minimo, Id_Proveedor)
SELECT n.N, NEWID(), n.Nombre, n.Unidad,
       CASE WHEN n.N % 12 = 0 THEN 4 ELSE (n.N * 11) % 190 + 25 END, -- algunos bajo el minimo
       10 + n.N % 3 * 5,
       p.Id_Proveedor
FROM Nuevos n
LEFT JOIN @Proveedores p ON p.Numero = n.N % NULLIF(@TotalProveedores, 0)
WHERE NOT EXISTS (SELECT 1 FROM dbo.Inventario_TB x WHERE x.Nombre = n.Nombre);

INSERT INTO dbo.Inventario_TB (Id_Inventario, Nombre, Unidad, Stock_Actual, Stock_Minimo, Id_Proveedor, Id_Estado)
SELECT Id_Inventario, Nombre, Unidad, Stock, Minimo, Id_Proveedor, 1
FROM @Insumos;

PRINT CONCAT('Insumos agregados: ', @@ROWCOUNT);

-- ═══════════════════════════════════════════════════════
-- MOVIMIENTOS (solo de los insumos recien agregados)
-- ═══════════════════════════════════════════════════════
-- Una entrada por insumo; algunas ya vencidas para probar "Productos Vencidos"
INSERT INTO dbo.MovimientoInventario_TB
    (Id_Movimiento, Id_Inventario, Tipo, Cantidad, Fecha, Motivo, Id_Proveedor, Fecha_Vencimiento, Costo_Unitario)
SELECT NEWID(), Id_Inventario, 'Entrada', Stock,
       DATEADD(DAY, -(30 + N % 30), GETDATE()),
       'Dato masivo de prueba', Id_Proveedor,
       CASE WHEN N % 10 = 0 THEN DATEADD(DAY, -(N % 7 + 1), CAST(GETDATE() AS DATE))
            ELSE DATEADD(DAY, 30 + N % 200, CAST(GETDATE() AS DATE)) END,
       500 + (N * 37) % 4000
FROM @Insumos;

-- Historial largo en los primeros 5 insumos (para probar la paginacion).
-- Son pares de entrada y salida, asi que el stock no cambia.
;WITH Numeros AS (
    SELECT TOP (30) ROW_NUMBER() OVER (ORDER BY (SELECT NULL)) AS K FROM sys.all_objects
)
INSERT INTO dbo.MovimientoInventario_TB
    (Id_Movimiento, Id_Inventario, Tipo, Cantidad, Fecha, Motivo, Id_Proveedor)
SELECT NEWID(), i.Id_Inventario,
       CASE WHEN n.K % 2 = 1 THEN 'Entrada' ELSE 'Salida' END,
       (n.K + 1) / 2,
       DATEADD(HOUR, -(31 - n.K) * 12, GETDATE()),
       'Dato masivo de prueba', i.Id_Proveedor
FROM @Insumos i CROSS JOIN Numeros n
WHERE i.N <= 5;

COMMIT TRANSACTION;

PRINT 'Datos masivos cargados correctamente.';
