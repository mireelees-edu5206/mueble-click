/**
 * Script: generar_muebles.js
 * Descripción: Agrega MUCHOS productos (muebles) a las mueblerías YA EXISTENTES
 *              en la base de datos, usando las fotos de:
 *                - public/images/**
 *                - public/mueblerias/**
 *              Cada mueblería recibe entre MIN_PER_MUEBLERIA y MAX_PER_MUEBLERIA
 *              productos con categoría, material, color, precio, etc. generados
 *              aleatoriamente.
 *
 * Uso:
 *   node scripts/generar_muebles.js
 */

const path = require('path');
const fs = require('fs');
const pool = require('../db');

const PUBLIC_ROOT = path.resolve(__dirname, '..', '..', 'public');
const IMAGES_DIRS = [
    { fs: path.join(PUBLIC_ROOT, 'images'), urlPrefix: '/images' },
    { fs: path.join(PUBLIC_ROOT, 'mueblerias'), urlPrefix: '/mueblerias' },
];

const MIN_PER_MUEBLERIA = 15;
const MAX_PER_MUEBLERIA = 25;

const CATEGORIAS = ['Sofás', 'Mesas', 'Sillas', 'Camas', 'Armarios', 'Escritorios', 'Sillones', 'Comedores', 'Libreros', 'Recámaras'];
const MATERIALES = ['Madera', 'Metal', 'Cuero', 'Tela', 'Madera Sólida', 'Vidrio', 'Cuero Sintético'];
const COLORES = ['Negro', 'Blanco', 'Marrón', 'Gris', 'Beige', 'Azul', 'Verde', 'Rojo', 'Nogal'];
const NOMBRES_BASE = [
    'Sofá Confort', 'Mesa de Centro', 'Silla Ejecutiva', 'Cama King', 'Armario Elegante',
    'Escritorio Moderno', 'Sillón Reclinable', 'Comedor Familiar', 'Librero Modular',
    'Vitrina Clásica', 'Cómoda Vintage', 'Mesa Lateral', 'Taburete Bar', 'Espejo Decorativo',
    'Lámpara de Pie', 'Repisa Flotante', 'Mueble TV', 'Buró Nocturno', 'Cabecera Tapizada',
    'Cajonera', 'Perchero', 'Diván', 'Banco de Madera', 'Mesa de Noche'
];

function rand(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Escanea recursivamente un directorio raíz y devuelve URLs públicas
 * para todas las imágenes de producto (archivos que contengan "producto").
 */
function scanProductImages() {
    const images = [];
    for (const { fs: rootFs, urlPrefix } of IMAGES_DIRS) {
        if (!fs.existsSync(rootFs)) continue;
        const walk = (dir, relative) => {
            const entries = fs.readdirSync(dir, { withFileTypes: true });
            for (const entry of entries) {
                const fullPath = path.join(dir, entry.name);
                const relPath = relative ? `${relative}/${entry.name}` : entry.name;
                if (entry.isDirectory()) {
                    walk(fullPath, relPath);
                } else if (/producto.*\.(jpe?g|png|webp)$/i.test(entry.name)) {
                    images.push(`${urlPrefix}/${relPath.replace(/\\/g, '/')}`);
                }
            }
        };
        walk(rootFs, '');
    }
    return images;
}

async function generar() {
    const client = await pool.connect();
    try {
        console.log('🚀 Generando muebles para las mueblerías existentes...\n');

        const imagenes = scanProductImages();
        if (imagenes.length === 0) {
            throw new Error('No se encontraron imágenes de producto en public/images o public/mueblerias.');
        }
        console.log(`   📷 ${imagenes.length} imágenes disponibles`);

        const muebRes = await client.query(
            'SELECT id_muebleria, nombre_negocio FROM Mueblerias ORDER BY id_muebleria'
        );
        if (muebRes.rows.length === 0) {
            throw new Error('No existen mueblerías en la base de datos. Crea al menos una antes.');
        }
        console.log(`   🏪 ${muebRes.rows.length} mueblerías encontradas\n`);

        await client.query('BEGIN');

        let totalProductos = 0;
        let imgIdx = 0;

        for (const muebleria of muebRes.rows) {
            const cantidad = randInt(MIN_PER_MUEBLERIA, MAX_PER_MUEBLERIA);
            console.log(`   🪑 "${muebleria.nombre_negocio}" (id=${muebleria.id_muebleria}): ${cantidad} productos…`);

            for (let i = 0; i < cantidad; i++) {
                const imagenUrl = imagenes[imgIdx % imagenes.length];
                imgIdx++;

                const nombre = `${rand(NOMBRES_BASE)} ${rand(COLORES)}`;
                const sku = `M${muebleria.id_muebleria}-${Date.now()}-${i}-${randInt(100, 999)}`;
                const precio = randInt(1500, 28000);
                const categoria = rand(CATEGORIAS);
                const material = rand(MATERIALES);
                const color = rand(COLORES);
                const descripcion = `${nombre}. Fabricado en ${material.toLowerCase()}, color ${color.toLowerCase()}. Ideal para espacios modernos y elegantes.`;

                await client.query(
                    `INSERT INTO Productos
                        (sku, id_muebleria, nombre, descripcion, categoria, precio_venta,
                         material, color, medidas, peso_kg, imagen_url, tipo_producto)
                     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'producto_final')`,
                    [sku, muebleria.id_muebleria, nombre, descripcion, categoria, precio,
                     material, color, `${randInt(60, 220)}x${randInt(40, 120)}x${randInt(40, 110)} cm`,
                     randInt(5, 80), imagenUrl]
                );
                totalProductos++;
            }
        }

        await client.query('COMMIT');
        console.log(`\n✅ Generación completa: ${totalProductos} productos insertados en ${muebRes.rows.length} mueblerías.`);
    } catch (err) {
        await client.query('ROLLBACK');
        console.error('❌ Error al generar muebles:', err.message);
        process.exitCode = 1;
    } finally {
        client.release();
        await pool.end();
    }
}

generar();
