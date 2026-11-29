CREATE PROCEDURE Anular_Compra
	@Id_Compra UNIQUEIDENTIFIER
AS
BEGIN
	SET NOCOUNT ON;
	SET XACT_ABORT ON;

	BEGIN TRANSACTION

		DECLARE @Estado INT, @Numero_Factura VARCHAR(50), @Id_Proveedor UNIQUEIDENTIFIER

		SELECT @Estado = Id_Estado, @Numero_Factura = Numero_Factura, @Id_Proveedor = Id_Proveedor
		FROM [dbo].[Compra_TB] WITH (UPDLOCK)
		WHERE Id_Compra = @Id_Compra

		IF @Estado = 2
		BEGIN
			ROLLBACK TRANSACTION
			RAISERROR('La compra ya se encuentra anulada.', 16, 1)
			RETURN
		END

		-- Cantidad total por insumo (una factura puede repetir un insumo en varias lineas)
		DECLARE @Detalle TABLE (Id_Inventario UNIQUEIDENTIFIER, Cantidad DECIMAL(10,2))

		INSERT INTO @Detalle
		SELECT Id_Inventario, SUM(Cantidad)
		FROM [dbo].[DetalleCompra_TB]
		WHERE Id_Compra = @Id_Compra
		GROUP BY Id_Inventario

		-- Si parte de lo comprado ya se consumio, no se puede revertir
		IF EXISTS (
			SELECT 1
			FROM [dbo].[Inventario_TB] inv WITH (UPDLOCK)
			INNER JOIN @Detalle d ON d.Id_Inventario = inv.Id_Inventario
			WHERE inv.Stock_Actual < d.Cantidad
		)
		BEGIN
			ROLLBACK TRANSACTION
			RAISERROR('No se puede anular: parte de los insumos de esta compra ya fue utilizada y el stock actual es insuficiente.', 16, 1)
			RETURN
		END

		UPDATE inv
		SET inv.Stock_Actual = inv.Stock_Actual - d.Cantidad
		FROM [dbo].[Inventario_TB] inv
		INNER JOIN @Detalle d ON d.Id_Inventario = inv.Id_Inventario

		-- La anulacion queda registrada en el historial de cada insumo
		INSERT INTO [dbo].[MovimientoInventario_TB]
			(Id_Movimiento, Id_Inventario, Tipo, Cantidad, Motivo, Id_Proveedor)
		SELECT NEWID(), Id_Inventario, 'Salida', Cantidad,
			   CONCAT('Anulacion de compra, factura ', @Numero_Factura), @Id_Proveedor
		FROM @Detalle

		UPDATE [dbo].[Compra_TB]
		SET Id_Estado = 2
		WHERE Id_Compra = @Id_Compra

	COMMIT TRANSACTION
END
