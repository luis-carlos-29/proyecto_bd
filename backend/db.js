require("dotenv").config();
const mysql = require("mysql2");

const host = process.env.DB_HOST || "localhost";
const port = Number(process.env.DB_PORT) || 3306;
const user = process.env.DB_USER || "root";
const password = process.env.DB_PASSWORD || "";
const database = process.env.DB_NAME || "tienda";

const configuracion = {
  host,
  port,
  user,
  password,
  database,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000,
};

// TiDB Cloud / hosts remotos → SSL
if (host !== "localhost" && host !== "127.0.0.1") {
  configuracion.ssl = {
    minVersion: "TLSv1.2",
    rejectUnauthorized: true,
  };
}

// Pool (más estable que una sola conexión)
const pool = mysql.createPool(configuracion);

// Prueba al arrancar
pool.query("SELECT 1 AS ok", (error) => {
  if (error) {
    console.error("Error al conectar con la base de datos:", error.message);
    return;
  }
  console.log(`Pool MySQL/TiDB listo (${host}:${port}/${database})`);
});

// server.js ya usa conexion.query(...) — el pool es compatible
module.exports = pool;