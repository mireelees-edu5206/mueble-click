const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
const pool = require('./db');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 8000;

// Middleware
app.use(cors({
    origin: true, // permitir todas las origenes (web + app movil)
    credentials: true
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Servir imagenes estaticas de mueblerias para web y movil
app.use('/mueblerias', express.static(path.join(__dirname, '..', 'public', 'mueblerias')));

// Middleware de autenticación
const authMiddleware = async (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
        return res.status(401).json({ error: 'Token no proporcionado' });
    }
    
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        next();
    } catch (err) {
        return res.status(401).json({ error: 'Token inválido' });
    }
};

// Middleware de admin (requiere authMiddleware antes)
const adminMiddleware = (req, res, next) => {
    if (!req.user || req.user.role_id !== 1) {
        return res.status(403).json({ success: false, error: 'Acceso denegado. Solo administradores.' });
    }
    next();
};

// ============================================
// AUTENTICACIÓN
// ============================================

// Registro de usuario
app.post('/api/register', async (req, res) => {
    const { nombre, correo, password, telefono } = req.body;
    
    try {
        // Verificar si el correo ya existe
        const checkResult = await pool.query(
            'SELECT id_usuario FROM Usuarios WHERE correo = $1',
            [correo]
        );
        
        if (checkResult.rows.length > 0) {
            return res.status(400).json({ 
                success: false, 
                message: 'El correo electrónico ya está registrado.' 
            });
        }
        
        // Encriptar contraseña
        const hashedPassword = await bcrypt.hash(password, 10);
        
        // Insertar usuario (role_id = 5 es cliente)
        const userResult = await pool.query(
            `INSERT INTO Usuarios (nombre, correo, password, role_id, activo) 
             VALUES ($1, $2, $3, 5, TRUE) 
             RETURNING id_usuario, nombre, correo, role_id`,
            [nombre, correo, hashedPassword]
        );
        
        const userId = userResult.rows[0].id_usuario;
        
        // Crear registro en tabla Cliente
        await pool.query(
            'INSERT INTO Cliente (id_usuario, telefono, puntos) VALUES ($1, $2, 0)',
            [userId, telefono || null]
        );
        
        // Generar token
        const token = jwt.sign(
            { 
                id: userId, 
                correo, 
                nombre,
                role_id: 5 
            },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );
        
        res.json({
            success: true,
            message: 'Usuario registrado exitosamente',
            token,
            user: {
                id_usuario: userId,
                nombre,
                correo,
                role_id: 5
            }
        });
        
    } catch (err) {
        console.error('Error en registro:', err);
        res.status(500).json({ 
            success: false, 
            message: 'Error al registrar el usuario.' 
        });
    }
});

// Login de usuario (compatibilidad con rutas del frontend)
app.post('/auth/login', async (req, res) => {
    const { nombre, correo, password, telefono } = req.body;
    
    try {
        // Verificar si el correo ya existe
        const checkResult = await pool.query(
            'SELECT id_usuario FROM Usuarios WHERE correo = $1',
            [correo]
        );
        
        if (checkResult.rows.length > 0) {
            return res.status(400).json({ 
                success: false, 
                message: 'El correo electrónico ya está registrado.' 
            });
        }
        
        // Encriptar contraseña
        const hashedPassword = await bcrypt.hash(password, 10);
        
        // Insertar usuario (role_id = 5 es cliente)
        const userResult = await pool.query(
            `INSERT INTO Usuarios (nombre, correo, password, role_id, activo) 
             VALUES ($1, $2, $3, 5, TRUE) 
             RETURNING id_usuario, nombre, correo, role_id`,
            [nombre, correo, hashedPassword]
        );
        
        const userId = userResult.rows[0].id_usuario;
        
        // Crear registro en tabla Cliente
        await pool.query(
            'INSERT INTO Cliente (id_usuario, telefono, puntos) VALUES ($1, $2, 0)',
            [userId, telefono || null]
        );
        
        // Generar token
        const token = jwt.sign(
            { 
                id: userId, 
                correo, 
                nombre,
                role_id: 5 
            },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );
        
        res.json({
            success: true,
            message: 'Usuario registrado exitosamente',
            token,
            user: {
                id_usuario: userId,
                nombre,
                correo,
                role_id: 5
            }
        });
        
    } catch (err) {
        console.error('Error en registro:', err);
        res.status(500).json({ 
            success: false, 
            message: 'Error al registrar el usuario.' 
        });
    }
});

// Login de usuario
app.post('/api/login', async (req, res) => {
    const { correo, password } = req.body;
    
    try {
        // Buscar usuario
        const userResult = await pool.query(
            `SELECT u.*, r.nombre as role_nombre 
             FROM Usuarios u 
             JOIN Roles r ON u.role_id = r.id_rol 
             WHERE u.correo = $1 AND u.activo = TRUE`,
            [correo]
        );
        
        if (userResult.rows.length === 0) {
            return res.status(401).json({ 
                success: false, 
                message: 'Correo o contraseña incorrectos.' 
            });
        }
        
        const user = userResult.rows[0];
        
        // Verificar contraseña
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.status(401).json({ 
                success: false, 
                message: 'Correo o contraseña incorrectos.' 
            });
        }
        
        // Obtener información adicional del cliente si aplica
        let userData = { ...user };
        delete userData.password; // No enviar password
        
        if (user.role_id === 5) { // Cliente
            const clienteResult = await pool.query(
                'SELECT * FROM Cliente WHERE id_usuario = $1',
                [user.id_usuario]
            );
            if (clienteResult.rows.length > 0) {
                userData = { ...userData, ...clienteResult.rows[0] };
            }
        }
        
        // Generar token
        const token = jwt.sign(
            { 
                id: user.id_usuario, 
                correo: user.correo, 
                nombre: user.nombre,
                role_id: user.role_id 
            },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );
        
        res.json({
            success: true,
            message: 'Login exitoso',
            token,
            user: userData
        });
        
    } catch (err) {
        console.error('Error en login:', err);
        res.status(500).json({ 
            success: false, 
            message: 'Error al iniciar sesión.' 
        });
    }
});

// Verificar token
app.get('/api/verify', authMiddleware, async (req, res) => {
    try {
        const userResult = await pool.query(
            `SELECT u.id_usuario, u.nombre, u.correo, u.role_id, r.nombre as role_nombre 
             FROM Usuarios u 
             JOIN Roles r ON u.role_id = r.id_rol 
             WHERE u.id_usuario = $1 AND u.activo = TRUE`,
            [req.user.id]
        );
        
        if (userResult.rows.length === 0) {
            return res.status(404).json({ error: 'Usuario no encontrado' });
        }
        
        res.json({ 
            valid: true, 
            user: userResult.rows[0] 
        });
    } catch (err) {
        res.status(500).json({ error: 'Error al verificar usuario' });
    }
});

// ============================================
// MUEBLERÍAS
// ============================================

// Obtener todas las mueblerías
app.get('/api/mueblerias', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT m.id_muebleria, m.nombre_negocio, m.razon_social, m.rfc, 
                   m.direccion_principal, m.telefono, m.creado_en, m.descripcion, 
                   m.email, m.logo_url, m.id_propietario,
                   COUNT(DISTINCT p.id_producto) as total_productos,
                   COUNT(DISTINCT s.id_sucursal) as num_sucursales
            FROM Mueblerias m
            LEFT JOIN Productos p ON m.id_muebleria = p.id_muebleria
            LEFT JOIN Sucursales s ON m.id_muebleria = s.id_muebleria
            GROUP BY m.id_muebleria, m.nombre_negocio, m.razon_social, m.rfc, 
                     m.direccion_principal, m.telefono, m.creado_en, m.descripcion, 
                     m.email, m.logo_url, m.id_propietario
            ORDER BY m.nombre_negocio
        `);
        
        res.json({
            success: true,
            data: result.rows
        });
    } catch (err) {
        console.error('Error al obtener mueblerías:', err);
        res.status(500).json({ 
            success: false, 
            error: 'Error al obtener mueblerías' 
        });
    }
});

// Obtener detalle de una mueblería
app.get('/api/mueblerias/:id', async (req, res) => {
    const { id } = req.params;
    
    try {
        const result = await pool.query(`
            SELECT m.*, 
                   COUNT(DISTINCT p.id_producto) as total_productos,
                   COUNT(DISTINCT s.id_sucursal) as num_sucursales
            FROM Mueblerias m
            LEFT JOIN Productos p ON m.id_muebleria = p.id_muebleria
            LEFT JOIN Sucursales s ON m.id_muebleria = s.id_muebleria
            WHERE m.id_muebleria = $1
            GROUP BY m.id_muebleria
        `, [id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ 
                success: false, 
                error: 'Mueblería no encontrada' 
            });
        }
        
        res.json({
            success: true,
            data: result.rows[0]
        });
    } catch (err) {
        console.error('Error al obtener mueblería:', err);
        res.status(500).json({ 
            success: false, 
            error: 'Error al obtener mueblería' 
        });
    }
});

// Crear nueva mueblería (requiere admin)
app.post('/api/mueblerias', authMiddleware, adminMiddleware, async (req, res) => {
    const { nombre_negocio, razon_social, rfc, direccion_principal, descripcion, telefono, email, id_propietario, logo_url } = req.body;
    
    try {
        const result = await pool.query(
            `INSERT INTO Mueblerias (nombre_negocio, razon_social, rfc, direccion_principal, descripcion, telefono, email, id_propietario, logo_url, creado_en) 
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW()) 
             RETURNING *`,
            [
                nombre_negocio,
                razon_social || nombre_negocio,
                rfc || `TMP${Date.now().toString().slice(-10)}`, // VARCHAR(13) - debe ser unico
                direccion_principal || 'Sin dirección',
                descripcion || null,
                telefono || null,
                email || null,
                id_propietario || req.user.id,
                logo_url || null,
            ]
        );
        
        res.json({
            success: true,
            message: 'Mueblería creada exitosamente',
            data: result.rows[0]
        });
    } catch (err) {
        console.error('Error al crear mueblería:', err);
        if (err.code === '23505') {
            return res.status(400).json({
                success: false,
                error: `Valor duplicado en el campo "${err.constraint?.replace('mueblerias_', '').replace('_key', '')}". Usa uno distinto.`,
            });
        }
        if (err.code === '23502') {
            return res.status(400).json({
                success: false,
                error: `Falta el campo obligatorio "${err.column}".`,
            });
        }
        res.status(500).json({
            success: false,
            error: 'Error al crear mueblería: ' + err.message,
        });
    }
});

// ============================================
// PRODUCTOS
// ============================================

// Crear nuevo producto (requiere admin)
app.post('/api/productos', authMiddleware, adminMiddleware, async (req, res) => {
    const { nombre, sku, descripcion, categoria, precio_venta, id_muebleria, tipo_producto, material, color, medidas, peso_kg, imagen_url } = req.body;
    
    try {
        const result = await pool.query(
            `INSERT INTO Productos (sku, id_muebleria, nombre, descripcion, categoria, precio_venta, material, color, medidas, peso_kg, imagen_url, tipo_producto) 
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) 
             RETURNING *`,
            [sku, id_muebleria, nombre, descripcion, categoria, precio_venta, material || null, color || null, medidas || null, peso_kg || null, imagen_url || null, tipo_producto || 'producto_final']
        );
        
        res.json({
            success: true,
            message: 'Producto creado exitosamente',
            data: result.rows[0]
        });
    } catch (err) {
        console.error('Error al crear producto:', err);
        if (err.code === '23505' && err.constraint === 'productos_sku_key') {
            return res.status(400).json({ 
                success: false, 
                error: 'Ya existe un producto con ese SKU. Usa un SKU diferente.' 
            });
        }
        res.status(500).json({ 
            success: false, 
            error: 'Error al crear producto: ' + err.message 
        });
    }
});

// Agregar inventario a sucursal (requiere admin)
app.post('/api/inventario', authMiddleware, adminMiddleware, async (req, res) => {
    const { id_producto, id_sucursal, cantidad } = req.body;
    
    try {
        // Verificar si ya existe registro de inventario para esta combinación
        const existing = await pool.query(
            'SELECT id_inventario, cantidad FROM Inventario WHERE id_sucursal = $1 AND id_producto = $2',
            [id_sucursal, id_producto]
        );
        
        let result;
        if (existing.rows.length > 0) {
            // Sumar al inventario existente
            result = await pool.query(
                `UPDATE Inventario SET cantidad = cantidad + $1 WHERE id_sucursal = $2 AND id_producto = $3 RETURNING *`,
                [cantidad, id_sucursal, id_producto]
            );
        } else {
            // Crear nuevo registro de inventario
            result = await pool.query(
                `INSERT INTO Inventario (id_sucursal, id_producto, cantidad) VALUES ($1, $2, $3) RETURNING *`,
                [id_sucursal, id_producto, cantidad]
            );
        }
        
        res.json({
            success: true,
            message: 'Inventario actualizado exitosamente',
            data: result.rows[0]
        });
    } catch (err) {
        console.error('Error al actualizar inventario:', err);
        res.status(500).json({ 
            success: false, 
            error: 'Error al actualizar inventario: ' + err.message 
        });
    }
});

// ============================================
// PRODUCTOS
// ============================================

// Obtener productos por mueblería
app.get('/api/productos/muebleria/:id', async (req, res) => {
    const { id } = req.params;
    
    try {
        const result = await pool.query(`
            SELECT p.*, m.nombre_negocio as muebleria_nombre
            FROM Productos p
            JOIN Mueblerias m ON p.id_muebleria = m.id_muebleria
            WHERE p.id_muebleria = $1 
            AND p.tipo_producto = 'producto_final'
            ORDER BY p.nombre
        `, [id]);
        
        res.json({
            success: true,
            data: result.rows
        });
    } catch (err) {
        console.error('Error al obtener productos:', err);
        res.status(500).json({ 
            success: false, 
            error: 'Error al obtener productos' 
        });
    }
});

// Obtener detalle de un producto
app.get('/api/productos/:id', async (req, res) => {
    const { id } = req.params;
    
    try {
        const result = await pool.query(`
            SELECT p.*, m.nombre_negocio as muebleria_nombre
            FROM Productos p
            JOIN Mueblerias m ON p.id_muebleria = m.id_muebleria
            WHERE p.id_producto = $1
        `, [id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ 
                success: false, 
                error: 'Producto no encontrado' 
            });
        }
        
        res.json({
            success: true,
            data: result.rows[0]
        });
    } catch (err) {
        console.error('Error al obtener producto:', err);
        res.status(500).json({ 
            success: false, 
            error: 'Error al obtener producto' 
        });
    }
});

// Eliminar producto (requiere admin)
app.delete('/api/productos/:id', authMiddleware, adminMiddleware, async (req, res) => {
    const { id } = req.params;
    try {
        // Eliminar dependencias primero
        await pool.query('DELETE FROM Detalle_Venta WHERE id_producto = $1', [id]);
        await pool.query('DELETE FROM Inventario WHERE id_producto = $1', [id]);
        await pool.query('DELETE FROM Lista_Deseos WHERE id_producto = $1', [id]);
        const result = await pool.query('DELETE FROM Productos WHERE id_producto = $1 RETURNING *', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, error: 'Producto no encontrado' });
        }
        res.json({ success: true, message: 'Producto eliminado exitosamente' });
    } catch (err) {
        console.error('Error al eliminar producto:', err);
        res.status(500).json({ success: false, error: 'Error al eliminar producto: ' + err.message });
    }
});

// Eliminar mueblería (requiere admin)
app.delete('/api/mueblerias/:id', authMiddleware, adminMiddleware, async (req, res) => {
    const { id } = req.params;
    try {
        // Eliminar productos y sus dependencias
        const productos = await pool.query('SELECT id_producto FROM Productos WHERE id_muebleria = $1', [id]);
        for (const p of productos.rows) {
            await pool.query('DELETE FROM Detalle_Venta WHERE id_producto = $1', [p.id_producto]);
            await pool.query('DELETE FROM Inventario WHERE id_producto = $1', [p.id_producto]);
            await pool.query('DELETE FROM Lista_Deseos WHERE id_producto = $1', [p.id_producto]);
        }
        await pool.query('DELETE FROM Productos WHERE id_muebleria = $1', [id]);
        await pool.query('DELETE FROM Sucursales WHERE id_muebleria = $1', [id]);
        const result = await pool.query('DELETE FROM Mueblerias WHERE id_muebleria = $1 RETURNING *', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, error: 'Mueblería no encontrada' });
        }
        res.json({ success: true, message: 'Mueblería eliminada exitosamente' });
    } catch (err) {
        console.error('Error al eliminar mueblería:', err);
        res.status(500).json({ success: false, error: 'Error al eliminar mueblería: ' + err.message });
    }
});

// Editar mueblería (requiere admin) - actualiza solo campos provistos
app.put('/api/mueblerias/:id', authMiddleware, adminMiddleware, async (req, res) => {
    const { id } = req.params;
    const allowed = ['nombre_negocio', 'razon_social', 'rfc', 'direccion_principal',
        'descripcion', 'telefono', 'email', 'logo_url', 'activo'];
    const fields = [];
    const values = [];
    let idx = 1;
    for (const key of allowed) {
        if (req.body[key] !== undefined) {
            fields.push(`${key} = $${idx++}`);
            values.push(req.body[key]);
        }
    }
    if (fields.length === 0) {
        return res.status(400).json({ success: false, error: 'No se enviaron campos a actualizar' });
    }
    values.push(id);
    try {
        const result = await pool.query(
            `UPDATE Mueblerias SET ${fields.join(', ')} WHERE id_muebleria = $${idx} RETURNING *`,
            values
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, error: 'Mueblería no encontrada' });
        }
        res.json({ success: true, data: result.rows[0] });
    } catch (err) {
        console.error('Error al actualizar mueblería:', err);
        res.status(500).json({ success: false, error: 'Error al actualizar mueblería: ' + err.message });
    }
});

// Editar producto (requiere admin) - actualiza solo campos provistos
app.put('/api/productos/:id', authMiddleware, adminMiddleware, async (req, res) => {
    const { id } = req.params;
    const allowed = ['sku', 'nombre', 'descripcion', 'categoria', 'precio_venta',
        'material', 'color', 'medidas', 'peso_kg', 'imagen_url', 'tipo_producto',
        'id_muebleria', 'unidad_medida'];
    const fields = [];
    const values = [];
    let idx = 1;
    for (const key of allowed) {
        if (req.body[key] !== undefined) {
            fields.push(`${key} = $${idx++}`);
            values.push(req.body[key]);
        }
    }
    if (fields.length === 0) {
        return res.status(400).json({ success: false, error: 'No se enviaron campos a actualizar' });
    }
    values.push(id);
    try {
        const result = await pool.query(
            `UPDATE Productos SET ${fields.join(', ')} WHERE id_producto = $${idx} RETURNING *`,
            values
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, error: 'Producto no encontrado' });
        }
        res.json({ success: true, data: result.rows[0] });
    } catch (err) {
        console.error('Error al actualizar producto:', err);
        res.status(500).json({ success: false, error: 'Error al actualizar producto: ' + err.message });
    }
});

// ============================================
// SUCURSALES
// ============================================

// Obtener sucursales de una mueblería
app.get('/api/sucursales/muebleria/:id', async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query(`
            SELECT s.*, m.nombre as municipio_nombre, e.nombre as estado_nombre
            FROM Sucursales s
            JOIN Municipios m ON s.id_municipio = m.id_municipio
            JOIN Estados e ON m.id_estado = e.id_estado
            WHERE s.id_muebleria = $1 AND s.activo = TRUE
            ORDER BY s.nombre_sucursal
        `, [id]);
        res.json({ success: true, data: result.rows });
    } catch (err) {
        console.error('Error al obtener sucursales:', err);
        res.status(500).json({ success: false, error: 'Error al obtener sucursales' });
    }
});

// Sincroniza la secuencia SERIAL de una tabla con su MAX(id)
async function syncSeq(table, column) {
    try {
        await pool.query(
            `SELECT setval(
                pg_get_serial_sequence($1, $2),
                GREATEST((SELECT COALESCE(MAX(${column}), 0) FROM ${table}), 1),
                (SELECT EXISTS (SELECT 1 FROM ${table}))
             )`,
            [table, column],
        );
    } catch (err) {
        console.warn(`syncSeq(${table}.${column}) falló:`, err.message);
    }
}

// Helper: resuelve id_municipio a partir de texto libre (estado + municipio)
// Crea la entrada en Estados / Municipios si no existe.
async function resolveMunicipioByText(estadoNombre, municipioNombre) {
    if (!estadoNombre || !municipioNombre) return null;
    const estadoClean = String(estadoNombre).trim();
    const municipioClean = String(municipioNombre).trim();
    if (!estadoClean || !municipioClean) return null;

    // Buscar o crear estado (case-insensitive)
    let estadoRow = (await pool.query(
        'SELECT id_estado FROM Estados WHERE LOWER(nombre) = LOWER($1) LIMIT 1',
        [estadoClean],
    )).rows[0];
    if (!estadoRow) {
        // Insertar con id explícito = MAX+1 (evita conflictos con sequence desincronizada)
        estadoRow = (await pool.query(
            `INSERT INTO Estados (id_estado, nombre)
             VALUES ((SELECT COALESCE(MAX(id_estado), 0) + 1 FROM Estados), $1)
             RETURNING id_estado`,
            [estadoClean],
        )).rows[0];
    }

    // Buscar o crear municipio dentro de ese estado
    let municipioRow = (await pool.query(
        'SELECT id_municipio FROM Municipios WHERE id_estado = $1 AND LOWER(nombre) = LOWER($2) LIMIT 1',
        [estadoRow.id_estado, municipioClean],
    )).rows[0];
    if (!municipioRow) {
        municipioRow = (await pool.query(
            `INSERT INTO Municipios (id_municipio, id_estado, nombre)
             VALUES ((SELECT COALESCE(MAX(id_municipio), 0) + 1 FROM Municipios), $1, $2)
             RETURNING id_municipio`,
            [estadoRow.id_estado, municipioClean],
        )).rows[0];
    }

    return municipioRow.id_municipio;
}

// Crear nueva sucursal (admin) - acepta id_municipio o {estado_nombre, municipio_nombre}
app.post('/api/sucursales', authMiddleware, adminMiddleware, async (req, res) => {
    const {
        id_muebleria, nombre_sucursal, calle_numero, telefono, horario,
        id_municipio: idMunicipioIn, estado_nombre, municipio_nombre,
    } = req.body;

    if (!id_muebleria || !nombre_sucursal || !calle_numero) {
        return res.status(400).json({
            success: false,
            error: 'Campos requeridos: id_muebleria, nombre_sucursal, calle_numero',
        });
    }

    try {
        let id_municipio = idMunicipioIn;
        if (!id_municipio) {
            id_municipio = await resolveMunicipioByText(estado_nombre, municipio_nombre);
        }
        if (!id_municipio) {
            return res.status(400).json({
                success: false,
                error: 'Debes indicar estado y municipio (como texto o ids).',
            });
        }

        const result = await pool.query(
            `INSERT INTO Sucursales (id_muebleria, nombre_sucursal, calle_numero, id_municipio, telefono, horario, activo)
             VALUES ($1, $2, $3, $4, $5, $6, TRUE)
             RETURNING *`,
            [id_muebleria, nombre_sucursal, calle_numero, id_municipio, telefono || null, horario || null],
        );
        res.json({ success: true, data: result.rows[0] });
    } catch (err) {
        console.error('Error al crear sucursal:', err);
        res.status(500).json({ success: false, error: 'Error al crear sucursal: ' + err.message });
    }
});

// Editar sucursal (admin) - acepta id_municipio o estado_nombre + municipio_nombre
app.put('/api/sucursales/:id', authMiddleware, adminMiddleware, async (req, res) => {
    const { id } = req.params;
    const body = { ...req.body };

    // Si llega texto libre, resolver a id_municipio
    if (!body.id_municipio && (body.estado_nombre || body.municipio_nombre)) {
        try {
            const resolved = await resolveMunicipioByText(body.estado_nombre, body.municipio_nombre);
            if (resolved) body.id_municipio = resolved;
        } catch (e) {
            return res.status(500).json({ success: false, error: 'Error al resolver municipio: ' + e.message });
        }
    }

    const allowed = ['nombre_sucursal', 'calle_numero', 'id_municipio', 'telefono', 'horario', 'activo'];
    const fields = [];
    const values = [];
    let idx = 1;
    for (const key of allowed) {
        if (body[key] !== undefined) {
            fields.push(`${key} = $${idx++}`);
            values.push(body[key]);
        }
    }
    if (fields.length === 0) {
        return res.status(400).json({ success: false, error: 'No se enviaron campos a actualizar' });
    }
    values.push(id);
    try {
        const result = await pool.query(
            `UPDATE Sucursales SET ${fields.join(', ')} WHERE id_sucursal = $${idx} RETURNING *`,
            values,
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, error: 'Sucursal no encontrada' });
        }
        res.json({ success: true, data: result.rows[0] });
    } catch (err) {
        console.error('Error al actualizar sucursal:', err);
        res.status(500).json({ success: false, error: 'Error al actualizar sucursal: ' + err.message });
    }
});

// Eliminar sucursal (admin) - borra de verdad para liberar FK
app.delete('/api/sucursales/:id', authMiddleware, adminMiddleware, async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query('DELETE FROM Sucursales WHERE id_sucursal = $1 RETURNING *', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, error: 'Sucursal no encontrada' });
        }
        res.json({ success: true, message: 'Sucursal eliminada' });
    } catch (err) {
        console.error('Error al eliminar sucursal:', err);
        if (err.code === '23503') {
            return res.status(400).json({
                success: false,
                error: 'No se puede eliminar: hay inventario o empleados asociados a esta sucursal.',
            });
        }
        res.status(500).json({ success: false, error: 'Error al eliminar sucursal: ' + err.message });
    }
});

// ============================================
// CATALOGOS - estados y municipios
// ============================================
app.get('/api/estados', async (_req, res) => {
    try {
        const result = await pool.query('SELECT id_estado, nombre FROM Estados ORDER BY nombre');
        res.json({ success: true, data: result.rows });
    } catch (err) {
        console.error('Error al obtener estados:', err);
        res.status(500).json({ success: false, error: 'Error al obtener estados' });
    }
});

app.get('/api/municipios', async (req, res) => {
    const { id_estado } = req.query;
    try {
        const result = id_estado
            ? await pool.query(
                'SELECT id_municipio, id_estado, nombre FROM Municipios WHERE id_estado = $1 ORDER BY nombre',
                [id_estado],
              )
            : await pool.query(
                'SELECT id_municipio, id_estado, nombre FROM Municipios ORDER BY nombre',
              );
        res.json({ success: true, data: result.rows });
    } catch (err) {
        console.error('Error al obtener municipios:', err);
        res.status(500).json({ success: false, error: 'Error al obtener municipios' });
    }
});

// ============================================
// LISTA DE DESEOS
// ============================================

// Obtener lista de deseos del usuario
app.get('/api/deseos', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT p.*, ld.fecha_agregado
            FROM Lista_Deseos ld
            JOIN Productos p ON ld.id_producto = p.id_producto
            WHERE ld.id_cliente = $1
            ORDER BY ld.fecha_agregado DESC
        `, [req.user.id]);
        
        res.json({
            success: true,
            data: result.rows
        });
    } catch (err) {
        console.error('Error al obtener lista de deseos:', err);
        res.status(500).json({ 
            success: false, 
            error: 'Error al obtener lista de deseos' 
        });
    }
});

// Agregar a lista de deseos
app.post('/api/deseos', authMiddleware, async (req, res) => {
    const { id_producto } = req.body;
    
    try {
        // Verificar si ya existe
        const checkResult = await pool.query(
            'SELECT id_deseo FROM Lista_Deseos WHERE id_cliente = $1 AND id_producto = $2',
            [req.user.id, id_producto]
        );
        
        if (checkResult.rows.length > 0) {
            return res.status(400).json({ 
                success: false, 
                message: 'El producto ya está en tu lista de deseos' 
            });
        }
        
        const result = await pool.query(
            'INSERT INTO Lista_Deseos (id_cliente, id_producto) VALUES ($1, $2) RETURNING *',
            [req.user.id, id_producto]
        );
        
        res.json({
            success: true,
            message: 'Producto agregado a tu lista de deseos',
            data: result.rows[0]
        });
    } catch (err) {
        console.error('Error al agregar a deseos:', err);
        res.status(500).json({ 
            success: false, 
            error: 'Error al agregar a lista de deseos' 
        });
    }
});

// Eliminar de lista de deseos
app.delete('/api/deseos/:id_producto', authMiddleware, async (req, res) => {
    const { id_producto } = req.params;
    
    try {
        await pool.query(
            'DELETE FROM Lista_Deseos WHERE id_cliente = $1 AND id_producto = $2',
            [req.user.id, id_producto]
        );
        
        res.json({
            success: true,
            message: 'Producto eliminado de tu lista de deseos'
        });
    } catch (err) {
        console.error('Error al eliminar de deseos:', err);
        res.status(500).json({ 
            success: false, 
            error: 'Error al eliminar de lista de deseos' 
        });
    }
});

// ============================================
// PEDIDOS
// ============================================

// Crear pedido (requiere autenticación)
app.post('/api/pedidos', authMiddleware, async (req, res) => {
    const { tipo_entrega, items, total } = req.body;
    const id_cliente = req.user.id;
    
    try {
        // Iniciar transacción
        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            
            // 1. Crear el pedido
            const pedidoResult = await client.query(
                `INSERT INTO Pedidos (id_cliente, tipo_entrega, estado_pedido, total) 
                 VALUES ($1, $2, 'pendiente', $3) 
                 RETURNING *`,
                [id_cliente, tipo_entrega || 'envio_domicilio', total]
            );
            
            const pedido = pedidoResult.rows[0];
            
            // 2. Crear la venta asociada
            const ventaResult = await client.query(
                `INSERT INTO Venta (id_pedido, id_cliente, sub_total, total_venta, estado_venta) 
                 VALUES ($1, $2, $3, $4, 'completada') 
                 RETURNING *`,
                [pedido.id_pedido, id_cliente, total, total]
            );
            
            const venta = ventaResult.rows[0];
            
            // 3. Crear detalles de venta para cada producto
            if (items && items.length > 0) {
                for (const item of items) {
                    await client.query(
                        `INSERT INTO Detalle_Venta (id_venta, id_producto, cantidad, precio_unitario, subtotal) 
                         VALUES ($1, $2, $3, $4, $5)`,
                        [venta.id_venta, item.id_producto, item.cantidad, item.precio_unitario, item.cantidad * item.precio_unitario]
                    );
                }
            }
            
            await client.query('COMMIT');
            
            res.json({
                success: true,
                message: 'Pedido creado exitosamente',
                data: { ...pedido, id_venta: venta.id_venta }
            });
        } catch (err) {
            await client.query('ROLLBACK');
            throw err;
        } finally {
            client.release();
        }
    } catch (err) {
        console.error('Error al crear pedido:', err);
        res.status(500).json({ 
            success: false, 
            error: 'Error al crear pedido: ' + err.message 
        });
    }
});

// Obtener pedidos del usuario (requiere autenticación)
app.get('/api/pedidos', authMiddleware, async (req, res) => {
    const id_cliente = req.user.id;
    
    try {
        // Obtener pedidos con sus detalles
        const pedidosResult = await pool.query(`
            SELECT p.* 
            FROM Pedidos p
            WHERE p.id_cliente = $1
            ORDER BY p.fecha_pedido DESC
        `, [id_cliente]);
        
        // Para cada pedido, obtener los detalles de productos
        const pedidos = [];
        for (const pedido of pedidosResult.rows) {
            const detallesResult = await pool.query(`
                SELECT dv.*, pr.nombre as nombre_producto
                FROM Venta v
                JOIN Detalle_Venta dv ON v.id_venta = dv.id_venta
                JOIN Productos pr ON dv.id_producto = pr.id_producto
                WHERE v.id_pedido = $1
            `, [pedido.id_pedido]);
            
            pedidos.push({
                ...pedido,
                detalles: detallesResult.rows
            });
        }
        
        res.json({
            success: true,
            data: pedidos
        });
    } catch (err) {
        console.error('Error al obtener pedidos:', err);
        res.status(500).json({ 
            success: false, 
            error: 'Error al obtener pedidos' 
        });
    }
});

// ============================================
// INICIAR SERVIDOR
// ============================================

// Seed admin user on startup
const seedAdmin = async () => {
    try {
        // Ensure admin role exists (id_rol = 1)
        await pool.query(`INSERT INTO Roles (id_rol, nombre) VALUES (1, 'admin') ON CONFLICT (id_rol) DO NOTHING`);

        const existing = await pool.query('SELECT id_usuario FROM Usuarios WHERE correo = $1', ['keira@gmail.com']);
        let adminId;
        if (existing.rows.length === 0) {
            const hashed = await bcrypt.hash('keira1234', 10);
            const userRes = await pool.query(
                `INSERT INTO Usuarios (nombre, correo, password, role_id, activo) VALUES ($1, $2, $3, 1, TRUE) RETURNING id_usuario`,
                ['Admin Keira', 'keira@gmail.com', hashed]
            );
            adminId = userRes.rows[0].id_usuario;
            console.log('👤 Admin creado: keira@gmail.com');
        } else {
            adminId = existing.rows[0].id_usuario;
            // Make sure role_id is 1
            await pool.query('UPDATE Usuarios SET role_id = 1 WHERE correo = $1', ['keira@gmail.com']);
        }

        // Asegurar que el admin también esté en la tabla propietario (necesario para FK de Mueblerias)
        await pool.query(
            `INSERT INTO Propietario (id_usuario, verificado) VALUES ($1, TRUE) ON CONFLICT (id_usuario) DO NOTHING`,
            [adminId]
        );
    } catch (err) {
        console.error('Error seeding admin:', err.message);
    }
};

// Sincroniza secuencias SERIAL con MAX(id) para evitar duplicate key tras seed manual
const fixSequences = async () => {
    const targets = [
        { table: 'estados', column: 'id_estado' },
        { table: 'municipios', column: 'id_municipio' },
        { table: 'mueblerias', column: 'id_muebleria' },
        { table: 'sucursales', column: 'id_sucursal' },
        { table: 'productos', column: 'id_producto' },
        { table: 'usuarios', column: 'id_usuario' },
    ];
    for (const { table, column } of targets) {
        try {
            // 1) Intentar obtener nombre real de la secuencia
            const seqRes = await pool.query(
                `SELECT pg_get_serial_sequence($1, $2) AS seq`,
                [table, column],
            );
            let seqName = seqRes.rows[0]?.seq;
            // Fallback por convención si pg_get_serial_sequence devuelve null
            if (!seqName) seqName = `${table}_${column}_seq`;

            // 2) Obtener MAX(id) actual
            const maxRes = await pool.query(`SELECT COALESCE(MAX(${column}), 0) AS max FROM ${table}`);
            const maxId = Number(maxRes.rows[0].max);

            if (maxId > 0) {
                await pool.query(`SELECT setval($1::regclass, $2, true)`, [seqName, maxId]);
                console.log(`   seq ${seqName} -> ${maxId} (next: ${maxId + 1})`);
            } else {
                await pool.query(`SELECT setval($1::regclass, 1, false)`, [seqName]);
                console.log(`   seq ${seqName} reseted (table vacia, next: 1)`);
            }
        } catch (err) {
            console.warn(`  ! No se pudo sincronizar secuencia de ${table}:`, err.message);
        }
    }
    console.log('✅ Secuencias SERIAL sincronizadas');
};

app.listen(PORT, async () => {
    console.log(`🚀 Servidor Node.js corriendo en http://localhost:${PORT}`);
    console.log(`📦 API Endpoints disponibles:`);
    console.log(`   POST /api/register - Registro de usuarios`);
    console.log(`   POST /api/login - Login de usuarios`);
    console.log(`   GET  /api/mueblerias - Lista de mueblerías`);
    console.log(`   GET  /api/productos/muebleria/:id - Productos por mueblería`);
    console.log(`   GET  /api/sucursales/muebleria/:id - Sucursales por mueblería`);
    console.log(`   🔒 Admin: keira@gmail.com`);
    await seedAdmin();
    await fixSequences();
});
