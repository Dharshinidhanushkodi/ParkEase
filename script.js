
const STORAGE_KEY = "parkease_sessions";

let parkingSessions = [];

try {
    parkingSessions = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
} catch {
    parkingSessions = [];
}

const $ = id => document.getElementById(id);

const parkingModal = $("parkingModal");
const exitModal = $("exitModal");
const parkingForm = $("parkingForm");
const exitForm = $("exitForm");

let toastTimer;

function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(parkingSessions));
}

function generateId() {
    return crypto.randomUUID
        ? crypto.randomUUID()
        : Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function formatCurrency(amount) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(amount);
}

function getLocalDate(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function getLocalTime(date = new Date()) {
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");

    return `${hours}:${minutes}`;
}

function combineDateTime(date, time) {
    if (!date || !time) return null;

    const result = new Date(`${date}T${time}:00`);

    return Number.isNaN(result.getTime()) ? null : result;
}

function formatDate(dateString) {
    if (!dateString) return "Not set";

    const [year, month, day] = dateString.split("-").map(Number);

    return new Date(year, month - 1, day).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

function formatTime(timeString) {
    if (!timeString) return "";

    const [hours, minutes] = timeString.split(":").map(Number);

    const date = new Date();
    date.setHours(hours, minutes, 0, 0);

    return date.toLocaleTimeString("en-IN", {
        hour: "numeric",
        minute: "2-digit"
    });
}

function showToast(message) {
    const toast = $("toast");

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2500);
}

// Parking calculations

function calculateDuration(entryDate, entryTime, exitDate, exitTime) {
    const entry = combineDateTime(entryDate, entryTime);
    const exit = combineDateTime(exitDate, exitTime);

    if (!entry || !exit || exit <= entry) {
        return null;
    }

    const milliseconds = exit - entry;
    const totalMinutes = milliseconds / 60000;
    const hours = totalMinutes / 60;

    return {
        milliseconds,
        minutes: Math.ceil(totalMinutes),
        hours,
        billableHours: Math.ceil(hours)
    };
}

function calculateCharge(hourlyRate, duration) {
    if (!duration) return 0;

    return Number(hourlyRate) * duration.billableHours;
}

function getSessionDuration(session) {
    if (session.status === "Completed") {
        return calculateDuration(
            session.entryDate,
            session.entryTime,
            session.exitDate,
            session.exitTime
        );
    }

    const now = new Date();

    const exitDate = getLocalDate(now);
    const exitTime = getLocalTime(now);

    return calculateDuration(
        session.entryDate,
        session.entryTime,
        exitDate,
        exitTime
    );
}

function getEstimatedCharge(session) {
    const duration = getSessionDuration(session);

    if (!duration) return 0;

    return calculateCharge(session.hourlyRate, duration);
}

function formatDuration(duration) {
    if (!duration) return "Invalid duration";

    const hours = Math.floor(duration.minutes / 60);
    const minutes = duration.minutes % 60;

    if (hours === 0) {
        return `${minutes} min`;
    }

    if (minutes === 0) {
        return `${hours} hr`;
    }

    return `${hours} hr ${minutes} min`;
}

function getVehicleInitial(type) {
    const initials = {
        Car: "CAR",
        Bike: "BIKE",
        Scooter: "SCOOT",
        Other: "VEH"
    };

    return initials[type] || "VEH";
}

// Dashboard

function renderDashboard() {
    const active = parkingSessions.filter(
        session => session.status === "Active"
    );

    const completed = parkingSessions.filter(
        session => session.status === "Completed"
    );

    const totalExpenses = completed.reduce(
        (sum, session) => sum + Number(session.charge || 0),
        0
    );

    const today = getLocalDate();

    const todaySessions = parkingSessions.filter(
        session => session.entryDate === today
    ).length;

    $("activeCount").textContent = active.length;
    $("totalCount").textContent = parkingSessions.length;
    $("totalExpenses").textContent = formatCurrency(totalExpenses);
    $("todayCount").textContent = todaySessions;
    $("activeBadge").textContent = `${active.length} active`;
}

// Active parking list

function renderActiveParking() {
    const container = $("activeList");

    const search = $("searchInput").value.toLowerCase().trim();
    const vehicleFilter = $("vehicleFilter").value;
    const locationFilter = $("locationFilter").value;

    let active = parkingSessions.filter(
        session => session.status === "Active"
    );

    active = active.filter(session => {
        const matchesSearch =
            session.vehicleName.toLowerCase().includes(search) ||
            session.vehicleNumber.toLowerCase().includes(search) ||
            session.location.toLowerCase().includes(search);

        const matchesVehicle =
            vehicleFilter === "all" ||
            session.vehicleType === vehicleFilter;

        const matchesLocation =
            locationFilter === "all" ||
            session.location === locationFilter;

        return matchesSearch && matchesVehicle && matchesLocation;
    });

    if (active.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <h3>No active parking found</h3>
                <p>Start a new parking session or change your filters.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = active.map(session => {
        const duration = getSessionDuration(session);
        const charge = getEstimatedCharge(session);

        return `
            <article class="parking-card">

                <div class="parking-info">

                    <div class="vehicle-icon">
                        ${getVehicleInitial(session.vehicleType)}
                    </div>

                    <div class="vehicle-details">
                        <h3>${escapeHTML(session.vehicleName)}</h3>

                        <p>
                            ${escapeHTML(session.vehicleNumber)}
                            · ${escapeHTML(session.vehicleType)}
                        </p>

                        <p>
                            ${escapeHTML(session.location)}
                            ${session.floor ? " · " + escapeHTML(session.floor) : ""}
                        </p>

                        <p>
                            Entry: ${formatDate(session.entryDate)}
                            · ${formatTime(session.entryTime)}
                        </p>

                    </div>
                </div>

                <div class="parking-right">

                    <div class="parking-price">
                        <strong>${formatCurrency(charge)}</strong>
                        <span>${formatDuration(duration)} · Estimated</span>
                    </div>

                    <span class="active-status">Active</span>

                    <div class="parking-actions">

                        <button class="action-btn"
                            data-action="edit"
                            data-id="${escapeHTML(session.id)}">
                            Edit
                        </button>

                        <button class="action-btn exit"
                            data-action="exit"
                            data-id="${escapeHTML(session.id)}">
                            Exit
                        </button>

                        <button class="action-btn delete"
                            data-action="delete"
                            data-id="${escapeHTML(session.id)}">
                            Delete
                        </button>

                    </div>

                </div>

            </article>
        `;
    }).join("");
}

// Location filter

function renderLocationFilter() {
    const select = $("locationFilter");
    const selected = select.value;

    const locations = [...new Set(
        parkingSessions
            .filter(session => session.status === "Active")
            .map(session => session.location)
    )].sort();

    select.innerHTML = `
        <option value="all">All Locations</option>
        ${locations.map(location => `
            <option value="${escapeHTML(location)}">
                ${escapeHTML(location)}
            </option>
        `).join("")}
    `;

    if (locations.includes(selected)) {
        select.value = selected;
    }
}

// Expense summary

function renderExpenses() {
    const completed = parkingSessions.filter(
        session => session.status === "Completed"
    );

    const total = completed.reduce(
        (sum, session) => sum + Number(session.charge || 0),
        0
    );

    const average = completed.length
        ? total / completed.length
        : 0;

    const currentMonth = getLocalDate().slice(0, 7);

    const monthly = completed
        .filter(session => session.exitDate?.startsWith(currentMonth))
        .reduce((sum, session) => sum + Number(session.charge || 0), 0);

    $("monthlyExpenses").textContent = formatCurrency(monthly);
    $("averageExpense").textContent = formatCurrency(average);

    const breakdown = {};

    completed.forEach(session => {
        const location = session.location;

        breakdown[location] =
            (breakdown[location] || 0) + Number(session.charge || 0);
    });

    const entries = Object.entries(breakdown)
        .sort((a, b) => b[1] - a[1]);

    const container = $("expenseBreakdown");

    if (entries.length === 0) {
        container.innerHTML = `
            <p class="muted-text">
                Complete parking sessions to see your expenses.
            </p>
        `;
        return;
    }

    container.innerHTML = entries.map(([location, amount]) => `
        <div class="expense-row">
            <span>${escapeHTML(location)}</span>
            <span>${formatCurrency(amount)}</span>
        </div>
    `).join("");
}

// Parking history

function renderHistory() {
    const container = $("historyList");
    const filter = $("historyFilter").value;

    let records = [...parkingSessions];

    if (filter !== "all") {
        records = records.filter(
            session => session.status === filter
        );
    }

    records.sort((a, b) => {
        const dateA = combineDateTime(a.entryDate, a.entryTime);
        const dateB = combineDateTime(b.entryDate, b.entryTime);

        return (dateB?.getTime() || 0) - (dateA?.getTime() || 0);
    });

    if (records.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <h3>No parking records</h3>
                <p>Your parking sessions will appear here.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = records.map(session => {
        const isCompleted = session.status === "Completed";

        const amount = isCompleted
            ? Number(session.charge || 0)
            : getEstimatedCharge(session);

        return `
            <div class="history-item">

                <div>
                    <h3>
                        ${escapeHTML(session.vehicleName)}
                        · ${escapeHTML(session.vehicleNumber)}
                    </h3>

                    <p>
                        ${escapeHTML(session.location)}
                        · ${formatDate(session.entryDate)}
                    </p>

                    <p>
                        ${formatTime(session.entryTime)}
                        ${isCompleted
                            ? " – " + formatTime(session.exitTime)
                            : " · Still parked"}
                    </p>

                    <p>
                        ${isCompleted
                            ? "Completed"
                            : "Active"}
                    </p>
                </div>

                <div class="history-amount">
                    ${formatCurrency(amount)}

                    <span>
                        ${isCompleted ? "Final charge" : "Estimated charge"}
                    </span>

                    ${isCompleted ? `
                        <button class="action-btn delete"
                            data-history-delete="${escapeHTML(session.id)}">
                            Delete
                        </button>
                    ` : ""}
                </div>

            </div>
        `;
    }).join("");
}

// Main render

function renderAll() {
    renderDashboard();
    renderActiveParking();
    renderLocationFilter();
    renderExpenses();
    renderHistory();
}

// Parking modal

function openParkingModal(session = null) {
    parkingForm.reset();

    $("parkingId").value = "";
    $("modalTitle").textContent = "New Parking Session";
    $("saveParkingBtn").textContent = "Start Parking";

    const now = new Date();

    $("entryDate").value = getLocalDate(now);
    $("entryTime").value = getLocalTime(now);

    if (session) {
        $("parkingId").value = session.id;
        $("modalTitle").textContent = "Edit Parking Session";
        $("saveParkingBtn").textContent = "Update Parking";

        $("vehicleName").value = session.vehicleName;
        $("vehicleNumber").value = session.vehicleNumber;
        $("vehicleType").value = session.vehicleType;
        $("location").value = session.location;
        $("floor").value = session.floor || "";
        $("hourlyRate").value = session.hourlyRate;
        $("entryDate").value = session.entryDate;
        $("entryTime").value = session.entryTime;
        $("notes").value = session.notes || "";
    }

    parkingModal.classList.add("show");
}

function closeParkingModal() {
    parkingModal.classList.remove("show");
}

$("addParkingBtn").addEventListener("click", () => {
    openParkingModal();
});

$("quickAddBtn").addEventListener("click", () => {
    openParkingModal();
});

$("closeModalBtn").addEventListener("click", closeParkingModal);
$("cancelModalBtn").addEventListener("click", closeParkingModal);

parkingModal.addEventListener("click", event => {
    if (event.target === parkingModal) {
        closeParkingModal();
    }
});

// Save parking session

parkingForm.addEventListener("submit", event => {
    event.preventDefault();

    const id = $("parkingId").value;

    const entryDate = $("entryDate").value;
    const entryTime = $("entryTime").value;

    const entry = combineDateTime(entryDate, entryTime);

    if (!entry || entry > new Date()) {
        showToast("Entry date and time cannot be in the future.");
        return;
    }

    const existing = parkingSessions.find(
        session => session.id === id
    );

    const data = {
        id: id || generateId(),
        vehicleName: $("vehicleName").value.trim(),
        vehicleNumber: $("vehicleNumber").value.trim().toUpperCase(),
        vehicleType: $("vehicleType").value,
        location: $("location").value.trim(),
        floor: $("floor").value.trim(),
        hourlyRate: Number($("hourlyRate").value),
        entryDate,
        entryTime,
        notes: $("notes").value.trim(),
        status: existing ? existing.status : "Active",
        exitDate: existing?.exitDate || "",
        exitTime: existing?.exitTime || "",
        charge: existing?.charge || 0
    };

    if (!data.vehicleName || !data.vehicleNumber || !data.location) {
        showToast("Please complete all required fields.");
        return;
    }

    if (!Number.isFinite(data.hourlyRate) || data.hourlyRate < 0) {
        showToast("Enter a valid hourly rate.");
        return;
    }

    if (existing) {
        if (existing.status === "Completed") {
            showToast("Completed sessions cannot be edited here.");
            return;
        }

        parkingSessions = parkingSessions.map(session =>
            session.id === id ? data : session
        );

        showToast("Parking details updated.");
    } else {
        parkingSessions.push(data);
        showToast("Parking session started.");
    }

    saveData();
    renderAll();
    closeParkingModal();
});

// Active parking actions

$("activeList").addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const id = button.dataset.id;
    const action = button.dataset.action;

    const session = parkingSessions.find(
        item => item.id === id
    );

    if (!session) return;

    if (action === "edit") {
        openParkingModal(session);
        return;
    }

    if (action === "exit") {
        openExitModal(session);
        return;
    }

    if (action === "delete") {
        if (!confirm(`Delete parking record for ${session.vehicleNumber}?`)) {
            return;
        }

        parkingSessions = parkingSessions.filter(
            item => item.id !== id
        );

        saveData();
        renderAll();
        showToast("Parking record deleted.");
    }
});

// Exit modal

function openExitModal(session) {
    exitForm.reset();

    $("exitParkingId").value = session.id;

    const now = new Date();

    $("exitDate").value = getLocalDate(now);
    $("exitTime").value = getLocalTime(now);

    $("exitDetails").innerHTML = `
        <strong>${escapeHTML(session.vehicleName)}</strong><br>
        ${escapeHTML(session.vehicleNumber)}<br>
        ${escapeHTML(session.location)}<br>
        Hourly rate: ${formatCurrency(session.hourlyRate)}
    `;

    updateExitPreview();

    exitModal.classList.add("show");
}

function closeExitModal() {
    exitModal.classList.remove("show");
}

$("closeExitModalBtn").addEventListener("click", closeExitModal);
$("cancelExitBtn").addEventListener("click", closeExitModal);

exitModal.addEventListener("click", event => {
    if (event.target === exitModal) {
        closeExitModal();
    }
});

// Exit charge preview

function updateExitPreview() {
    const id = $("exitParkingId").value;

    const session = parkingSessions.find(
        item => item.id === id
    );

    if (!session) return;

    const exitDate = $("exitDate").value;
    const exitTime = $("exitTime").value;

    const duration = calculateDuration(
        session.entryDate,
        session.entryTime,
        exitDate,
        exitTime
    );

    if (!duration) {
        $("estimatedCharge").textContent = "Invalid time";
        $("durationPreview").textContent =
            "Exit must be later than entry.";
        return;
    }

    const charge = calculateCharge(
        session.hourlyRate,
        duration
    );

    $("estimatedCharge").textContent = formatCurrency(charge);

    $("durationPreview").textContent =
        `Duration: ${formatDuration(duration)} · ` +
        `${duration.billableHours} billable hour(s)`;
}

$("exitDate").addEventListener("change", updateExitPreview);
$("exitTime").addEventListener("input", updateExitPreview);

// Complete parking

exitForm.addEventListener("submit", event => {
    event.preventDefault();

    const id = $("exitParkingId").value;

    const session = parkingSessions.find(
        item => item.id === id
    );

    if (!session || session.status !== "Active") {
        showToast("Active parking session not found.");
        closeExitModal();
        return;
    }

    const exitDate = $("exitDate").value;
    const exitTime = $("exitTime").value;

    const exit = combineDateTime(exitDate, exitTime);

    if (!exit || exit > new Date()) {
        showToast("Exit date and time cannot be in the future.");
        return;
    }

    const duration = calculateDuration(
        session.entryDate,
        session.entryTime,
        exitDate,
        exitTime
    );

    if (!duration) {
        showToast("Exit time must be later than entry time.");
        return;
    }

    session.exitDate = exitDate;
    session.exitTime = exitTime;
    session.durationMinutes = duration.minutes;
    session.billableHours = duration.billableHours;
    session.charge = calculateCharge(session.hourlyRate, duration);
    session.status = "Completed";

    saveData();
    renderAll();
    closeExitModal();

    showToast(
        `Parking completed. Charge: ${formatCurrency(session.charge)}`
    );
});

// Delete history record

$("historyList").addEventListener("click", event => {
    const button = event.target.closest("[data-history-delete]");

    if (!button) return;

    const id = button.dataset.historyDelete;

    if (!confirm("Delete this parking history record?")) return;

    parkingSessions = parkingSessions.filter(
        session => session.id !== id
    );

    saveData();
    renderAll();

    showToast("History record deleted.");
});

// Filters

$("searchInput").addEventListener("input", renderActiveParking);
$("vehicleFilter").addEventListener("change", renderActiveParking);
$("locationFilter").addEventListener("change", renderActiveParking);
$("historyFilter").addEventListener("change", renderHistory);

// CSV export

function exportCSV() {
    if (parkingSessions.length === 0) {
        showToast("No parking records to export.");
        return;
    }

    const headers = [
        "Vehicle Name",
        "Vehicle Number",
        "Vehicle Type",
        "Location",
        "Floor / Slot",
        "Hourly Rate",
        "Entry Date",
        "Entry Time",
        "Exit Date",
        "Exit Time",
        "Duration Minutes",
        "Billable Hours",
        "Charge",
        "Status",
        "Notes"
    ];

    function csvValue(value) {
        const safeValue = String(value ?? "");
        return `"${safeValue.replace(/"/g, '""')}"`;
    }

    const rows = parkingSessions.map(session => [
        session.vehicleName,
        session.vehicleNumber,
        session.vehicleType,
        session.location,
        session.floor,
        session.hourlyRate,
        session.entryDate,
        session.entryTime,
        session.exitDate,
        session.exitTime,
        session.durationMinutes || "",
        session.billableHours || "",
        session.status === "Completed"
            ? session.charge
            : "",
        session.status,
        session.notes
    ]);

    const csv = [
        headers.map(csvValue).join(","),
        ...rows.map(row => row.map(csvValue).join(","))
    ].join("\r\n");

    const blob = new Blob(
        ["\uFEFF" + csv],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `ParkEase-History-${getLocalDate()}.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);

    showToast("Parking history exported successfully.");
}

$("exportBtn").addEventListener("click", exportCSV);

// Keyboard shortcuts

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        closeParkingModal();
        closeExitModal();
    }
});

// Refresh estimated active parking duration

setInterval(() => {
    renderDashboard();
    renderActiveParking();
    renderExpenses();
}, 60000);

// Initial application load

renderAll();
