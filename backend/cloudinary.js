require("dotenv").config();
const cloudinary = require("cloudinary").v2;

// Configuracion de  almacenamiento en la nube

//usamos .trim() para eliminar espacios accidentales al final de cada linea en .env

const cloudName = (process.env.CLOUDINARY_CLOUD_NAME || "").trim();
const apiKey = (process.env.CLOUDINARY_API_KEY || "").trim();
const apiSecret = (process.env.CLOUDINARY_API_SECRET || "").trim();

cloudinary.config({ 
    cloud_name: cloudName, 
    api_key: apiKey, 
    api_secret: apiSecret 
});

//recibe una imagen en un formato Base64 desde el frontend, la sube 
//a cloudinary en la carpeta "mi_tienda_productos" y retorna un enlace seguro de tipo (https)

async function subirImagenCloudinary(imagenBase64) {
    if (!cloudName || !apiKey || !apiSecret) {
        throw new Error("Credenciales de Cloudinary no configuradas en el archivo .env.");
    }
    //detectar si el api secret se copio truncado "..." desde la tabla de cloudinary
    if (apiSecret.includes("...")) {
        throw new Error(
            "El API Secret de Cloudinary .env esta incompleta" );
    }

    const resultado = await cloudinary.uploader.upload(imagenBase64, {
        folder: "mi_tienda_productos",
        resource_type: "image",
    });    
    
    //retornamos la url publica segura (https:///.....)
    
    return resultado.secure_url;
}

module.exports = {subirImagenCloudinary};