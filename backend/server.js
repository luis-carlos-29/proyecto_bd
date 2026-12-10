require("dotenv").config();
const express = require("express");
const cors = require("cors");
const conexion = require("./db"); // importamis la conexion creada en db.js
const Resena = require("./mongo"); // Modelo de reseñas de MongoDB creado en mongo.js
const { subirImagenCloudinary } = require("./cloudinary");// srevicio de imagenes en cloudinary

const app = express();

//midelewares globales
app.use(cors()); //permite peticiones desde frontend

//aplicamos limites a 10 mb para el envio de imagenes en base64 hacia cloudinary
app.use(express.json({ limit: "10mb" })); // habilitar la lectura de datos en formato json en el cuerpo de la solicitud

// verificar que la tabla de productos en mysql tenga la columna "imagen_url" 

conexion.query("SHOW COLUMNS FROM productos LIKE 'imagen_url'", 
  (err, resultados)  => {
    if (!err &&  Array.isArray(resultados) && resultados.length === 0) {
      conexion.query(
        "ALTER TABLE productos ADD COLUMN imagen_url VARCHAR(500) DEFAULT NULL",
        (errAlter) => {
          if (errAlter) {
            console.error("Columna imagen_url verificada,agregada en la tabla 'productos'");
          }
        }
      );
    }
});


// Ruta de prueba
app.get("/", (req, res) => {
  res.send("Servidor funcionando correctamente");
});

// 1. Consultar productos
app.get("/productos", (req, res) => {
  const sql = "SELECT * FROM productos";

  conexion.query(sql, (error, resultados) => {
    if (error) {
      console.error("Error al consultar productos:", error);
      return res.status(500).json({
        mensaje: "Error al consultar los productos"
      });
    }

    res.json(resultados);
  });
});

// 2. Crear producto
app.post("/productos", async (req, res) => {
  try {
    const { nombre, precio, stock, imagen_base64, imagen_url } = req.body;

    if (!nombre || precio === undefined || stock === undefined) {
      return res.status(400).json({
        mensaje: "nombre, precio y stock son obligatorios",
      });
    }

    let UrlImagenFinal = imagen_url || null;

    // Si viene imagen en base64, subirla a Cloudinary
    if (imagen_base64) {
      UrlImagenFinal = await subirImagenCloudinary(imagen_base64);
    }

    const sql =
      "INSERT INTO productos (nombre, precio, stock, imagen_url) VALUES (?, ?, ?, ?)";
    const valores = [nombre, Number(precio), Number(stock), UrlImagenFinal];

    conexion.query(sql, valores, (error, resultado) => {
      if (error) {
        console.error("Error al crear producto:", error);
        return res.status(500).json({
          mensaje: "Error al crear el producto",
          detalle: `${error.code || ""} — ${error.sqlMessage || error.message}`,
        });
      }

      res.status(201).json({
        mensaje: "Producto creado correctamente",
        id: resultado.insertId,
        imagen_url: UrlImagenFinal,
      });
    });
  } catch (error) {
    console.error("Error al subir imagen o crear producto:", error.message);
    return res.status(500).json({
      mensaje: error.message || "Error al subir imagen o crear producto",
    });
  }
});

// 3. Actualizar producto
app.put("/productos/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const { nombre, precio, stock, imagen_base64, imagen_url } = req.body;
    let UrlImagenFinal = imagen_url || null;

    // si el usuario escogio una nueva imagen al editar la subimos a cloudinary y remplazamos el enlace
  if (imagen_base64) {
    UrlImagenFinal = await subirImagenCloudinary(imagen_base64);
  }
  
  const sql = "UPDATE productos SET nombre = ?, precio = ?, stock = ?, imagen_url = COALESCE(?, imagen_url) WHERE id = ?";
  const valores = [nombre, precio, stock, UrlImagenFinal, id];

    conexion.query(sql, valores, (error) => {
    if (error) {
      console.error("Error al actualizar producto:", error);
      return res.status(500).json({mensaje: "Error al actualizar el producto"});
    }
    res.json({
      mensaje: "Producto actualizado correctamente",
      imagen_url: UrlImagenFinal,
     });
    });
  } catch (error) {
    console.error("Error al actualizar producto o imagen:", error.message);
    res.status(500).json({
       mensaje: error.message || "Error al subir al actualizar imagen en cloudinary "
    });
  }
});

// 4. Eliminar producto
app.delete("/productos/:id", (req, res) => {
  const sql = "DELETE FROM productos WHERE id = ?";

  conexion.query(sql, [req.params.id], (error) => {
    if (error) {
      console.error("Error al eliminar producto:", error);
      return res.status(500).json({
        mensaje: "Error al eliminar el producto"
      });
    }

    res.json({
      mensaje: "Producto eliminado correctamente"
    });
  });
});

// 5. Consultar mensajes de contacto
app.get("/contactos", (req, res) => {
  const sql = `
    SELECT id, nombre, correo, asunto, mensaje, fecha
    FROM contactos
    ORDER BY fecha DESC, id DESC
  `;
  conexion.query(sql, (error, resultados) => {
    if (error) {
      console.error("Error al consultar contactos:", error);
      return res.status(500).json({
        mensaje: "Error al consultar los mensajes"
      });
    }

    res.json(resultados);
  });
});

// 6. Guardar un mensaje de contacto
app.post("/contactos", (req, res) => {
  const { nombre, correo, asunto, mensaje } = req.body;

  if (
    typeof nombre !== "string" ||
    typeof correo !== "string" ||
    typeof asunto !== "string" ||
    typeof mensaje !== "string" ||
    !nombre.trim() ||
    !correo.trim() ||
    !asunto.trim() ||
    !mensaje.trim()
  ) {
    return res.status(400).json({
      mensaje: "Debes completar todos los campos"
    });
  }

  const sql = `INSERT INTO contactos (nombre, correo, asunto, mensaje) VALUES (?, ?, ?, ?)`;

  const valores = [nombre.trim(),correo.trim(),asunto.trim(),mensaje.trim()];

  conexion.query(sql, valores, (error, resultado) => {
    if (error) {
      console.error("Error al guardar contacto:", error);
      return res.status(500).json({
        mensaje: "Error al guardar el mensaje de contacto"
      });
    }

    res.status(201).json({
      mensaje: "Mensaje guardado correctamente",
      id: resultado.insertId
    });
  });
});

// Actualizar un mensaje de contacto
app.put("/contactos/:id", (req, res) => {
  const { nombre, correo, asunto, mensaje } = req.body;

  if (
    typeof nombre !== "string" ||
    typeof correo !== "string" ||
    typeof asunto !== "string" ||
    typeof mensaje !== "string" ||
    !nombre.trim() ||
    !correo.trim() ||
    !asunto.trim() ||
    !mensaje.trim()
  ) {
    return res.status(400).json({
      mensaje: "Debes completar todos los campos"
    });
  }

  const sql = `
    UPDATE contactos
    SET nombre = ?, correo = ?, asunto = ?, mensaje = ?
    WHERE id = ?
  `;
  const valores = [
    nombre.trim(),
    correo.trim(),
    asunto.trim(),
    mensaje.trim(),
    req.params.id,
  ];

  conexion.query(sql, valores, (error, resultado) => {
    if (error) {
      console.error("Error al actualizar contacto:", error);
      return res.status(500).json({
        mensaje: "Error al actualizar el mensaje de contacto"
      });
    }

    if (resultado.affectedRows === 0) {
      return res.status(404).json({
        mensaje: "No se encontró el mensaje"
      });
    }

    res.json({
      mensaje: "Mensaje actualizado correctamente"
    });
  });
});

// 7. Eliminar un mensaje de contacto
app.delete("/contactos/:id", (req, res) => {
  const sql = "DELETE FROM contactos WHERE id = ?";

  conexion.query(sql, [req.params.id], (error, resultado) => {
    if (error) {
      console.error("Error al eliminar contacto:", error);
      return res.status(500).json({
        mensaje: "Error al eliminar el mensaje"
      });
    }

    if (resultado.affectedRows === 0) {
      return res.status(404).json({
        mensaje: "No se encontró el mensaje"
      });
    }
    res.json({
      mensaje: "Mensaje eliminado correctamente"
    });
  });
});

// ===================================================
// RUTAS DE RESEÑAS DE PRODUCTOS (MONGODB -NOSQL)
// ===================================================

//8. Obtener todas las reseñas (READ)
app.get("/resenas", async (req, res) => {
  try {
    const resenas = await Resena.find().sort({ fecha: -1 });
    res.json(resenas);
  } catch (error) {
    console.error("Error al consultar las reseñas:", error);
    res.status(500).json({ mensaje: "Error al consultar las reseñas" });
  }
});

//9.crear una nueva reseña (CREATE)
app.post("/resenas", async (req, res) => {
  try {
    const { producto, cliente, calificacion, comentario, etiquetas, detalles } = req.body;
    
    if (!producto || !cliente || !calificacion || !comentario) {
      return res
      .status(400)
      .json({ mensaje: "producto, cliente, calificacion y comentario son obligatorios" });
    }
    const nuevaResena = new Resena({
      producto,
      cliente,
      calificacion: Number(calificacion),
      comentario,
      etiquetas: Array.isArray(etiquetas) ? etiquetas : [],
      detalles: {
        pros: detalles?.pros || "",
        contras: detalles?.contras || "",
      },
    });
    const resenaGuardada = await nuevaResena.save();
    res.status(201).json({
      mensaje: "Reseña creada correctamente",
      id: resenaGuardada._id
    });
  } catch (error) {
    console.error("Error al crear la reseña:", error);
    res.status(500).json({ mensaje: "Error al guardar la reseña" });
  }
});

// 10. actualizar una reseña existente por su _id (UPDATE)

app.put("/resenas/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { producto, cliente, calificacion, comentario, etiquetas, detalles } = req.body;

    const resenaActualizada = await Resena.findByIdAndUpdate(
      id,
      {
        producto,
        cliente,
        calificacion: Number(calificacion),
        comentario,
        etiquetas: Array.isArray(etiquetas) ? etiquetas : [],
        detalles: {
          pros: detalles?.pros || "",
          contras: detalles?.contras || "",
        },
      },
      { new: true, runValidators: true }
    );
    if (!resenaActualizada) {
      return res.status(404).json({ mensaje: "Reseña no encontrada" });
    }

    res.json({
      mensaje: "Reseña actualizada correctamente",
      resena: resenaActualizada,
    });
  } catch (error) {
    console.error("Error al actualizar la reseña:", error);
    res.status(500).json({ mensaje: "Error al actualizar la reseña" });
  }
});

// 11. eliminar una reseña existente por su _id (DELETE)
app.delete("/resenas/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const resenaEliminada = await Resena.findByIdAndDelete(id);
    if (!resenaEliminada) {
      return res.status(404).json({mensaje: "Reseña no encontrada"});
    }
    res.json({ mensaje: "Reseña eliminada correctamente" });
  } catch (error) {
    console.error("Error al eliminar la reseña:", error);
    res.status(500).json({mensaje: "Error al eliminar la reseña"});
  }
}); 


// Iniciar servidor en el puerto 3000
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor iniciado en el puerto ${PORT}`);
});


