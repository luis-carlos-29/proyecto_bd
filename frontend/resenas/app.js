const API_URL =
  window.location.hostname === "localhost" ||
  window.location.hostname === "127.0.0.1" ||
  window.location.protocol === "file:"
    ? "http://localhost:3000"
    : "https://proyecto-bd-6-81ml.onrender.com";

// Elementos del DOM
const listaResenas = document.getElementById("listaResenas");
const formularioResena = document.getElementById("formularioResena");
const resenaIdInput = document.getElementById("resenaId");
const resenaProductoInput = document.getElementById("resenaProducto");
const resenaClienteInput = document.getElementById("resenaCliente");
const resenaCalificacionInput = document.getElementById("resenaCalificacion");
const resenaEtiquetasInput = document.getElementById("resenaEtiquetas");
const resenaProsInput = document.getElementById("resenasPros");
const resenaContrasInput = document.getElementById("resenasContras");
const resenaComentarioInput = document.getElementById("resenaComentario");
const btnGuardarResena = document.getElementById("btnGuardarResena");
const btnCancelarResena = document.getElementById("btnCancelarResena");
const tituloFormularioResena = document.getElementById("tituloFormularioResena");

let resenasMemoria = [];

// 1. Cargar reseñas (READ)
async function cargarResenas() {
  if (!listaResenas) return;

  try {
    const respuesta = await fetch(`${API_URL}/resenas`);
    if (!respuesta.ok) {
      throw new Error(`Error al consultar reseñas: ${respuesta.status}`);
    }

    const resenas = await respuesta.json();
    resenasMemoria = Array.isArray(resenas) ? resenas : [];

    listaResenas.innerHTML = "";

    if (resenasMemoria.length === 0) {
      listaResenas.innerHTML =
        "<p style='color: #64748b;'>No hay reseñas registradas todavía.</p>";
      return;
    }

    resenasMemoria.forEach((resena) => {
      const calificacion = Number(resena.calificacion) || 5;
      const estrellasLlenas = "★".repeat(calificacion);
      const estrellasVacias = "☆".repeat(5 - calificacion);

      const fechaFormateada = resena.fecha
        ? new Date(resena.fecha).toLocaleString("es-ES", {
            dateStyle: "short",
            timeStyle: "short",
          })
        : "Reciente";

      const etiquetasHTML =
        Array.isArray(resena.etiquetas) && resena.etiquetas.length > 0
          ? `<div class="resena-etiquetas">
              ${resena.etiquetas
                .map((tag) => `<span class="etiqueta-mongo">#${tag}</span>`)
                .join("")}
            </div>`
          : "";

      const pros = resena.detalles?.pros || "";
      const contras = resena.detalles?.contras || "";
      const detallesHTML =
        pros || contras
          ? `<div class="resena-detalles">
              ${pros ? `<div class="detalle-item detalle-pros"><strong>Pros:</strong> ${pros}</div>` : ""}
              ${contras ? `<div class="detalle-item detalle-contras"><strong>Contras:</strong> ${contras}</div>` : ""}
            </div>`
          : "";

      const tarjeta = document.createElement("div");
      tarjeta.classList.add("tarjeta-resena");

      tarjeta.innerHTML = `
        <div class="resena-encabezado">
          <div>
            <div class="resena-producto">${resena.producto}</div>
            <div class="resena-cliente">Por: <strong>${resena.cliente}</strong></div>
          </div>
          <div class="resena-estrellas" title="Calificación: ${calificacion} de 5">
            ${estrellasLlenas}${estrellasVacias}
          </div>
        </div>

        <div class="resena-comentario">${resena.comentario}</div>

        ${detallesHTML}
        ${etiquetasHTML}

        <div class="resena-footer">
          <span class="resena-meta">Publicado: ${fechaFormateada}</span>
          <div class="acciones">
            <button class="btn-editar" onclick="cargarResenaEnFormulario('${resena._id}')">Editar</button>
            <button class="btn-eliminar" onclick="eliminarResena('${resena._id}')">Eliminar</button>
          </div>
        </div>
      `;

      listaResenas.appendChild(tarjeta);
    });
  } catch (error) {
    console.error("Error al cargar las reseñas:", error);
    listaResenas.innerHTML =
      "<p style='color: #dc2626;'>Error al conectar con el servidor para obtener las reseñas.</p>";
  }
}

// 2. Cargar datos en el formulario para editar
function cargarResenaEnFormulario(id) {
  const resena = resenasMemoria.find((r) => r._id === id);
  if (!resena) return;

  resenaIdInput.value = resena._id;
  resenaProductoInput.value = resena.producto;
  resenaClienteInput.value = resena.cliente;
  resenaCalificacionInput.value = resena.calificacion;
  resenaEtiquetasInput.value = Array.isArray(resena.etiquetas)
    ? resena.etiquetas.join(", ")
    : "";
  resenaProsInput.value = resena.detalles?.pros || "";
  resenaContrasInput.value = resena.detalles?.contras || "";
  resenaComentarioInput.value = resena.comentario;

  tituloFormularioResena.textContent = "Editar Reseña";
  btnGuardarResena.textContent = "Actualizar Reseña";
  btnCancelarResena.style.display = "block";
  resenaProductoInput.focus();
}

// 3. Cancelar edición
function cancelarEdicionResena() {
  if (!formularioResena) return;

  formularioResena.reset();
  resenaIdInput.value = "";
  tituloFormularioResena.textContent = "Registrar Reseña";
  btnGuardarResena.textContent = "Guardar Reseña";
  btnCancelarResena.style.display = "none";
}

if (btnCancelarResena) {
  btnCancelarResena.addEventListener("click", cancelarEdicionResena);
}

// 4. Crear o actualizar reseña (POST / PUT)
if (formularioResena) {
  formularioResena.addEventListener("submit", async (e) => {
    e.preventDefault();

    const id = resenaIdInput.value;
    const producto = resenaProductoInput.value.trim();
    const cliente = resenaClienteInput.value.trim();
    const calificacion = Number(resenaCalificacionInput.value);
    const comentario = resenaComentarioInput.value.trim();

    const etiquetas = resenaEtiquetasInput.value
      .split(",")
      .map((tag) => tag.trim())
      .filter((tag) => tag !== "");

    const detalles = {
      pros: resenaProsInput.value.trim(),
      contras: resenaContrasInput.value.trim(),
    };

    const datosResena = {
      producto,
      cliente,
      calificacion,
      comentario,
      etiquetas,
      detalles,
    };

    const textoOriginalBoton = btnGuardarResena.textContent;

    try {
      btnGuardarResena.disabled = true;
      btnGuardarResena.textContent = "Guardando...";

      const url = id ? `${API_URL}/resenas/${id}` : `${API_URL}/resenas`;
      const method = id ? "PUT" : "POST";

      const respuesta = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datosResena),
      });

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        alert(datos.mensaje || "Error al guardar la reseña");
        return;
      }

      cancelarEdicionResena();
      await cargarResenas();
    } catch (error) {
      console.error("Error al guardar la reseña:", error);
      alert("No se pudo guardar la reseña. Verifica que el backend esté activo.");
    } finally {
      btnGuardarResena.disabled = false;
      btnGuardarResena.textContent = textoOriginalBoton;
    }
  });
}

// 5. Eliminar reseña (DELETE)
async function eliminarResena(id) {
  const confirmar = confirm("¿Deseas eliminar esta reseña?");
  if (!confirmar) return;

  try {
    const respuesta = await fetch(`${API_URL}/resenas/${id}`, {
      method: "DELETE",
    });

    if (!respuesta.ok) {
      const datos = await respuesta.json();
      alert(datos.mensaje || "No se pudo eliminar la reseña");
      return;
    }

    if (resenaIdInput && resenaIdInput.value === id) {
      cancelarEdicionResena();
    }

    await cargarResenas();
  } catch (error) {
    console.error("Error al eliminar la reseña:", error);
    alert("Error de conexión al eliminar la reseña.");
  }
}

// Cargar al iniciar
cargarResenas();