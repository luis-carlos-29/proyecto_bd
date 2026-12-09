require("dotenv").config();
const mongoose = require("mongoose");

// 1. configuracion de la conexion a MongoDB(Local en Compas)
// En desarrollo local (Mongo compass) usa 127.0.0.1:27017
//En produccion (Mongo Atlas / render) toma la variable MONGO_URI de .env

const MONGO_URI = process.env.MONGO_URI || 
    "mongodb://127.0.0.1:27017/tienda_nosql";

mongoose
    .connect(MONGO_URI)
    .then(() => {
        const modo = process.env.NODE_ENV ? "Mongo Atlas" : "Mongo Compass";
        console.log(`Conexion exitosa con la DB de NoSQL: ${modo}`);
    })
    .catch((error) => {
        console.error("Error al conectar con la DB de NoSQL:", error.message);
    });

// 2. Definir el esquema y modelo NoSQL (Coleccion: "resenas")

const resenaSchema = new mongoose.Schema({
    producto:{
        type: String,
        required: true,
        trim: true,
    },
    cliente: {
        type: String,
        required: true,
        trim: true
    },
    calificacion: {
        type: Number,
        required: true,
        min: 1,
        max: 5,
    },
    comentario: {
        type: String,
        required: true,
        trim: true
    },
    etiquetas: {
        type: [String],
        default: [],
    },
    detalles: {
        pros: {type: String, default: "", trim: true},
        contras: {type: String, default: "", trim: true},
    },
    fecha: {
        type: Date,
        default: Date.now,
    },
});

// Creamos el modelo "resenas" que apuntara a la coleccion "resenas" en MongoDB
const Resena = mongoose.model("Resena", resenaSchema, "resena");

module.exports = Resena;





