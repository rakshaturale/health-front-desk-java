const state = {
    departments: [],
    doctors: [],
    timeSlots: [],
    patients: [],
};

const titles = {
    dashboard: "Dashboard",
    checkin: "Patient Check-In",
    appointments: "Appointments",
    queue: "Waiting Room",
    directory: "Patient Directory",
};

document.addEventListener("DOMContentLoaded", async () => {
    bindNavigation();
    bindForms();
    await loadLookups();
    await refreshDashboard();
    setDefaultAppointmentDate();
});

function bindNavigation() {
    document.querySelectorAll(".nav-btn").forEach((button) => {
        button.addEventListener("click", () => showView(button.dataset.view));
    });
    document.querySelectorAll("[data-jump]").forEach((button) => {
        button.addEventListener("click", () => showView(button.dataset.jump));
    });
    document.getElementById("reset-data").addEventListener("click", async () => {
        await api("/api/reset", { method: "POST" });
        showToast("Sample clinic data has been restored.");
        await refreshCurrentView();
    });
}

function bindForms() {
    document.getElementById("checkin-form").addEventListener("submit", onRegister);
    document.getElementById("checkin-form").addEventListener("reset", () => clearErrors("checkin-form"));
    document.getElementById("appointment-form").addEventListener("submit", onBookAppointment);
    document.getElementById("appointment-department").addEventListener("change", fillDoctorOptions);
    document.getElementById("appointment-filter").addEventListener("change", loadAppointments);
    document.getElementById("queue-filter").addEventListener("change", loadQueue);
    document.getElementById("call-next").addEventListener("click", onCallNext);
    document.getElementById("search-form").addEventListener("submit", onSearch);
    document.getElementById("edit-patient-form").addEventListener("submit", onSavePatient);
    document.getElementById("edit-cancel").addEventListener("click", () => {
        document.getElementById("patient-detail-panel").hidden = true;
    });
}

async function showView(view) {
    document.querySelectorAll(".view").forEach((section) => {
        const active = section.id === `view-${view}`;
        section.classList.toggle("is-visible", active);
        section.hidden = !active;
    });
    document.querySelectorAll(".nav-btn").forEach((button) => {
        const active = button.dataset.view === view;
        button.classList.toggle("is-active", active);
        if (active) {
            button.setAttribute("aria-current", "page");
        } else {
            button.removeAttribute("aria-current");
        }
    });
    document.getElementById("view-title").textContent = titles[view];
    await refreshCurrentView(view);
}

async function refreshCurrentView(view = currentView()) {
    if (view === "dashboard") await refreshDashboard();
    if (view === "checkin") await loadLookups();
    if (view === "appointments") {
        await loadPatients();
        fillPatientOptions();
        await loadAppointments();
    }
    if (view === "queue") await loadQueue();
    if (view === "directory") await loadDirectory();
}

function currentView() {
    const active = document.querySelector(".nav-btn.is-active");
    return active ? active.dataset.view : "dashboard";
}

async function loadLookups() {
    const [departments, doctors, timeSlots] = await Promise.all([
        api("/api/departments"),
        api("/api/doctors"),
        api("/api/time-slots"),
    ]);
    state.departments = departments;
    state.doctors = doctors;
    state.timeSlots = timeSlots;
    fillSelect("patient-department", departments, "Select a department");
    fillSelect("appointment-department", departments, "Select a department");
    fillSelect("edit-department", departments);
    fillSelect("search-department", departments, "All departments", true);
    fillSelect("appointment-time", timeSlots, "Select a time slot");
    fillDoctorOptions();
}

async function refreshDashboard() {
    const stats = await api("/api/stats");
    document.querySelector("[data-testid='stat-patients']").textContent = stats.patientCount;
    document.querySelector("[data-testid='stat-appointments']").textContent = stats.scheduledAppointments;
    document.querySelector("[data-testid='stat-waiting']").textContent = stats.waitingPatients;
    document.querySelector("[data-testid='stat-called']").textContent = stats.calledPatients;
}

async function loadPatients() {
    state.patients = await api("/api/patients");
}

function fillPatientOptions() {
    const select = document.getElementById("appointment-patient");
    const current = select.value;
    select.innerHTML = `<option value="">Select a patient</option>` + state.patients
        .map((patient) => `<option value="${patient.id}">${escapeHtml(patient.fullName)} (${patient.id})</option>`)
        .join("");
    select.value = current;
}

function fillDoctorOptions() {
    const department = document.getElementById("appointment-department").value;
    const doctors = state.doctors.filter((doctor) => !department || doctor.department === department);
    const select = document.getElementById("appointment-doctor");
    select.innerHTML = `<option value="">Select a doctor</option>` + doctors
        .map((doctor) => `<option value="${escapeHtml(doctor.name)}">${escapeHtml(doctor.name)}</option>`)
        .join("");
}

function fillSelect(id, values, placeholder, keepEmptyValue = false) {
    const select = document.getElementById(id);
    const current = select.value;
    const options = [];
    if (placeholder) {
        options.push(`<option value="${keepEmptyValue ? "" : ""}">${placeholder}</option>`);
    }
    values.forEach((value) => options.push(`<option value="${escapeHtml(value)}">${escapeHtml(value)}</option>`));
    select.innerHTML = options.join("");
    if ([...select.options].some((option) => option.value === current)) {
        select.value = current;
    }
}

function setDefaultAppointmentDate() {
    document.getElementById("appointment-date").value = new Date().toISOString().slice(0, 10);
}

async function onRegister(event) {
    event.preventDefault();
    clearErrors("checkin-form");
    const payload = {
        fullName: valueOf("patient-fullname"),
        phoneNumber: valueOf("patient-phone"),
        age: numberOrNull("patient-age"),
        department: valueOf("patient-department"),
        visitReason: valueOf("patient-reason"),
        priority: document.querySelector("input[name='priority']:checked")?.value || "",
        checkInNow: document.getElementById("checkin-now").checked,
    };
    const clientErrors = validatePatient(payload);
    if (Object.keys(clientErrors).length) {
        showFieldErrors(clientErrors, {
            fullName: "error-fullname",
            phoneNumber: "error-phone",
            age: "error-age",
            department: "error-department",
            visitReason: "error-reason",
            priority: "error-priority",
        });
        showFormError("checkin-form-error", "Please correct the highlighted fields.");
        return;
    }
    try {
        const result = await api("/api/check-in", { method: "POST", body: payload });
        const extra = result.checkedIn ? " and added to the waiting room" : "";
        showToast(`${result.patient.fullName} was registered as ${result.patient.id}${extra}.`);
        event.target.reset();
        document.getElementById("checkin-now").checked = true;
        document.querySelector("[data-testid='priority-normal']").checked = true;
    } catch (error) {
        handleFormError(error, "checkin-form-error", {
            fullName: "error-fullname",
            phoneNumber: "error-phone",
            age: "error-age",
            department: "error-department",
            visitReason: "error-reason",
            priority: "error-priority",
        });
    }
}

async function onBookAppointment(event) {
    event.preventDefault();
    clearErrors("appointment-form");
    const payload = {
        patientId: valueOf("appointment-patient"),
        department: valueOf("appointment-department"),
        doctorName: valueOf("appointment-doctor"),
        date: valueOf("appointment-date"),
        timeSlot: valueOf("appointment-time"),
        notes: valueOf("appointment-notes"),
    };
    const clientErrors = {};
    if (!payload.patientId) clientErrors.patientId = "Patient is required";
    if (!payload.department) clientErrors.department = "Department is required";
    if (!payload.doctorName) clientErrors.doctorName = "Doctor is required";
    if (!payload.date) clientErrors.date = "Date is required";
    if (!payload.timeSlot) clientErrors.timeSlot = "Time slot is required";
    if (Object.keys(clientErrors).length) {
        showFieldErrors(clientErrors, {
            patientId: "error-appointment-patient",
            department: "error-appointment-department",
            doctorName: "error-appointment-doctor",
            date: "error-appointment-date",
            timeSlot: "error-appointment-time",
        });
        showFormError("appointment-form-error", "Please correct the highlighted fields.");
        return;
    }
    try {
        const appointment = await api("/api/appointments", { method: "POST", body: payload });
        showToast(`Appointment ${appointment.id} booked for ${appointment.patientName}.`);
        event.target.reset();
        setDefaultAppointmentDate();
        await loadAppointments();
    } catch (error) {
        handleFormError(error, "appointment-form-error", {
            patientId: "error-appointment-patient",
            department: "error-appointment-department",
            doctorName: "error-appointment-doctor",
            date: "error-appointment-date",
            timeSlot: "error-appointment-time",
        });
    }
}

async function loadAppointments() {
    const status = document.getElementById("appointment-filter").value;
    const query = status ? `?status=${encodeURIComponent(status)}` : "";
    const appointments = await api(`/api/appointments${query}`);
    const body = document.getElementById("appointments-body");
    if (!appointments.length) {
        body.innerHTML = `<tr><td colspan="6">No appointments match this filter.</td></tr>`;
        return;
    }
    body.innerHTML = appointments.map((appointment) => `
        <tr data-testid="appointment-row-${appointment.id}">
            <td>${appointment.id}</td>
            <td>${escapeHtml(appointment.patientName)}</td>
            <td>${escapeHtml(appointment.doctorName)}<br><span class="muted">${escapeHtml(appointment.department)}</span></td>
            <td>${appointment.date} ${formatTime(appointment.timeSlot)}</td>
            <td><span class="badge badge-${appointment.status}" data-testid="appointment-status-${appointment.id}">${labelize(appointment.status)}</span></td>
            <td class="actions">${appointmentActions(appointment)}</td>
        </tr>
    `).join("");
    body.querySelectorAll("[data-status]").forEach((button) => {
        button.addEventListener("click", () => updateAppointment(button.dataset.id, button.dataset.status));
    });
}

function appointmentActions(appointment) {
    if (appointment.status === "SCHEDULED") {
        return `
            <button type="button" class="btn btn-primary btn-small" data-id="${appointment.id}" data-status="CHECKED_IN" data-testid="appointment-checkin-${appointment.id}">Check in</button>
            <button type="button" class="btn btn-danger btn-small" data-id="${appointment.id}" data-status="CANCELLED" data-testid="appointment-cancel-${appointment.id}">Cancel</button>
        `;
    }
    if (appointment.status === "CHECKED_IN") {
        return `
            <button type="button" class="btn btn-primary btn-small" data-id="${appointment.id}" data-status="COMPLETED" data-testid="appointment-complete-${appointment.id}">Complete</button>
            <button type="button" class="btn btn-danger btn-small" data-id="${appointment.id}" data-status="CANCELLED" data-testid="appointment-cancel-${appointment.id}">Cancel</button>
        `;
    }
    return `<span class="muted">No actions</span>`;
}

async function updateAppointment(id, status) {
    try {
        const appointment = await api(`/api/appointments/${id}/status`, {
            method: "PATCH",
            body: { status },
        });
        showToast(`Appointment ${appointment.id} is now ${labelize(appointment.status)}.`);
        await loadAppointments();
    } catch (error) {
        showToast(error.message, true);
    }
}

async function loadQueue() {
    const status = document.getElementById("queue-filter").value;
    const entries = await api(`/api/queue?status=${encodeURIComponent(status)}`);
    const called = entries.find((entry) => entry.status === "CALLED")
        || (await api("/api/queue?status=CALLED"))[0];
    document.querySelector("[data-testid='now-serving']").textContent = called
        ? `Now serving: ${called.patientName} (${called.ticketNumber})`
        : "Now serving: none";
    const body = document.getElementById("queue-body");
    if (!entries.length) {
        body.innerHTML = `<tr><td colspan="6">No patients match this queue filter.</td></tr>`;
        return;
    }
    body.innerHTML = entries.map((entry) => `
        <tr data-testid="queue-row-${entry.id}">
            <td>${entry.ticketNumber}</td>
            <td>${escapeHtml(entry.patientName)}<br><span class="muted">${entry.patientId}</span></td>
            <td>${escapeHtml(entry.department)}</td>
            <td><span class="badge badge-${entry.priority}" data-testid="queue-priority-${entry.id}">${labelize(entry.priority)}</span></td>
            <td><span class="badge badge-${entry.status}" data-testid="queue-status-${entry.id}">${labelize(entry.status)}</span></td>
            <td class="actions">${entry.status === "COMPLETED"
                ? `<span class="muted">Done</span>`
                : `<button type="button" class="btn btn-secondary btn-small" data-complete="${entry.id}" data-testid="queue-complete-${entry.id}">Mark completed</button>`}</td>
        </tr>
    `).join("");
    body.querySelectorAll("[data-complete]").forEach((button) => {
        button.addEventListener("click", () => completeQueue(button.dataset.complete));
    });
}

async function onCallNext() {
    hideFormError("queue-error");
    try {
        const entry = await api("/api/queue/call-next", { method: "POST" });
        showToast(`Now calling ${entry.patientName}, ticket ${entry.ticketNumber}.`);
        await loadQueue();
    } catch (error) {
        showFormError("queue-error", error.message);
        showToast(error.message, true);
    }
}

async function completeQueue(id) {
    hideFormError("queue-error");
    try {
        const entry = await api(`/api/queue/${id}/complete`, { method: "PATCH" });
        showToast(`${entry.patientName} was marked completed.`);
        await loadQueue();
    } catch (error) {
        showFormError("queue-error", error.message);
        showToast(error.message, true);
    }
}

async function onSearch(event) {
    event.preventDefault();
    await loadDirectory();
}

async function loadDirectory() {
    const q = valueOf("patient-search");
    const department = valueOf("search-department");
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (department) params.set("department", department);
    const patients = await api(`/api/patients?${params.toString()}`);
    const body = document.getElementById("patients-body");
    if (!patients.length) {
        body.innerHTML = `<tr><td colspan="7" data-testid="patients-empty">No patients match this search.</td></tr>`;
        return;
    }
    body.innerHTML = patients.map((patient) => `
        <tr data-testid="patient-row-${patient.id}">
            <td>${patient.id}</td>
            <td>${escapeHtml(patient.fullName)}</td>
            <td>${escapeHtml(patient.phoneNumber)}</td>
            <td>${patient.age}</td>
            <td>${escapeHtml(patient.department)}</td>
            <td><span class="badge badge-${patient.priority}">${labelize(patient.priority)}</span></td>
            <td class="actions">
                <button type="button" class="btn btn-secondary btn-small" data-view-patient="${patient.id}" data-testid="patient-view-${patient.id}">View</button>
                <button type="button" class="btn btn-primary btn-small" data-edit-patient="${patient.id}" data-testid="patient-edit-${patient.id}">Edit</button>
            </td>
        </tr>
    `).join("");
    body.querySelectorAll("[data-view-patient], [data-edit-patient]").forEach((button) => {
        button.addEventListener("click", () => openPatient(button.dataset.viewPatient || button.dataset.editPatient));
    });
}

async function openPatient(id) {
    const patient = await api(`/api/patients/${id}`);
    document.getElementById("patient-detail-panel").hidden = false;
    document.querySelector("[data-testid='detail-id']").textContent = patient.id;
    document.querySelector("[data-testid='detail-reason']").textContent = patient.visitReason;
    document.getElementById("edit-patient-id").value = patient.id;
    document.getElementById("edit-fullname").value = patient.fullName;
    document.getElementById("edit-phone").value = patient.phoneNumber;
    document.getElementById("edit-age").value = patient.age;
    document.getElementById("edit-department").value = patient.department;
    document.getElementById("edit-reason").value = patient.visitReason;
    document.getElementById("edit-priority").value = patient.priority;
    document.getElementById("patient-detail-panel").scrollIntoView({ behavior: "smooth", block: "start" });
}

async function onSavePatient(event) {
    event.preventDefault();
    clearErrors("edit-patient-form");
    const id = valueOf("edit-patient-id");
    const payload = {
        fullName: valueOf("edit-fullname"),
        phoneNumber: valueOf("edit-phone"),
        age: numberOrNull("edit-age"),
        department: valueOf("edit-department"),
        visitReason: valueOf("edit-reason"),
        priority: valueOf("edit-priority"),
    };
    const clientErrors = validatePatient(payload);
    if (Object.keys(clientErrors).length) {
        showFieldErrors(clientErrors, {
            fullName: "error-edit-fullname",
            phoneNumber: "error-edit-phone",
            age: "error-edit-age",
        });
        showFormError("edit-form-error", "Please correct the highlighted fields.");
        return;
    }
    try {
        const patient = await api(`/api/patients/${id}`, { method: "PUT", body: payload });
        showToast(`${patient.fullName} was updated.`);
        document.querySelector("[data-testid='detail-reason']").textContent = patient.visitReason;
        await loadDirectory();
    } catch (error) {
        handleFormError(error, "edit-form-error", {
            fullName: "error-edit-fullname",
            phoneNumber: "error-edit-phone",
            age: "error-edit-age",
        });
    }
}

function validatePatient(payload) {
    const errors = {};
    if (!payload.fullName) {
        errors.fullName = "Full name is required";
    } else if (payload.fullName.trim().length < 2) {
        errors.fullName = "Full name must be at least 2 characters";
    }
    if (!payload.phoneNumber || !/^[0-9+()\-\s]{10,20}$/.test(payload.phoneNumber.trim())) {
        errors.phoneNumber = "Enter a valid phone number with 10 to 20 characters";
    }
    if (payload.age === null || payload.age < 0 || payload.age > 120) {
        errors.age = "Age must be between 0 and 120";
    }
    if (!payload.department) errors.department = "Department is required";
    if (!payload.visitReason) errors.visitReason = "Visit reason is required";
    if (!payload.priority) errors.priority = "Priority is required";
    return errors;
}

async function api(path, options = {}) {
    const response = await fetch(path, {
        method: options.method || "GET",
        headers: options.body ? { "Content-Type": "application/json" } : undefined,
        body: options.body ? JSON.stringify(options.body) : undefined,
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        const error = new Error(data.message || "Request failed");
        error.details = data.errors || {};
        throw error;
    }
    return data;
}

function showToast(message, isError = false) {
    const toast = document.getElementById("toast");
    toast.hidden = false;
    toast.classList.toggle("is-error", isError);
    toast.querySelector("[data-testid='toast-message']").textContent = message;
}

function showFieldErrors(errors, mapping) {
    Object.entries(mapping).forEach(([field, testId]) => {
        const node = document.querySelector(`[data-testid='${testId}']`);
        if (node) node.textContent = errors[field] || "";
    });
}

function handleFormError(error, formErrorId, mapping) {
    showFieldErrors(error.details || {}, mapping);
    showFormError(formErrorId, error.message);
    showToast(error.message, true);
}

function clearErrors(formId) {
    document.querySelectorAll(`#${formId} .field-error`).forEach((node) => {
        node.textContent = "";
    });
    document.querySelectorAll(`#${formId} .form-error`).forEach((node) => {
        node.hidden = true;
        node.textContent = "";
    });
}

function showFormError(id, message) {
    const node = document.getElementById(id);
    node.hidden = false;
    node.textContent = message;
}

function hideFormError(id) {
    const node = document.getElementById(id);
    node.hidden = true;
    node.textContent = "";
}

function valueOf(id) {
    return document.getElementById(id).value.trim();
}

function numberOrNull(id) {
    const raw = document.getElementById(id).value;
    return raw === "" ? null : Number(raw);
}

function labelize(value) {
    return value.replaceAll("_", " ").toLowerCase().replace(/^\w/, (char) => char.toUpperCase());
}

function formatTime(value) {
    return String(value).slice(0, 5);
}

function escapeHtml(value) {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;");
}
