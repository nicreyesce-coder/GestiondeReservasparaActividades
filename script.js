let reservas = [];
let editIndex = -1;
const DURACION_ACTIVIDAD_HRS = 1;

const CARRERAS_POR_FACULTAD = {
	"Ciencias e Ingeniería": [
		"Ingeniería de Sistemas e Informática",
		"Ingeniería Electrónica con mención en Telecomunicaciones",
		"Ingeniería Industrial",
		"Ingeniería Ambiental",
	],
	"Ciencias Contables, Económicas y Financieras": [
		"Marketing y Negocios Internacionales",
		"Contabilidad con mención en Finanzas",
		"Administración",
	],
	"Humanidades y Ciencias Sociales": [
		"Educación Primaria e Interculturalidad",
		"Educación Inicial",
		"Comunicación y Medios digitales",
		"Derecho",
	],
	"Ciencias de la Salud": [
		"Psicología",
		"Enfermería",
		"Farmacia y Bioquímica",
		"Nutrición y Dietética",
	],
};

const form = document.getElementById("reservaForm");
const nombreInput = document.getElementById("nombre");
const matriculaInput = document.getElementById("matricula");
const actividadSelect = document.getElementById("actividad");
const fechaInput = document.getElementById("fecha");

const facultadSelect = document.getElementById("facultad");
const carreraSelect = document.getElementById("carrera");

const cicloSelect = document.getElementById("ciclo");
const horarioDisponibleSelect = document.getElementById("horarioDisponible");

const matricularInput = document.getElementById("matricular");
const btnGuardar = document.getElementById("btnGuardar");
const btnCancelar = document.getElementById("btnCancelar");
const tablaBody = document.querySelector("#tablaReservas tbody");

function actualizarCarreras() {
	const facultadSeleccionada = facultadSelect.value;
	carreraSelect.innerHTML = ""; 

	if (facultadSeleccionada && CARRERAS_POR_FACULTAD[facultadSeleccionada]) {
		carreraSelect.disabled = false;
		carreraSelect.innerHTML = '<option value="">Seleccione Carrera</option>';

		CARRERAS_POR_FACULTAD[facultadSeleccionada].forEach((carrera) => {
			const option = document.createElement("option");
			option.value = carrera;
			option.textContent = carrera;
			carreraSelect.appendChild(option);
		});
	} else {
		carreraSelect.disabled = true;
		carreraSelect.innerHTML =
			'<option value="">Seleccione Facultad primero</option>';
	}
}

function formatTime(date) {
	const hours = String(date.getHours()).padStart(2, "0");
	const minutes = String(date.getMinutes()).padStart(2, "0");
	return `${hours}:${minutes}`;
}

function generarSlotsPosibles() {
	const slots = [];
	for (let h = 8; h < 20; h++) {
		let inicio = new Date();
		inicio.setHours(h, 0, 0, 0);

		let fin = new Date(inicio.getTime());
		fin.setHours(fin.getHours() + DURACION_ACTIVIDAD_HRS); 

		if (fin.getHours() <= 20) {
			slots.push({
				inicio: formatTime(inicio),
				fin: formatTime(fin),
			});
		}
	}
	return slots;
}

function actualizarHorariosDisponibles() {
	const actividad = actividadSelect.value;
	const fecha = fechaInput.value;

	horarioDisponibleSelect.innerHTML =
		'<option value="">Cargando horarios...</option>';

	if (!actividad || !fecha) {
		horarioDisponibleSelect.innerHTML =
			'<option value="">Horario (Seleccione Actividad y Fecha)</option>';
		return;
	}

	const todosLosSlots = generarSlotsPosibles();

	const reservasEnMismoDia = reservas.filter(
		(res, index) =>
			res.actividad === actividad && res.fecha === fecha && index !== editIndex
	);

	const slotsDisponibles = todosLosSlots.filter((slot) => {
		const conflicto = reservasEnMismoDia.some((reserva) => {
			return slot.inicio < reserva.horarioFin && slot.fin > reserva.horarioInicio;
		});
		return !conflicto;
	});

	horarioDisponibleSelect.innerHTML =
		'<option value="">Seleccione Horario Disponible</option>';
	if (slotsDisponibles.length === 0 && editIndex === -1) {
		horarioDisponibleSelect.innerHTML =
			'<option value="">NO HAY HORARIOS DISPONIBLES</option>';
	} else {
		let horarioOriginal = null;
		if (editIndex !== -1) {
			const reservaActual = reservas[editIndex];
			horarioOriginal = `${reservaActual.horarioInicio}-${reservaActual.horarioFin}`;
		}

		slotsDisponibles.forEach((slot) => {
			const horarioTexto = `${slot.inicio} - ${slot.fin}`;
			const option = document.createElement("option");
			option.value = `${slot.inicio}-${slot.fin}`;
			option.textContent = horarioTexto;
			horarioDisponibleSelect.appendChild(option);
		});

		if (
			horarioOriginal &&
			!slotsDisponibles.some((s) => `${s.inicio}-${s.fin}` === horarioOriginal)
		) {
			const option = document.createElement("option");
			option.value = horarioOriginal;
			option.textContent = `${reservas[editIndex].horarioInicio} - ${reservas[editIndex].horarioFin} (Actual)`;
			horarioDisponibleSelect.prepend(option);
		}

		if (horarioOriginal) {
			horarioDisponibleSelect.value = horarioOriginal;
		}
	}
}

function validarCampos() {
	const matricula = matriculaInput.value.trim();
	if (!/^[a-zA-Z0-9]{8}$/.test(matricula)) {
		alert(
			"El código de matrícula debe tener exactamente 8 caracteres alfanuméricos."
		);
		return false;
	}

	const fechaSeleccionada = new Date(fechaInput.value);
	const hoy = new Date();
	hoy.setHours(0, 0, 0, 0);
	if (fechaSeleccionada < hoy) {
		alert("La fecha de la reserva debe ser hoy o una fecha futura.");
		return false;
	}

	if (horarioDisponibleSelect.value === "") {
		alert("Debe seleccionar un horario disponible.");
		return false;
	}

	return true;
}

function limpiarFormulario() {
	form.reset();
	editIndex = -1;
	btnGuardar.textContent = "Agregar Reserva";
	btnGuardar.classList.remove("btn-warning");
	btnGuardar.classList.add("btn-success");
	btnCancelar.style.display = "none";

	facultadSelect.value = "";
	actualizarCarreras(); 
	horarioDisponibleSelect.innerHTML =
		'<option value="">Horario (Seleccione Actividad y Fecha)</option>';
}

function mostrarReservas() {
	tablaBody.innerHTML = "";
	reservas.forEach((reserva, index) => {
		const fila = document.createElement("tr");

		const matriculadoClase = reserva.matricular
			? "table-success-subtle"
			: "table-light";
		fila.classList.add(matriculadoClase);

		const horarioTexto = `${reserva.horarioInicio} - ${reserva.horarioFin}`;

		fila.innerHTML = `
            <td>${reserva.nombre}</td>
            <td>${reserva.matricula}</td>
            <td>${reserva.actividad}</td>
            <td>${reserva.fecha}</td>
            <td>${reserva.carrera}</td>
            <td>${reserva.facultad}</td>
            <td>${reserva.ciclo}</td>
            <td>${horarioTexto}</td>
            <td>${reserva.matricular ? " Sí" : " No"}</td>
            <td>
                <div class="d-flex gap-2">
                    <button class="btn btn-sm btn-edit" onclick="editarReserva(${index})">Editar</button>
                    <button class="btn btn-sm btn-delete" onclick="eliminarReserva(${index})">Eliminar</button>
                </div>
            </td>
        `;
		tablaBody.appendChild(fila);
	});
}

function agregarReserva(event) {
	event.preventDefault();
	if (!validarCampos()) return;

	const [horarioInicio, horarioFin] = horarioDisponibleSelect.value.split("-");

	const reservaNueva = {
		nombre: nombreInput.value.trim(),
		matricula: matriculaInput.value.trim(),
		actividad: actividadSelect.value,
		fecha: fechaInput.value,
		carrera: carreraSelect.value,
		facultad: facultadSelect.value,
		ciclo: cicloSelect.value,
		horarioInicio: horarioInicio,
		horarioFin: horarioFin,
		matricular: matricularInput.checked,
	};

	if (editIndex !== -1) {
		reservas[editIndex] = reservaNueva;
		alert("Reserva actualizada con éxito.");
	} else {
		alert("Reserva registrada y matriculación confirmada.");
		reservas.push(reservaNueva);
	}

	mostrarReservas();
	limpiarFormulario();
}

window.editarReserva = function (index) {
	const reserva = reservas[index];
	nombreInput.value = reserva.nombre;
	matriculaInput.value = reserva.matricula;
	actividadSelect.value = reserva.actividad;
	fechaInput.value = reserva.fecha;

	facultadSelect.value = reserva.facultad;
	actualizarCarreras();
	carreraSelect.value = reserva.carrera;

	cicloSelect.value = reserva.ciclo;
	matricularInput.checked = reserva.matricular;
	editIndex = index;

	actualizarHorariosDisponibles();

	btnGuardar.textContent = "Guardar cambios";
	btnGuardar.classList.remove("btn-success");
	btnGuardar.classList.add("btn-warning");
	btnCancelar.style.display = "inline-block";
};

window.eliminarReserva = function (index) {
	if (confirm("¿Está seguro que desea eliminar esta reserva?")) {
		reservas.splice(index, 1);
		mostrarReservas();
		if (editIndex === index) {
			limpiarFormulario();
		}
		alert("Reserva eliminada.");
	}
};

function cancelarEdicion() {
	limpiarFormulario();
}

form.addEventListener("submit", agregarReserva);
btnCancelar.addEventListener("click", cancelarEdicion);
actividadSelect.addEventListener("change", actualizarHorariosDisponibles);
fechaInput.addEventListener("change", actualizarHorariosDisponibles);
facultadSelect.addEventListener("change", actualizarCarreras);

// Inicialización de la tabla y los selects
mostrarReservas();
actualizarCarreras();