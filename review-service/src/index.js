const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(cors());

// ================= CONFIG DATABASE =================
const dbConfig = {
    host: process.env.DB_HOST || 'review-db',  // nama service di docker-compose
    port: process.env.DB_PORT || 3306,         // port internal container MySQL
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'secret',
    database: process.env.DB_NAME || 'review_db',
};

// ================= INIT DATABASE =================
async function initDB() {
    try {
        const connection = await mysql.createConnection({
            host: dbConfig.host,
            port: dbConfig.port,
            user: dbConfig.user,
            password: dbConfig.password,
        });

        // Buat database jika belum ada
        await connection.query(`CREATE DATABASE IF NOT EXISTS ${dbConfig.database}`);
        await connection.changeUser({ database: dbConfig.database });

        // Buat tabel reviews jika belum ada
        await connection.query(`
            CREATE TABLE IF NOT EXISTS reviews (
                id INT AUTO_INCREMENT PRIMARY KEY,
                course_id INT NOT NULL,
                rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
                review_text TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        console.log("Database & Table Ready");
        await connection.end();
    } catch (err) {
        console.error("Error initializing database:", err.message);
        process.exit(1); // hentikan service jika DB gagal
    }
}

// ================= CREATE POOL =================
// Supaya setiap request tidak bikin koneksi baru
const pool = mysql.createPool(dbConfig);

// ================= POST /reviews =================
app.post('/reviews', async (req, res) => {
    const { course_id, rating, review_text } = req.body;

    if (!course_id || !rating || rating < 1 || rating > 5) {
        return res.status(400).json({
            message: "Invalid input. Rating must be 1-5."
        });
    }

    try {
        const [result] = await pool.execute(
            'INSERT INTO reviews (course_id, rating, review_text) VALUES (?, ?, ?)',
            [course_id, rating, review_text]
        );

        res.status(201).json({
            id: result.insertId,
            course_id,
            rating,
            review_text
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ================= GET /reviews/:course_id =================
app.get('/reviews/:course_id', async (req, res) => {
    try {
        const [rows] = await pool.execute(
            'SELECT * FROM reviews WHERE course_id = ?',
            [req.params.course_id]
        );

        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ================= SERVER =================
const PORT = process.env.PORT || 3000;
app.listen(PORT, async () => {
    await initDB();
    console.log(`Review Service running on port ${PORT}`);
});
