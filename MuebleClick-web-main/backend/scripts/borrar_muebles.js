/**
 * Script: borrar_muebles.js
 * Descripción: Elimina ÚNICAMENTE los productos (muebles) de la base de datos.
 *              No toca: Usuarios, Mueblerías, Sucursales, Roles.
 *
 * Uso:
 *   node scripts/borrar_muebles.js
 */

const pool = require('../db');

async function borrarMuebles() {
    const client = await pool.connect();
    try {
        console.log('🧹 Eliminando productos (muebles) de la base de datos...\n');
        await client.query('BEGIN');

        // Eliminar primero las dependencias para evitar problemas de FK
        const delDetalle = await client.query('DELETE FROM Detalle_Venta');
        console.log(`   ✅ Detalle_Venta: ${delDetalle.rowCount} filas eliminadas`);

        const delInv = await client.query('DELETE FROM Inventario');
        console.log(`   ✅ Inventario: ${delInv.rowCount} filas eliminadas`);

        const delDeseos = await client.query('DELETE FROM Lista_Deseos');
        console.log(`   ✅ Lista_Deseos: ${delDeseos.rowCount} filas eliminadas`);

        const delProd = await client.query('DELETE FROM Productos');
        console.log(`   ✅ Productos: ${delProd.rowCount} filas eliminadas`);

        // Reiniciar secuencia de productos
        try {
            await client.query('ALTER SEQUENCE productos_id_producto_seq RESTART WITH 1');
            console.log('   ✅ Secuencia productos_id_producto_seq reiniciada');
        } catch (err) {
            console.log('   ⚠️  No se pudo reiniciar la secuencia (puede no existir):', err.message);
        }

        await client.query('COMMIT');
        console.log('\n✅ Muebles eliminados exitosamente.');
    } catch (err) {
        await client.query('ROLLBACK');
        console.error('❌ Error al borrar muebles:', err.message);
        process.exitCode = 1;
    } finally {
        client.release();
        await pool.end();
    }
}

borrarMuebles();
