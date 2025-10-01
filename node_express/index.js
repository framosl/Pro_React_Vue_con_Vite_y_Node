// index.js

// 1. Importación de módulos necesarios
const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const { body, validationResult } = require('express-validator');

// 2. Inicialización de la aplicación Express y configuración del puerto
const app = express();
const PORT = 3000;

// 3. Middlewares
app.use(cors());
app.use(express.json());

// 4. Conexión a la Base de Datos SQLite
const DB_PATH = './db_formularios.db';
const db = new sqlite3.Database(DB_PATH, sqlite3.OPEN_READWRITE | sqlite3.OPEN_CREATE, (err) => {
    if (err) {
        console.error('❌ Error al conectar con la base de datos:', err.message);
    } else {
        console.log('✅ Conexión exitosa a la base de datos SQLite.');

        // Creación de la tabla 'personas'
        db.run(`CREATE TABLE IF NOT EXISTS personas (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            dni TEXT UNIQUE NOT NULL,
            nombres TEXT NOT NULL,
            apellidos TEXT NOT NULL,
            fechaNacimiento TEXT,
            genero TEXT,
            ciudad TEXT
        )`, (err) => {
            if (err) {
                console.error('❌ Error al crear la tabla:', err.message);
            } else {
                console.log('✅ Tabla "personas" verificada o creada.');
            }
        });
    }
});

// -----------------------------------------------------
// 5. Rutas de la API (Endpoints CRUD)
// -----------------------------------------------------

// Validaciones para las rutas POST y PUT
const personaValidationRules = [
    body('dni').isLength({ min: 5 }).withMessage('El DNI debe tener al menos 5 caracteres.'),
    body('nombres').notEmpty().withMessage('Los nombres son obligatorios.'),
    body('apellidos').notEmpty().withMessage('Los apellidos son obligatorios.'),
    body('genero').isIn(['Masculino', 'Femenino']).withMessage('Género inválido. Debe ser Masculino o Femenino.'),
    body('ciudad').notEmpty().withMessage('La ciudad es obligatoria.')
];

// POST: Crear un nuevo registro (CREATE)
app.post('/api/users', personaValidationRules, (req, res) => {
    // 💡 LOG: Muestra lo que el Frontend envió
    console.log('\n--- Petición POST recibida ---');
    console.log('Datos:', req.body);

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        console.log('❌ Error 400: Fallo en la validación de campos.');
        return res.status(400).json({ errors: errors.array() });
    }

    const { dni, nombres, apellidos, fechaNacimiento, genero, ciudad } = req.body;

    // NOTA: Usamos el campo 'dni' para la restricción UNIQUE.
    const sql = `INSERT INTO personas (dni, nombres, apellidos, fechaNacimiento, genero, ciudad) VALUES (?, ?, ?, ?, ?, ?)`;
    const params = [dni, nombres, apellidos, fechaNacimiento, genero, ciudad];

    db.run(sql, params, function(err) {
        if (err) {
            console.error('❌ Error 500 en DB:', err.message);
            // Captura el error específico de DNI duplicado
            if (err.message.includes('UNIQUE constraint failed')) {
                 return res.status(500).json({ error: 'Error al insertar usuario: El DNI ya existe en la base de datos.' });
            }
            return res.status(500).json({ error: 'Error desconocido al insertar usuario.', details: err.message });
        }

        // 💡 LOG: Éxito en la inserción
        console.log(`✅ Registro insertado con éxito. ID: ${this.lastID}`);
        console.log('----------------------------\n');

        res.status(201).json({
            message: `Registro creado exitosamente. ID: ${this.lastID}`,
            id: this.lastID
        });
    });
});

// GET: Obtener todos los registros (READ)
app.get('/api/users', (req, res) => {
    const sql = "SELECT * FROM personas ORDER BY id DESC";
    db.all(sql, [], (err, rows) => {
        if (err) {
            console.error('❌ Error 500 al obtener registros:', err.message);
            return res.status(500).json({ error: 'Error al obtener registros.', details: err.message });
        }
        // Devolvemos los registros
        res.json(rows);
    });
});

// GET por ID, PUT y DELETE (mantienen la lógica CRUD completa)
// ... (Aquí irían las rutas PUT y DELETE completas, omitidas para enfocar en el POST)

// PUT: Actualizar un registro (UPDATE)
app.put('/api/users/:id', personaValidationRules, (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    const { dni, nombres, apellidos, fechaNacimiento, genero, ciudad } = req.body;
    const id = req.params.id;

    // Nota: El DNI no se permite cambiar si la columna es UNIQUE y ya existe otro.
    // Usamos el id para asegurar el UPDATE.
    const sql = `UPDATE personas SET nombres = ?, apellidos = ?, fechaNacimiento = ?, genero = ?, ciudad = ? WHERE id = ?`;
    const params = [nombres, apellidos, fechaNacimiento, genero, ciudad, id];

    db.run(sql, params, function(err) {
        if (err) {
            return res.status(500).json({ error: 'Error al actualizar usuario.', details: err.message });
        }
        if (this.changes === 0) {
            return res.status(404).json({ message: 'Usuario no encontrado.' });
        }
        res.status(200).json({ message: 'Registro actualizado exitosamente' });
    });
});

// DELETE: Eliminar un registro (DELETE)
app.delete('/api/users/:id', (req, res) => {
    const id = req.params.id;
    const sql = `DELETE FROM personas WHERE id = ?`;

    db.run(sql, id, function(err) {
        if (err) {
            return res.status(500).json({ error: 'Error al eliminar usuario.', details: err.message });
        }
        if (this.changes === 0) {
            return res.status(404).json({ message: 'Usuario no encontrado.' });
        }
        res.status(200).json({ message: 'Registro eliminado exitosamente' });
    });
});


// 6. Ruta Raíz (Prueba)
app.get('/', (req, res) => {
  res.send('¡El servidor Node con Express y CRUD completo está activo!');
});


// 7. Inicio del Servidor
app.listen(PORT, () => {
  console.log(`\n---------------------------------------------------------`);
  console.log(`¡API Express en ejecución!`);
  console.log(`API escuchando en: http://localhost:${PORT}`);
  console.log(`---------------------------------------------------------\n`);
});
