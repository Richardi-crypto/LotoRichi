		
// ===============================================
// 1. ESTADO INICIAL Y VARIABLES (RESTAURADO)
// ===============================================
let datos = JSON.parse(localStorage.getItem("lotorichi")) || {
    configuracion: null,
    vendidos: [],
    compradores: [],
    historial: [],
    animacionEnCurso: { activa: false } 
};

let numerosSeleccionados = [];
let confetiLanzado = false;
let ultimaCuentaVendidos = (datos.vendidos) ? datos.vendidos.length : 0;

// ESTA LÍNEA ES LA QUE MUEVE EL 0001
let nSorteoActual = parseInt(localStorage.getItem("numeroSorteo")) || 1;

// ===============================================
// 2. DETECCIÓN DE ELEMENTOS
// ===============================================
const elementos = {
    fechaInput: document.getElementById("fechaSorteoAdmin"),
    botonCrear: document.getElementById("crearSorteo"),
    contenedor: document.getElementById("contenedorNumeros"),
    panelCompra: document.getElementById("panelCompra"),
    finalizarCompra: document.getElementById("finalizarCompra"),
    btnCancelar: document.getElementById("btnCancelar"),
    botonNuevo: document.getElementById("nuevoSorteo"),
    sortear: document.getElementById("sortear"),
    verRegistros: document.getElementById("verRegistros"),
    listaRegistros: document.getElementById("listaRegistros")
};
// ===============================================
// 3. ADMINISTRADOR: CONFIGURACIÓN (RESTAURADO)
// ===============================================
if (elementos.botonCrear) {
    elementos.botonCrear.addEventListener("click", () => {
        const sorteoExistente = JSON.parse(localStorage.getItem("lotorichi"));
        
        // Bloqueo de seguridad si ya hay uno activo
        if (sorteoExistente && sorteoExistente.configuracion && !sorteoExistente.ganador) {
            alert("⚠️ Ya tienes un sorteo activo."); return;
        }

        const f = document.getElementById("fechaSorteoAdmin").value;
        const p = document.getElementById("premio").value;
        
        // --- LIMPIEZA DE COMAS (ESTO ELIMINA EL ERROR DE TU IMAGEN) ---
        const cRaw = document.getElementById("cantidadNumeros").value.toString().replace(/,/g, "");
        const cosRaw = document.getElementById("costo").value.toString().replace(/,/g, "");
        
        const c = parseInt(cRaw);
	if (isNaN(c) || c < 2) { alert("⚠️ La cantidad de números debe ser un entero mayor a 1."); return; }
        const cos = parseFloat(cosRaw);
	
        // VALIDACIÓN
        const hoy = new Date().toISOString().split('T')[0];
        if (!f || f < hoy) {
            alert("⚠️ La fecha debe ser hoy o a futuro."); return;
        }

        // Si 'p' está lleno y 'c'/'cos' son números válidos, pasará:
        if (!p || isNaN(c) || isNaN(cos)) {
            alert("⚠️ Completa Premio, Cantidad y Costo correctamente."); 
            return;
        }

        // GUARDADO EN MEMORIA
        let nuevosDatos = {
            configuracion: { fecha: f, premio: p, cantidad: c, costo: cos },
            vendidos: [],
            compradores: [],
            historial: (sorteoExistente && sorteoExistente.historial) ? sorteoExistente.historial : [],
            ganador: null,
            animacionEnCurso: { activa: false }
        };

        datos = nuevosDatos;
        localStorage.setItem("lotorichi", JSON.stringify(nuevosDatos));
        
        alert("✅ ¡Sorteo Creado con Éxito!");
        actualizarMetricas();
        location.reload(); // <--- Al recargar, la Tarjeta 6 aparecerá con los datos
    });
}

// BOTÓN NUEVO SORTEO (SOLUCIÓN PUNTOS 2 Y 3)
if (elementos.botonNuevo) {
    elementos.botonNuevo.addEventListener("click", () => {
        if (confirm("¿Deseas finalizar este sorteo e iniciar el siguiente?")) {
            
            // 1. Calculamos el siguiente número (PUNTO 3)
            let actual = parseInt(localStorage.getItem("numeroSorteo")) || 1;
            let siguiente = actual + 1;
            
            // 2. Guardamos el nuevo número "a fuego" en la memoria
            localStorage.setItem("numeroSorteo", siguiente);
            nSorteoActual = siguiente; 

            // 3. Limpiamos los datos del sorteo anterior (PUNTO 2)
            datos.configuracion = null;
            datos.vendidos = [];      // Esto pone los números blancos en el usuario
            datos.compradores = [];   // Esto limpia la lista de nombres
            datos.animacionEnCurso = { activa: false };

            // 4. Guardamos la limpieza en el almacenamiento
            localStorage.setItem("lotorichi", JSON.stringify(datos));
            
            // 5. Borramos cualquier alerta de venta vieja
            localStorage.removeItem("lotorichi_nueva_venta");

            // 6. Recargamos para que el Dashboard muestre el nuevo número
            setTimeout(() => {
                location.reload();
            }, 100);
        }
    });
}

// 4. FRENO DE SEGURIDAD (SIN RETURN para no bloquear el resto del código)
    if (!datos || !datos.configuracion) {
        const ids = ["totalNumeros", "totalVendidos", "totalDisponibles", "porcentajeVendido"];
        ids.forEach(id => {
            const el = document.getElementById(id);
            if(el) el.innerText = "0";
        });
        
        const rec = document.getElementById("totalRecaudado");
        if(rec) rec.innerText = "S/ 0.00";

        if (typeof actualizarGrafico === "function") {
            actualizarGrafico(0, 100);
        }
        // ELIMINADO EL RETURN AQUÍ
    }

// ===============================================
// REALIZAR SORTEO CON ANIMACIÓN FLUIDA (CORREGIDO)
// ===============================================
if (elementos.sortear) {
    elementos.sortear.addEventListener("click", () => {
        if (!datos.vendidos || datos.vendidos.length === 0) {
            alert("❌ No hay números vendidos para sortear.");
            return;
        }

        const numGanador = datos.vendidos[Math.floor(Math.random() * datos.vendidos.length)];
        const comprador = datos.compradores.find(c => c.numeros.includes(numGanador));

        // PASO 1: Encendemos la señal
        datos.animacionEnCurso = { activa: true, numero: numGanador, nombre: comprador.nombre };
        localStorage.setItem("lotorichi", JSON.stringify(datos));

        const pantalla = document.getElementById("pantallaGanador");
        const numeroUI = document.getElementById("numeroGanador");
        const datosUI = document.getElementById("datosGanador");

        if (!pantalla || !numeroUI) return;

        pantalla.classList.remove("oculto");
        pantalla.style.display = "flex";
        numeroUI.style.color = "#fff"; 
        datosUI.innerHTML = "<span style='letter-spacing: 3px;'>SORTEANDO...</span>";

        let vueltasRealizadas = 0; 
        const totalVueltas = 50;   

        const intervalo = setInterval(() => {
            const numeroAzar = Math.floor(Math.random() * (datos.configuracion.cantidad || 100)) + 1;
            numeroUI.innerText = numeroAzar;
            vueltasRealizadas++; 

            if (vueltasRealizadas >= totalVueltas) {
                clearInterval(intervalo);
                
                numeroUI.innerText = numGanador;
                numeroUI.style.color = "#00ff9c";
                numeroUI.style.fontSize = "150px"; 
                numeroUI.style.textShadow = "0 0 20px #00ff9c";

                // --- 1. GUARDAR EN HISTORIAL (UNA SOLA VEZ) ---
                if (!datos.historial) datos.historial = [];
                
                const nSorteoActual = parseInt(localStorage.getItem("numeroSorteo")) || 1;
                const nombreDelGanador = comprador.nombre;
                const premioActual = datos.configuracion.premio;

               datos.historial.push({
                    sorteoNro: nSorteoActual,
                    numero: numGanador,
                    nombre: nombreDelGanador,
                    telefono: comprador.telefono,
                    fecha: new Date().toLocaleString(),
                    premio: datos.configuracion ? datos.configuracion.premio : "Sin Premio" // <--- ESTA ES LA LÍNEA QUE FALTA
                });
                
                localStorage.setItem("lotorichi", JSON.stringify(datos));

                // --- 2. MOSTRAR TEXTO EN PANTALLA ---
                datosUI.innerHTML = `
                <div style="animation: scaleUp 0.6s ease-out;">
                    <h1 style="margin:10px 0; font-size: 45px; color:#fff; text-transform: uppercase;">${nombreDelGanador}</h1>
                    <p style="color:#FFCC00; font-size: 24px; font-weight:bold; margin-bottom:10px;">
                        🏆 ¡HA GANADO: ${premioActual}! 🏆
                    </p>
                    <p style="color:#00ff9c; font-weight:bold; letter-spacing:3px;">¡FELICIDADES!</p>
                </div>`;

                // --- 3. EFECTOS FINALES ---
                if (typeof confetti === "function") {
                    confetti({ particleCount: 200, spread: 80, origin: { y: 0.6 } });
                }
                
                // --- 4. ACTUALIZAR EL HISTORIAL VISIBLE ---
                mostrarHistorial();
            }
        }, 80); 
    });
}

// ===============================================
// MOSTRAR GANADOR EN EL DASHBOARD (DEBAJO DEL GRÁFICO)
// ===============================================
function actualizarGanadorEnDashboard(ultimo) {
    // Buscamos un contenedor bajo el porcentaje, si no existe lo creamos o usamos el ID disponible
    const contenedorGanador = document.getElementById("ganadorRecienteDashboard") || document.getElementById("datosGanador"); 
    // Nota: en tu usuario.html se llama 'infoGanador', en admin no estaba definido, lo enviamos al historial o consola
    
    const display = document.getElementById("nombreGanadorDisplay");
    const numDisplay = document.getElementById("numeroGanadorDisplay");

    if (display && numDisplay) {
        display.innerText = ultimo.nombre;
        numDisplay.innerText = ultimo.numero;
        document.getElementById("bannerGanador")?.classList.remove("oculto");
    }
}

// SECCIÓN 7: FUNCIÓN DE CERRAR (RESTAURADA)
window.cerrarGanador = function() {
    const pA = document.getElementById("pantallaGanador");
    const pU = document.getElementById("pantallaGanadorUser");
    if(pA) pA.style.display = "none";
    if(pU) pU.style.display = "none";
    
    // Limpiamos la señal de animación para que no se quede pegado en "Sorteando..."
    datos.animacionEnCurso = { activa: false };
    localStorage.setItem("lotorichi", JSON.stringify(datos));
};

// Esta función la usa el botón que el cliente ve en su pantalla
window.finalizarAnimacionUsuario = function() {
    const pantalla = document.getElementById("pantallaGanadorUser");
    if(pantalla) {
        pantalla.style.display = "none";
        pantalla.classList.add("oculto");
    }
    // IMPORTANTE: Apaga la señal para que no le vuelva a salir al recargar
    apagarSenalAnimacion();
};

// La "llave maestra" que limpia la memoria
function apagarSenalAnimacion() {
    const storage = JSON.parse(localStorage.getItem("lotorichi"));
    if(storage) {
        // Ponemos la señal en 'false' para que el Vigilante se detenga
        storage.animacionEnCurso = { activa: false }; 
        localStorage.setItem("lotorichi", JSON.stringify(storage));
        datos = storage; 
    }
}
// ===============================================
// 6. USUARIO: CARGAR NÚMEROS Y COMPRA (OPTIMIZADO)
// ===============================================

function renderizarNumeros() {
    if (!elementos.contenedor) return;

    // --- BLOQUE DE ACTUALIZACIÓN DE TEXTOS PERSONALIZADOS ---
    const premioU = document.getElementById("userPremio");
    const fechaU = document.getElementById("userFecha");
    const costoU = document.getElementById("userCosto");

    if (datos.configuracion) {
        // 1. Premio en Mayúsculas
        if (premioU) {
            premioU.innerText = "🎁 PREMIO: " + datos.configuracion.premio.toUpperCase();
        }

        // 2. Fecha Sorteo: dd/mm/aaaa
        if (fechaU) {
            // Convertimos YYYY-MM-DD a DD/MM/AAAA
            const f = datos.configuracion.fecha.split("-").reverse().join("/");
            fechaU.innerText = "Fecha Sorteo: " + f;
        }

        // 3. Costo por Nro: S/ 00,000.00
        if (costoU) {
            const valorCosto = parseFloat(datos.configuracion.costo);
            costoU.innerText = "Costo por Nro: S/ " + formatearMoneda(valorCosto);
        }
    }
    // -------------------------------------------------------

    // 1. Tu Verificación de sorteo activo (Se mantiene igual)
    if (!datos.configuracion || !datos.configuracion.cantidad) {
        elementos.contenedor.innerHTML = "<p style='grid-column: 1/-1; opacity:0.6; text-align:center;'>No hay un sorteo activo en este momento.</p>";
        if (premioU) premioU.innerText = "PRÓXIMAMENTE";
        return;
    }

    // 2. Limpieza del contenedor
    elementos.contenedor.innerHTML = "";

    // 3. Dibujo de bolillas (Tu lógica que funciona perfecto)
    for (let i = 1; i <= datos.configuracion.cantidad; i++) {
        const numDiv = document.createElement("div");
        numDiv.classList.add("numero");
        numDiv.innerText = i;
        
        if (datos.vendidos && datos.vendidos.includes(i)) {
            numDiv.classList.add("vendido");
        } else {
            numDiv.addEventListener("click", () => {
                numDiv.classList.toggle("seleccionado");
                const n = i;
                if (numDiv.classList.contains("seleccionado")) {
                    if (!numerosSeleccionados.includes(n)) {
                        numerosSeleccionados.push(n);
                    }
                } else {
                    numerosSeleccionados = numerosSeleccionados.filter(x => x !== n);
                }

                if (document.getElementById("barraResumen")) {
                    actualizarBarraResumen();
                }
            });
        }
        elementos.contenedor.appendChild(numDiv);
    }
}

function actualizarBarraResumen() {
    const barra = document.getElementById("barraResumen");
    const texto = document.getElementById("textoFlotante");
    
    if (!barra || !texto) return;

    if (numerosSeleccionados.length > 0) {
        barra.style.display = "block"; 
        const costoUnitario = datos.configuracion.costo || 0;
        const total = numerosSeleccionados.length * costoUnitario;
        texto.innerHTML = `Elegidos: <b>${numerosSeleccionados.length}</b> | Total: <b>S/ ${total.toFixed(2)}</b>`;
    } else {
        barra.style.display = "none";
    }
}

function abrirFormulario() {
    const modal = document.getElementById("panelCompra");
    const textoResumen = document.getElementById("numerosSeleccionadosTexto");
    if (modal && textoResumen) {
        modal.style.display = "flex"; 
        textoResumen.innerHTML = `Reserva de números: <b>${numerosSeleccionados.sort((a,b)=>a-b).join(", ")}</b>`;
    }
}

// --- AQUÍ ESTÁ EL CAMBIO "CIRUJANO" DETALLADO ---
if (elementos.finalizarCompra) {
    elementos.finalizarCompra.onclick = () => {
        // 1. Captura de datos con tus variables originales
        const nom = document.getElementById("nombreComprador").value.trim();
        const ape = document.getElementById("apellidoComprador").value.trim();
        const tel = document.getElementById("telefonoComprador").value.trim();
        
        // 2. Validaciones estrictas
        if (!nom || !ape || !tel) {
            return alert("⚠️ Por favor completa tus datos.");
        }
        if (numerosSeleccionados.length === 0) {
            return alert("⚠️ No has seleccionado ningún número.");
        }

        // 3. ASEGURAR QUE EL OBJETO 'datos' TENGA LAS LISTAS NECESARIAS
        if (!datos.vendidos) datos.vendidos = [];
        if (!datos.compradores) datos.compradores = [];

        // 4. Mover números de 'seleccionados' a 'vendidos'
        numerosSeleccionados.forEach(n => {
            if (!datos.vendidos.includes(n)) {
                datos.vendidos.push(n);
            }
        });

        // 5. Registrar al comprador
        datos.compradores.push({ 
            nombre: `${nom} ${ape}`, 
            telefono: tel, 
            numeros: [...numerosSeleccionados] 
        });

        // 6. GUARDADO EN LOCALSTORAGE (Tu llave maestra)
        localStorage.setItem("lotorichi", JSON.stringify(datos));
        
        // Señal para el sistema
        localStorage.setItem('lotorichi_nueva_venta', `${nom} ${ape}`);

        // 7. ACTUALIZACIÓN VISUAL INMEDIATA
        alert("✅ ¡Compra realizada con éxito!");

        // Cerramos el panel y limpiamos la selección
        if (elementos.panelCompra) elementos.panelCompra.classList.add("oculto");
        
        // Ejecutamos las funciones de refresco que ya tienes
        if (typeof renderizarNumeros === "function") renderizarNumeros();
        if (typeof actualizarMetricas === "function") actualizarMetricas();
        if (typeof actualizarBarraResumen === "function") {
            numerosSeleccionados = []; // Limpiamos la lista global
            actualizarBarraResumen();
        }

        // 8. REFRESCO TOTAL (Para que el Admin y Dashboard se enteren)
        setTimeout(() => {
            location.reload();
        }, 800);
    };
}

if (elementos.btnCancelar) {
    elementos.btnCancelar.addEventListener("click", () => {
        document.getElementById("panelCompra").style.display = "none";
    });
}

// FUNCIÓN DE NOTIFICACIÓN (Cópiala tal cual al final si no la tienes)
function notificarVenta(nombre) {
    const audio = new Audio('https://www.myinstants.com/media/sounds/cash-register-purchase.mp3');
    audio.play().catch(() => {});

    const aviso = document.createElement("div");
    aviso.style = "position:fixed; top:20px; right:20px; background:#00ff9c; color:black; padding:15px 25px; border-radius:10px; font-weight:bold; z-index:10000; box-shadow:0 5px 15px rgba(0,0,0,0.3); font-family: sans-serif;";
    aviso.innerHTML = `💰 ¡Venta Exitosa: ${nombre}!`;
    document.body.appendChild(aviso);
}


  function actualizarMetricas() {
    // 1. MOTOR DE DATOS
    const t = (datos.configuracion) ? parseInt(datos.configuracion.cantidad.toString().replace(/,/g, "")) : 0;
    const v = (datos.vendidos) ? datos.vendidos.length : 0;

    // 2. NÚMERO DE SORTEO (0001)
    const displaySorteo = document.getElementById("numeroSorteo");
    if (displaySorteo) {
        displaySorteo.textContent = nSorteoActual.toString().padStart(4, '0');
    }

    // 3. BLOQUEO DE FECHAS PASADAS
    if (elementos.fechaInput) {
        const hoy = new Date().toISOString().split('T')[0];
        elementos.fechaInput.setAttribute('min', hoy);
    }

   // 4. FRENO DE SEGURIDAD (SIN EL RETURN)
    if (!datos || !datos.configuracion) {
        const ids = ["totalNumeros", "totalVendidos", "totalDisponibles", "porcentajeVendido"];
        ids.forEach(id => {
            const el = document.getElementById(id);
            if(el) el.innerText = "0";
        });
        
        const rec = document.getElementById("totalRecaudado");
        if(rec) rec.innerText = "S/ 0.00";

        if (typeof actualizarGrafico === "function") {
            actualizarGrafico(0, 100);
        }
        // Aquí NO va el return, solo cerramos la llave
    }

    // ===============================================
    // RECONSTRUCCIÓN TOTAL: TARJETA 6 (LILA Y BLANCO)
    // ===============================================
    const premioElem = document.getElementById("premioSorteo");
    
    if (premioElem) {
        // 1 y 2. Color lila y letras blancas (Accedemos al contenedor para pintar el fondo)
        if (premioElem.parentElement) {
            premioElem.parentElement.style.backgroundColor = "#8e44ad"; 
            premioElem.parentElement.style.color = "#ffffff";
        }
        
        // 3. Fuente y estilo del dashboard
        premioElem.style.color = "#ffffff";
        premioElem.style.fontWeight = "bold";

        if (datos.configuracion && datos.configuracion.premio) {
        const p = datos.configuracion.premio;
        // Limpiamos comas para validar si es un número real
        const pLimpio = p.toString().replace(/,/g, "");
        const esNum = !isNaN(pLimpio) && pLimpio.trim() !== "";

        if (esNum) {
            // USAMOS TU FUNCIÓN PARA COMAS Y DECIMALES + EL SIGNO S/
            premioElem.innerText = "S/ " + formatearMoneda(parseFloat(pLimpio));
        } else {
            // Texto siempre en MAYÚSCULAS
            premioElem.innerText = p.toString().toUpperCase();
        }
    } else {
        premioElem.innerText = "---";
    }
}

   // 6. MÉTRICAS DETALLADAS (RECAUDACIÓN Y COMAS)
    if (datos.configuracion) { 
        const costoIndividual = parseFloat(datos.configuracion.costo) || 0;
        
        if(document.getElementById("totalNumeros")) 
            document.getElementById("totalNumeros").innerText = t.toLocaleString('en-US');
        
        if(document.getElementById("totalVendidos")) 
            document.getElementById("totalVendidos").innerText = v.toLocaleString('en-US');
        
        if(document.getElementById("totalDisponibles")) 
            document.getElementById("totalDisponibles").innerText = (t - v).toLocaleString('en-US');
        
        if(document.getElementById("totalRecaudado")) {
            const totalR = v * costoIndividual;
            document.getElementById("totalRecaudado").innerText = "S/ " + formatearMoneda(totalR);
        }

        if(document.getElementById("porcentajeVendido")) {
            document.getElementById("porcentajeVendido").innerText = t > 0 ? ((v/t)*100).toFixed(1) + "%" : "0%";
        }
    }

    // 7. LÓGICA DE ESTADO (BOTONES)
    const estadoSorteo = document.getElementById("estadoSorteo");
    const btnNuevoSorteo = document.getElementById("nuevoSorteo");

    if (t > 0 && v >= t) {
        if (estadoSorteo) { estadoSorteo.innerText = "🔴 SORTEO CERRADO"; }
        if (btnNuevoSorteo) { btnNuevoSorteo.classList.remove("oculto"); btnNuevoSorteo.style.display = "block"; }
    } else {
        if (estadoSorteo) { estadoSorteo.innerText = "🟢 SORTEO ACTIVO"; }
        if (btnNuevoSorteo) { btnNuevoSorteo.classList.add("oculto"); btnNuevoSorteo.style.display = "none"; }
    }

    // 8. PROGRESO VISUAL
    if (typeof actualizarProgresoSemicirculo === "function") {
        actualizarProgresoSemicirculo(); 
    }
}

// ===============================================
// 5.1 MOTOR DEL GRÁFICO (ACTUALIZADO PARA TANQUE 3D)
// ===============================================
function actualizarGrafico(v, t) {
    const barra = document.getElementById("rellenoLiquido");
    const texto = document.getElementById("porcentajeTexto");
    
    // Si no existen los elementos del tanque, salimos de la función
    if (!barra || !texto) return;

    // Calculamos el porcentaje basado en números vendidos (v) y total (t)
    const porcentaje = t > 0 ? Math.min((v / t) * 100, 100) : 0;

    // Movemos la altura del div "liquido" (esto crea el efecto de llenado)
    barra.style.height = porcentaje + "%";
    
    // Actualizamos el número rojo en la base del tanque
    texto.innerText = Math.floor(porcentaje) + "%";
}


// ===============================================
// 7. VIGILANTE Y FUNCIONES DE CIERRE (CORREGIDO)
// ===============================================

function cerrarGanador() {
    const pantalla = document.getElementById("pantallaGanador");
    if(pantalla) {
        pantalla.classList.add("oculto");
        // Forzamos el cierre visual
        pantalla.style.display = "none";
    }
    
    // Limpiamos la señal en el almacenamiento para que no se repita
    const storage = JSON.parse(localStorage.getItem("lotorichi"));
    if(storage) {
        storage.animacionEnCurso = { activa: false };
        localStorage.setItem("lotorichi", JSON.stringify(storage));
    }
}

setInterval(() => {
    const storage = JSON.parse(localStorage.getItem("lotorichi"));
    if (!storage) return;

    // Actualizamos la variable global con lo que hay en memoria
    datos = storage; 
    
    // REGLA DE ORO: Redibujamos la Tarjeta 6 y las métricas cada segundo
    actualizarMetricas();
    datos = storage;
    actualizarMetricas(); 

    if (datos.animacionEnCurso && datos.animacionEnCurso.activa === true) {
        const p = datos.animacionEnCurso;
        
        const pantallaAdmin = document.getElementById("pantallaGanador");
        const pantallaUser = document.getElementById("pantallaGanadorUser");
        const pantallaActiva = pantallaAdmin || pantallaUser;
        
        if (pantallaActiva && (pantallaActiva.style.display === "none" || pantallaActiva.classList.contains("oculto"))) {
            
            const numG = document.getElementById("numeroGanador") || document.getElementById("numeroGanadorUser");
            const datG = document.getElementById("datosGanador") || document.getElementById("datosGanadorUser");

            pantallaActiva.classList.remove("oculto");
            pantallaActiva.style.display = "flex";
            if (datG) datG.innerText = "SORTEANDO...";

            let giros = 0;
            const maxGiros = 20; 
            const intervaloCarrusel = setInterval(() => {
                if (numG) {
                    numG.innerText = Math.floor(Math.random() * (datos.configuracion.cantidad || 100)).toString().padStart(2, '0');
                }
                giros++;

                if (giros >= maxGiros) {
                    clearInterval(intervaloCarrusel);
                    
                    if (numG) numG.innerText = p.numero;

                    if (pantallaAdmin) {
                        // --- VISTA ADMINISTRADOR (CON TELÉFONO) ---
                        // Buscamos el teléfono en la lista de compradores usando el número ganador
                        const ganadorEnDB = datos.compradores.find(c => String(c.numero) === String(p.numero));
                        const telefono = ganadorEnDB ? ganadorEnDB.telefono : "No registrado";
                        
                        datG.innerHTML = `
                            <div style="color: white; font-size: 28px; font-weight: bold; margin-bottom: 10px;">🎉 ${p.nombre} 🎉</div>
                            <div style="color: #00ff9c; font-size: 24px; font-weight: bold; background: rgba(0,0,0,0.4); padding: 10px 20px; border-radius: 10px; border: 1px solid #00ff9c;">
                                📱 TEL: ${telefono}
                            </div>
                        `;
                    } else {
                        // --- VISTA USUARIO (SOLO PREMIO, SIN TELÉFONO) ---
                        const premioReal = datos.configuracion ? datos.configuracion.premio : "SORPRESA";
                        
                        datG.innerHTML = `
                            <div style="color: white; font-size: 28px; font-weight: bold; margin-bottom: 15px;">🎉 ${p.nombre} 🎉</div>
                            <div style="background: rgba(255,255,255,0.1); padding: 12px 25px; border-radius: 12px; border: 2px solid #FFCC00; display: inline-block;">
                                <span style="color: #FFCC00; font-size: 22px; font-weight: bold;">
                                    🎁 PREMIO: ${premioReal.toUpperCase()}
                                </span>
                            </div>
                        `;
                    }

                    if(typeof confetti === "function") {
                        confetti({ particleCount: 200, spread: 100, origin: { y: 0.6 }, zIndex: 10001 });
                    }
                }
            }, 100);
        }
    }
}, 1000);

// EJECUCIÓN INICIAL AL CARGAR LA PÁGINA
window.onload = () => {
    actualizarMetricas();
    mostrarHistorial();
    cerrarGanador(); // Nos aseguramos de que la pantalla lila esté oculta al empezar
};

// =========================================================================
// FUNCIÓN DE ANIMACIÓN PARA EL USUARIO (SOLUCIÓN AL ERROR DEL "00" TRABADO)
// =========================================================================
function ejecutarAnimacionSincronizada(numReal, nombreReal) {
    const pantalla = document.getElementById("pantallaGanadorUser");
    const numeroUI = document.getElementById("numeroGanadorUser");
    const datosUI = document.getElementById("datosGanadorUser");

    // Freno de seguridad: si no están estos elementos, no hacemos nada.
    if(!pantalla || !numeroUI || !datosUI) return;

    // --- CORRECCIÓN CLAVE ---
    // Leemos los datos ACTUALIZADOS de la memoria del navegador 
    // justo antes de empezar la animación. Esto soluciona el "00" pegado.
    const datosUsuario = JSON.parse(localStorage.getItem("lotorichi"));
    
    // Obtenemos el premio y la cantidad máxima de números para que el giro funcione
    const premioSorteado = datosUsuario?.configuracion?.premio || "un Premio Sorpresa";
    const cantidadMaxNumeros = datosUsuario?.configuracion?.cantidad || 100;

    // 1. Mostramos la pantalla y configuramos el mensaje de "Suspenso"
    pantalla.style.display = "flex";
    pantalla.classList.remove("oculto");
    
    numeroUI.style.color = "white"; // Número blanco mientras gira
    datosUI.innerHTML = `<h2 style='color:#00ff9c; letter-spacing:2px; animation: pulse 1s infinite;'>
                          🍀 SORTEANDO EL PREMIO: <br> ${premioSorteado} 🍀
                         </h2>`;

    let vueltasRealizadas = 0;
    const totalVueltas = 50; // Cuántas veces cambiará el número antes de parar

    // 2. Arrancamos el giro de números
    const intervaloGiro = setInterval(() => {
        // --- EL CAMBIO ESTÁ AQUÍ ---
        // Ahora usamos 'cantidadMaxNumeros' que leímos arriba. 
        // Esto permite que los números giren del 1 hasta el máximo correcto.
        const numeroAlAzar = Math.floor(Math.random() * cantidadMaxNumeros) + 1;
        
        numeroUI.innerText = numeroAlAzar; // Mostramos el número pasando rápido
        vueltasRealizadas++;

        // 3. CUANDO LLEGA AL FINAL DE LAS VUELTAS
        if (vueltasRealizadas >= totalVueltas) {
            clearInterval(intervaloGiro); // Paramos el giro
            
            // RESULTADO FINAL: Mostramos el ganador y el premio con efectos
            numeroUI.innerText = numReal; 
            numeroUI.style.color = "#FFCC00"; // Dorado para el ganador
            numeroUI.style.textShadow = "0 0 30px #FFCC00, 0 0 50px #ffffff";
            
            // Armamos el mensaje de felicitación (Nombre y Premio)
            datosUI.innerHTML = `
                <div style="animation: scaleUp 0.6s ease-out;">
                    <h1 style="margin:10px 0; font-size: 45px; color:#fff; text-transform: uppercase;">${nombreReal}</h1>
                    <p style="color:#FFCC00; font-size: 24px; font-weight:bold; margin-bottom:10px;">
                        🏆 ¡HA GANADO: ${premioSorteado}! 🏆
                    </p>
                    <p style="color:#00ff9c; font-weight:bold; letter-spacing:3px;">¡FELICIDADES!</p>
                    
                    <button onclick="document.getElementById('pantallaGanadorUser').style.display='none'" 
                    style="margin-top:20px; padding:12px 30px; background:#00ff9c; color:#000; border:none; border-radius:50px; font-weight:bold; cursor:pointer; box-shadow: 0 4px 15px rgba(0,255,156,0.4);">
                        CERRAR RESULTADO
                    </button>
                </div>
            `;

            // 4. Lanzamos confeti
            if (typeof confetti === "function") {
                confetti({ particleCount: 250, spread: 100, origin: { y: 0.5 }, colors: ['#00ff9c', '#FFCC00', '#ffffff'] });
            }
        }
    }, 80); // Velocidad del giro
}

// ===============================================
// 8. INICIO AUTOMÁTICO Y ESCUCHA DE VENTAS
// ===============================================
document.addEventListener("DOMContentLoaded", () => {
    actualizarMetricas();
    renderizarNumeros();
    mostrarHistorial();

    // NUEVO: Esto permite que si tienes el Admin abierto, 
    // detecte la compra que hizo un usuario en otra pestaña.
    window.addEventListener('storage', (e) => {
        if (e.key === 'lotorichi_nueva_venta') {
            const nombreDelComprador = e.newValue;
            if (nombreDelComprador) {
                // 1. Suena y sale el mensaje verde en el Admin
                notificarVenta(nombreDelComprador);
                // 2. Se actualizan los números (recaudado, vendidos) automáticamente
                actualizarMetricas();
                mostrarHistorial();
            }
        }
    });
});

function notificarVenta(nombreComprador) {
    // A. Sonido de dinero
    const sonidoCaja = new Audio('https://www.myinstants.com/media/sounds/cash-register-purchase.mp3');
    sonidoCaja.play().catch(error => console.log("Audio esperando interacción"));

    // B. Crear el rectángulo verde mejorado
    const avisoVerde = document.createElement("div");
    
    // Aplicamos los estilos uno por uno para asegurar que se vea perfecto
    avisoVerde.style.position = "fixed";
    avisoVerde.style.top = "20px";
    avisoVerde.style.right = "20px";
    avisoVerde.style.background = "#00ff9c"; // Tu verde neón
    avisoVerde.style.color = "#000"; // Letras negras para que resalten
    avisoVerde.style.padding = "20px 30px";
    avisoVerde.style.borderRadius = "15px";
    avisoVerde.style.fontWeight = "bold";
    avisoVerde.style.zIndex = "10000"; // Muy importante para que salga al frente
    avisoVerde.style.boxShadow = "0 0 20px rgba(0,255,156,0.5)";
    avisoVerde.style.fontSize = "18px";
    avisoVerde.style.fontFamily = "sans-serif";
    
    avisoVerde.innerHTML = `💰 ¡Venta Exitosa: ${nombreComprador}!`;

    document.body.appendChild(avisoVerde);

    // Se quita solo después de 4 segundos
    setTimeout(() => { 
        avisoVerde.style.opacity = "0";
        avisoVerde.style.transition = "opacity 0.5s";
        setTimeout(() => avisoVerde.remove(), 500);
    }, 4000);
}

// ===============================================
// FUNCIÓN DEL BOTÓN VER COMPRADORES (VENTANA CON SCROLL)
// ===============================================
function toggleCompradores() {
    const contenedor = document.getElementById('listaCompradoresContainer');
    if (!contenedor) return;

    if (contenedor.style.display === 'none' || contenedor.style.display === '') {
        contenedor.style.display = 'block';
        
  
// 1. Diseño del buscador (FONDO BLANCO PERO SIN TOCAR EL ANCHO GENERAL)
const buscadorHTML = `
    <div style="display: flex; gap: 10px; margin-bottom: 15px; padding: 5px;">
        <input type="text" id="buscarNombre" placeholder="🔍 Buscar por nombre..." 
            style="flex: 1 !important; padding: 10px !important; border-radius: 8px !important; border: 1px solid #ccc !important; background-color: #ffffff !important; color: #1a1a1a !important; font-size: 13px !important; text-align: left !important;">
        
        <input type="text" id="buscarNumero" placeholder="🔢 Nº..." 
            style="width: 80px !important; padding: 10px !important; border-radius: 8px !important; border: 1px solid #ccc !important; background-color: #ffffff !important; color: #1a1a1a !important; font-size: 13px !important; text-align: center !important;">
    </div>
    <div id="listaItemsCompradores" style="max-height: 280px; overflow-y: auto; padding-right: 5px;">
    </div>
`;

contenedor.innerHTML = buscadorHTML;

// --- REGRESANDO A TU CONFIGURACIÓN ORIGINAL DE ANCHO ---
contenedor.style.width = "100%";
contenedor.style.maxWidth = "550px";  // ESTE ES EL VALOR QUE HACE QUE SE VEA AMPLIO
contenedor.style.background = "#1a1a1a"; 
contenedor.style.padding = "15px";
contenedor.style.borderRadius = "12px";
contenedor.style.margin = "15px auto";

const listaItems = document.getElementById('listaItemsCompradores');
const inputNombre = document.getElementById('buscarNombre');
const inputNumero = document.getElementById('buscarNumero');
        const renderFiltrados = () => {
            const tNombre = inputNombre.value.toLowerCase();
            const tNumero = inputNumero.value;
            const ventas = (datos && datos.compradores) ? datos.compradores : [];
            
            listaItems.innerHTML = "";

            // Filtrado dinámico
            const filtrados = ventas.filter(v => {
                const coincideNombre = v.nombre.toLowerCase().includes(tNombre);
                const nrosStr = Array.isArray(v.numeros) ? v.numeros.join(",") : v.numeros.toString();
                const coincideNumero = tNumero === "" || nrosStr.includes(tNumero);
                return coincideNombre && coincideNumero;
            });

            if (filtrados.length === 0) {
                listaItems.innerHTML = "<p style='color:#888; text-align:center; font-size:13px; padding:20px;'>No se encontraron resultados</p>";
                return;
            }

            // Dibujar registros (Mostramos todos, el scroll limita la vista a los primeros 5-6)
            [...filtrados].reverse().forEach(v => {
                const div = document.createElement('div');
                div.style.background = "#252525"; 
                div.style.display = "flex";
                div.style.alignItems = "center";
                div.style.justifyContent = "space-between";
                div.style.padding = "10px 15px";
                div.style.marginBottom = "8px";
                div.style.borderRadius = "8px";
                
                const nros = Array.isArray(v.numeros) ? v.numeros.join(", ") : v.numeros;
                const fechaV = v.fecha || new Date().toLocaleDateString();
                const horaV = v.hora || new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
                const fontS = "13px";

                div.innerHTML = `
                    <div style="flex: 1.5; display: flex; flex-direction: column;">
                        <span style="font-weight: 600; font-size: ${fontS}; color: #ffffff;">👤 ${v.nombre.toUpperCase()}</span>
                        <div style="color: #45E3D0; font-size: ${fontS}; display: flex; gap: 8px; margin-top: 2px;">
                            <span>📅 ${fechaV}</span> <span>🕒 ${horaV}</span>
                        </div>
                    </div>
                    <div style="flex: 1; text-align: center;">
                        <span style="font-weight: 900; font-size: 17px; color: #ffffff;">${nros}</span>
                    </div>
                    <div style="flex: 1; text-align: right; color: #45E3D0;">
                        <span style="font-weight: bold; font-size: ${fontS};">📞 ${v.telefono}</span>
                    </div>
                `;
                listaItems.appendChild(div);
            });
        };

        // Escuchar escritura en los buscadores
        inputNombre.addEventListener('input', renderFiltrados);
        inputNumero.addEventListener('input', renderFiltrados);

        // Carga inicial
        renderFiltrados();

    } else {
        contenedor.style.display = 'none';
    }
}

// ===============================================
// INICIO ÚNICO: FECHAS, MÉTRICAS Y ESCUCHA DE VENTAS
// ===============================================
document.addEventListener("DOMContentLoaded", () => {
    // 1. Bloqueo de fechas (Calendario) - SOLO SI EXISTE EL INPUT
    const inputFecha = document.getElementById("fechaSorteoAdmin");
    if (inputFecha) {
        const hoy = new Date().toISOString().split('T')[0];
        inputFecha.setAttribute('min', hoy);
    }

    // 2. Carga inicial de datos (SOLO SI LAS FUNCIONES EXISTEN EN ESTA PÁGINA)
    
    // Si la función existe, actualiza métricas (Solo en Admin)
    if (typeof actualizarMetricas === 'function') {
        actualizarMetricas();
    }

    // ESTA LÍNEA ES LA QUE MUESTRA TUS NÚMEROS (Funciona en ambos si existe el contenedor)
    if (document.getElementById('contenedorNumeros')) {
        renderizarNumeros();
    }

    // Si la función existe, muestra el historial (Solo en Admin)
    if (typeof mostrarHistorial === 'function') {
        mostrarHistorial();
    }

    // 3. Listener para ventas en tiempo real (El aviso verde)
    window.addEventListener('storage', (e) => {
        if (e.key === 'lotorichi_nueva_venta') {
            const nombreDelComprador = e.newValue;
            if (nombreDelComprador) {
                // Solo notifica si la función de aviso verde existe
                if (typeof notificarVenta === 'function') {
                    notificarVenta(nombreDelComprador);
                }
                if (typeof actualizarMetricas === 'function') {
                    actualizarMetricas();
                }
                if (typeof mostrarHistorial === 'function') {
                    mostrarHistorial();
                }
            }
        }
    });
});

// ===============================================
// 6. HISTORIAL DE SORTEOS (CORREGIDO Y LIMPIO)
// ===============================================
function mostrarHistorial() {
    const hDiv = document.getElementById("historialSorteos");
    if (!hDiv) return; 

    if (!datos.historial || datos.historial.length === 0) {
        hDiv.innerHTML = "<p style='opacity:0.5; padding:10px; font-size:0.8rem;'>Aún no hay sorteos finalizados.</p>";
        return;
    }
    
    hDiv.innerHTML = datos.historial.slice().reverse().map((h, index) => {
        const nSorteo = h.sorteoNro || (datos.historial.length - index);
        const nGanador = h.numero || "---";
        const nombre = h.nombre || "Desconocido";
        const fecha = h.fecha || "";
        
        // 1. PREPARAMOS EL PREMIO DEL HISTORIAL
        let pOriginal = h.premio || "Sin Premio";
        let premioTexto = pOriginal;
        let vLimpio = pOriginal.toString().replace(/,/g, "");

        // 2. APLICAMOS EL FORMATO (S/, COMAS Y DECIMALES)
        if (!isNaN(vLimpio) && vLimpio.trim() !== "" && vLimpio !== "Sin Premio") {
            premioTexto = "S/ " + formatearMoneda(parseFloat(vLimpio));
        } else {
            premioTexto = pOriginal.toString().toUpperCase();
        }

        return `
            <div class="item-historial" style="border-left: 5px solid #7B39FD; margin-bottom: 12px; padding: 12px; background: white; box-shadow: 0 2px 8px rgba(0,0,0,0.08); border-radius: 10px;">
                <div style="display: flex; justify-content: space-between; align-items: center; width: 100%;">
                    
                    <div style="flex: 1;">
                        <b style="font-size: 0.8rem; color: #7B39FD; text-transform: uppercase;">SORTEO #${nSorteo.toString().padStart(4, '0')}</b>
                        <div style="font-size: 1rem; font-weight: 700; color: #0a3f40; margin: 3px 0;">${nombre.toUpperCase()}</div>
                        <div style="font-size: 0.85rem; color: #333; font-weight: 600; opacity: 0.9;">${fecha}</div>
                    </div>

                    <div style="flex: 1; text-align: center; border-left: 1px solid #eee; border-right: 1px solid #eee;">
                        <div style="font-size: 0.65rem; color: #7B39FD; font-weight: 800; letter-spacing: 1px;">PREMIO</div>
                        <div style="font-size: 0.95rem; font-weight: 800; color: #0a3f40;">${premioTexto.toUpperCase()}</div>
                    </div>

                    <div style="flex: 1; text-align: right;">
                        <b style="color: #7B39FD; font-size: 1.2rem; font-weight: 900;">N° ${nGanador}</b>
                    </div>

                </div>
            </div>
        `;
    }).join("");
}

function formatearInputMoneda(input) {
    let valor = input.value.replace(/[^\d.]/g, ""); 
    if (valor === "") return;
    let partes = valor.split(".");
    partes[0] = new Intl.NumberFormat('en-US').format(partes[0]);
    if (partes[1]) {
        partes[1] = partes[1].substring(0, 2);
    }
    input.value = partes.length > 1 ? partes[0] + "." + partes[1] : partes[0];
}

function formatearMoneda(numero) {
    return new Intl.NumberFormat('en-US', { 
        minimumFractionDigits: 2, 
        maximumFractionDigits: 2 
    }).format(numero);
}

// ESTO SE QUEDA SIEMPRE AL ÚLTIMO:
window.onload = () => {
    actualizarMetricas();
    mostrarHistorial();
};

// === CREAR FUNCIÓN PARA EL SEMICÍRCULO (NUEVA) ===
function actualizarProgresoSemicirculo() {
    // 1. Obtenemos cuántos se han vendido y el total configurado
    const vendidos = (datos.vendidos) ? datos.vendidos.length : 0;
    const total = (datos.configuracion) ? parseInt(datos.configuracion.cantidad.toString().replace(/,/g, "")) : 100;
    
    const barra = document.getElementById("barraProgreso");
    const texto = document.getElementById("porcentajeTexto");

    if (!barra || !texto) return;

    // 2. Calculamos el porcentaje
    let porcentaje = (vendidos / total) * 100;
    porcentaje = Math.min(Math.max(porcentaje, 0), 100);

    // 3. Escribimos el número en el centro
    texto.textContent = Math.round(porcentaje) + "%";

    // 4. Movemos la barra lila (la rotamos de 45 grados a 225 grados)
    const grados = 45 + (porcentaje * 1.8); 
    barra.style.transform = `rotate(${grados}deg)`;
}