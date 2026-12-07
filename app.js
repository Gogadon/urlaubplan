(function () {
    "use strict";

    const STORAGE_KEY = "kbl-urlaub-demo-v1";
    const THEME_KEY = "kbl-urlaub-theme";
    const MONTHS = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
    const WEEKDAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
    const STATUS_LABELS = {
        draft: "Entwurf",
        submitted: "Eingereicht",
        approved: "Genehmigt",
        rejected: "Abgelehnt"
    };
    const REQUEST_TYPE_LABELS = {
        urlaub: "Erholungsurlaub",
        sonderurlaub: "Sonderurlaub",
        unpaid: "UB · Unbezahlter Urlaub"
    };
    const ROLE_LABELS = {
        employee: "Mitarbeiter",
        approver: "Genehmigung",
        admin: "Administrator"
    };

    const $ = (selector, scope = document) => scope.querySelector(selector);
    const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
    const PRINT_TEMPLATE = $("#print-sheet").innerHTML;
    const iso = (date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
    };
    const dateFromIso = (value) => new Date(`${value}T12:00:00`);
    const addDays = (date, days) => {
        const result = new Date(date);
        result.setDate(result.getDate() + days);
        return result;
    };
    const formatDate = (value, options = {}) => dateFromIso(value).toLocaleDateString("de-DE", {
        day: "2-digit",
        month: "2-digit",
        year: options.short ? undefined : "numeric"
    });
    const formatDateLong = (value) => dateFromIso(value).toLocaleDateString("de-DE", {
        day: "2-digit",
        month: "long",
        year: "numeric"
    });
    const escapeHtml = (value) => String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
    const initials = (employee) => `${employee.firstname.charAt(0)}${employee.lastname.charAt(0)}`;
    const employeeName = (employee) => employee ? `${employee.firstname} ${employee.lastname}` : "Unbekannt";
    const byId = (collection, id) => collection.find((item) => String(item.id) === String(id));
    const rangesOverlap = (firstStart, firstEnd, secondStart, secondEnd) =>
        firstStart <= secondEnd && secondStart <= firstEnd;

    const state = {
        data: null,
        currentUserId: null,
        calendarYear: 2027,
        approvalFilter: "",
        adminTab: "employees",
        calendarPlant: "",
        reminderDismissed: false
    };

    function makeSeedData() {
        const reminderStart = addDays(new Date(), 5);
        let reminderEnd = addDays(reminderStart, 4);
        while (reminderEnd.getDay() === 0 || reminderEnd.getDay() === 6) {
            reminderEnd = addDays(reminderEnd, 1);
        }

        return {
            settings: {
                company: "KBL Baurhenn + Lux GmbH",
                address: "Werdohler Landstr. 126 · 58513 Lüdenscheid",
                loginSubtitle: "Betriebssystem · Demo",
                loginDescription: "Schichtgerecht, übersichtlich und mit direkter Konfliktprüfung – auf dem Handy oder am Terminal.",
                year: 2027,
                defaultDays: 30,
                reminderDays: 7,
                excludeWeekends: true
            },
            positions: [
                { id: "anlagenfuehrer", name: "Anlagenführer", maxAway: 1, color: "#fb7185" },
                { id: "aufstecker", name: "Aufstecker", maxAway: 2, color: "#22d3ee" },
                { id: "versand", name: "Versand", maxAway: 1, color: "#34d399" },
                { id: "vorbereitung", name: "Vorbereitung", maxAway: 2, color: "#a855f7" }
            ],
            plants: [
                { id: "a1", name: "A1", color: "#22d3ee" },
                { id: "a5", name: "A5", color: "#3b82f6" },
                { id: "a8", name: "A8", color: "#a855f7" },
                { id: "a9", name: "A9", color: "#fb7185" },
                { id: "versand", name: "Versand", color: "#34d399" },
                { id: "entfettung", name: "Entfettung", color: "#fbbf24" }
            ],
            calendarRules: [],
            employees: [
                { id: 1, firstname: "Lara", lastname: "Neumann", pin: "1234", positionId: "aufstecker", plantIds: ["a1", "a5"], role: "employee", entitlement: { "2027": 30 }, representativeId: 4, active: true },
                { id: 2, firstname: "Felix", lastname: "Winter", pin: "2345", positionId: "anlagenfuehrer", plantIds: ["a1", "a8"], role: "employee", entitlement: { "2027": 32 }, representativeId: 3, active: true },
                { id: 3, firstname: "Oliver", lastname: "Vogt", pin: "4567", positionId: "anlagenfuehrer", plantIds: ["a5", "a9"], role: "employee", entitlement: { "2027": 30 }, representativeId: 2, active: true },
                { id: 4, firstname: "Jonas", lastname: "Becker", pin: "5678", positionId: "aufstecker", plantIds: ["a8"], role: "employee", entitlement: { "2027": 28 }, representativeId: 1, active: true },
                { id: 5, firstname: "Timo", lastname: "Lang", pin: "6789", positionId: "versand", plantIds: ["versand"], role: "employee", entitlement: { "2027": 30 }, representativeId: 6, active: true },
                { id: 6, firstname: "Nina", lastname: "Koch", pin: "7890", positionId: "versand", plantIds: ["versand", "entfettung"], role: "employee", entitlement: { "2027": 27 }, representativeId: 5, active: true },
                { id: 7, firstname: "Maren", lastname: "Keller", pin: "3456", positionId: "vorbereitung", plantIds: ["entfettung"], role: "admin", entitlement: { "2027": 30 }, representativeId: 8, active: true },
                { id: 8, firstname: "David", lastname: "Wolff", pin: "8901", positionId: "vorbereitung", plantIds: ["a1", "a5", "a8", "a9"], role: "approver", entitlement: { "2027": 30 }, representativeId: 7, active: true }
            ],
            requests: [
                {
                    id: 101,
                    employeeId: 1,
                    start: "2027-03-15",
                    end: "2027-03-26",
                    representativeId: 4,
                    type: "urlaub",
                    note: "Frühjahrsurlaub",
                    status: "approved",
                    version: 1,
                    createdAt: "2026-12-01T09:15:00",
                    decidedAt: "2026-12-02T14:20:00",
                    decidedById: 7,
                    reason: "Vertretung bestätigt"
                },
                {
                    id: 102,
                    employeeId: 1,
                    start: iso(reminderStart),
                    end: iso(reminderEnd),
                    representativeId: 4,
                    type: "urlaub",
                    note: "Demo-Erinnerung nach dem Login",
                    status: "approved",
                    version: 1,
                    createdAt: "2026-11-20T10:00:00",
                    decidedAt: "2026-11-21T15:00:00",
                    decidedById: 7,
                    reason: "Genehmigt"
                },
                {
                    id: 103,
                    employeeId: 2,
                    start: "2027-07-05",
                    end: "2027-07-16",
                    representativeId: 3,
                    type: "urlaub",
                    note: "Sommerurlaub",
                    status: "approved",
                    version: 1,
                    createdAt: "2026-12-01T08:00:00",
                    decidedAt: "2026-12-03T11:00:00",
                    decidedById: 7,
                    reason: "Genehmigt"
                },
                {
                    id: 104,
                    employeeId: 3,
                    start: "2027-07-12",
                    end: "2027-07-23",
                    representativeId: 2,
                    type: "urlaub",
                    note: "Urlaub mit Familie",
                    status: "submitted",
                    version: 1,
                    createdAt: "2026-12-03T09:00:00",
                    decidedAt: null,
                    decidedById: null,
                    reason: ""
                },
                {
                    id: 105,
                    employeeId: 4,
                    start: "2027-03-22",
                    end: "2027-04-02",
                    representativeId: 1,
                    type: "urlaub",
                    note: "Familienzeit",
                    status: "submitted",
                    version: 2,
                    createdAt: "2026-12-02T16:30:00",
                    decidedAt: null,
                    decidedById: null,
                    reason: ""
                },
                {
                    id: 106,
                    employeeId: 5,
                    start: "2027-08-02",
                    end: "2027-08-13",
                    representativeId: 6,
                    type: "urlaub",
                    note: "Versandübergabe erfolgt",
                    status: "approved",
                    version: 1,
                    createdAt: "2026-11-29T12:00:00",
                    decidedAt: "2026-11-30T09:00:00",
                    decidedById: 7,
                    reason: "Genehmigt"
                },
                {
                    id: 107,
                    employeeId: 6,
                    start: "2027-08-09",
                    end: "2027-08-20",
                    representativeId: 5,
                    type: "urlaub",
                    note: "Sommerferien",
                    status: "submitted",
                    version: 1,
                    createdAt: "2026-12-03T14:15:00",
                    decidedAt: null,
                    decidedById: null,
                    reason: ""
                },
                {
                    id: 108,
                    employeeId: 1,
                    start: "2027-10-18",
                    end: "2027-10-22",
                    representativeId: 4,
                    type: "urlaub",
                    note: "Herbstwoche",
                    status: "submitted",
                    version: 1,
                    createdAt: "2026-12-04T07:10:00",
                    decidedAt: null,
                    decidedById: null,
                    reason: ""
                },
                {
                    id: 109,
                    employeeId: 7,
                    start: "2027-05-17",
                    end: "2027-05-28",
                    representativeId: 8,
                    type: "urlaub",
                    note: "Urlaub Geschäftsleitung",
                    status: "approved",
                    version: 1,
                    createdAt: "2026-11-28T10:00:00",
                    decidedAt: "2026-11-28T14:00:00",
                    decidedById: 8,
                    reason: "Vertretung David Wolff"
                },
                {
                    id: 110,
                    employeeId: 2,
                    start: "2027-11-15",
                    end: "2027-11-19",
                    representativeId: 3,
                    type: "urlaub",
                    note: "Persönlicher Termin",
                    status: "rejected",
                    version: 1,
                    createdAt: "2026-12-01T11:00:00",
                    decidedAt: "2026-12-02T10:00:00",
                    decidedById: 7,
                    reason: "In diesem Zeitraum ist bereits eine wichtige Anlagenwartung geplant."
                }
            ]
        };
    }

    function loadData() {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) {
            return makeSeedData();
        }
        try {
            const parsed = JSON.parse(raw);
            if (!parsed.settings || !Array.isArray(parsed.employees) || !Array.isArray(parsed.requests)) {
                throw new Error("Ungültige Demodaten");
            }
            return parsed;
        } catch (error) {
            console.warn("KBL Urlaubsplaner: Demodaten wurden zurückgesetzt.", error);
            return makeSeedData();
        }
    }

    function ensurePlantData(data) {
        const defaults = makeSeedData();
        if (!Array.isArray(data.plants) || data.plants.length === 0) {
            data.plants = defaults.plants;
        }
        const defaultEmployees = new Map(defaults.employees.map((employee) => [String(employee.id), employee]));
        const defaultPlants = new Map(defaults.plants.map((plant) => [String(plant.id), plant]));
        data.plants.forEach((plant) => {
            if (!plant.color) plant.color = defaultPlants.get(String(plant.id))?.color || "#22d3ee";
        });
        data.settings.loginSubtitle ??= defaults.settings.loginSubtitle;
        data.settings.loginDescription ??= defaults.settings.loginDescription;
        data.employees.forEach((employee) => {
            if (!Array.isArray(employee.plantIds)) {
                employee.plantIds = [...(defaultEmployees.get(String(employee.id))?.plantIds || [])];
            }
        });
        if (!Array.isArray(data.calendarRules)) data.calendarRules = [];
        return data;
    }

    function saveData() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data));
    }

    function getCurrentUser() {
        return byId(state.data.employees, state.currentUserId);
    }

    function getPosition(employee) {
        return byId(state.data.positions, employee?.positionId);
    }

    function getPlantNames(employee) {
        const plantIds = employee?.plantIds || [];
        return plantIds
            .map((id) => byId(state.data.plants, id)?.name)
            .filter(Boolean);
    }

    function getEmployeeRequests(employeeId, year = state.data.settings.year) {
        return state.data.requests
            .filter((request) => Number(request.employeeId) === Number(employeeId))
            .filter((request) => Number(request.start.slice(0, 4)) === Number(year) || Number(request.end.slice(0, 4)) === Number(year))
            .sort((a, b) => b.start.localeCompare(a.start));
    }

    function getAllEmployeeRequests(employeeId) {
        return state.data.requests
            .filter((request) => Number(request.employeeId) === Number(employeeId))
            .sort((a, b) => b.start.localeCompare(a.start));
    }

    function holidayDates(year) {
        const dates = new Set([
            `${year}-01-01`,
            `${year}-05-01`,
            `${year}-10-03`,
            `${year}-11-01`,
            `${year}-12-25`,
            `${year}-12-26`
        ]);
        const easter = easterSunday(year);
        [-2, 1, 39, 50, 60].forEach((offset) => dates.add(iso(addDays(easter, offset))));
        return dates;
    }

    function holidayName(year, date) {
        const easter = easterSunday(year);
        const movable = {
            [iso(addDays(easter, -2))]: "Karfreitag",
            [iso(addDays(easter, 1))]: "Ostermontag",
            [iso(addDays(easter, 39))]: "Christi Himmelfahrt",
            [iso(addDays(easter, 50))]: "Pfingstmontag",
            [iso(addDays(easter, 60))]: "Fronleichnam"
        };
        const fixed = {
            [`${year}-01-01`]: "Neujahr",
            [`${year}-05-01`]: "Tag der Arbeit",
            [`${year}-10-03`]: "Tag der Deutschen Einheit",
            [`${year}-11-01`]: "Allerheiligen",
            [`${year}-12-25`]: "1. Weihnachtstag",
            [`${year}-12-26`]: "2. Weihnachtstag"
        };
        return movable[date] || fixed[date] || "";
    }

    function easterSunday(year) {
        const a = year % 19;
        const b = Math.floor(year / 100);
        const c = year % 100;
        const d = Math.floor(b / 4);
        const e = b % 4;
        const f = Math.floor((b + 8) / 25);
        const g = Math.floor((b - f + 1) / 3);
        const h = (19 * a + b - d - g + 15) % 30;
        const i = Math.floor(c / 4);
        const k = c % 4;
        const l = (32 + 2 * e + 2 * i - h - k) % 7;
        const m = Math.floor((a + 11 * h + 22 * l) / 451);
        const month = Math.floor((h + l - 7 * m + 114) / 31);
        const day = ((h + l - 7 * m + 114) % 31) + 1;
        return new Date(year, month - 1, day, 12);
    }

    function workdaysBetween(startValue, endValue) {
        if (!startValue || !endValue || endValue < startValue) return 0;
        let days = 0;
        const holidaysByYear = {};
        for (let date = dateFromIso(startValue); date <= dateFromIso(endValue); date = addDays(date, 1)) {
            const year = date.getFullYear();
            if (!holidaysByYear[year]) holidaysByYear[year] = holidayDates(year);
            const weekend = date.getDay() === 0 || date.getDay() === 6;
            const holiday = holidaysByYear[year].has(iso(date));
            if ((!state.data.settings.excludeWeekends || !weekend) && !holiday) days += 1;
        }
        return days;
    }

    function usedDays(employeeId, year, statuses = ["approved"]) {
        return getEmployeeRequests(employeeId, year)
            .filter((request) => statuses.includes(request.status))
            .filter((request) => request.type !== "unpaid")
            .reduce((total, request) => total + workdaysBetween(request.start, request.end), 0);
    }

    function entitlementFor(employee, year = state.data.settings.year) {
        return Number(employee.entitlement?.[String(year)] ?? state.data.settings.defaultDays);
    }

    function balanceFor(employee, year = state.data.settings.year) {
        const entitlement = entitlementFor(employee, year);
        const approved = usedDays(employee.id, year, ["approved"]);
        const pending = usedDays(employee.id, year, ["submitted"]);
        return {
            entitlement,
            approved,
            pending,
            reserved: approved + pending,
            remaining: entitlement - approved - pending
        };
    }

    function activeRequests() {
        return state.data.requests.filter((request) => request.status === "approved" || request.status === "submitted");
    }

    function collectConflicts(requests = activeRequests()) {
        const conflicts = [];
        const positionDays = new Map();
        const employeeRequests = new Map();

        for (const request of requests) {
            const employee = byId(state.data.employees, request.employeeId);
            if (!employee) continue;
            const existing = employeeRequests.get(employee.id) || [];
            existing.push(request);
            employeeRequests.set(employee.id, existing);

            for (let day = dateFromIso(request.start); day <= dateFromIso(request.end); day = addDays(day, 1)) {
                const dayIso = iso(day);
                const weekend = day.getDay() === 0 || day.getDay() === 6;
                if (weekend && state.data.settings.excludeWeekends) continue;
                const key = `${employee.positionId}|${dayIso}`;
                const entry = positionDays.get(key) || { employeeIds: new Set(), requestIds: new Set() };
                entry.employeeIds.add(employee.id);
                entry.requestIds.add(request.id);
                positionDays.set(key, entry);
            }
        }

        for (const [key, entry] of positionDays) {
            const [positionId, day] = key.split("|");
            const position = byId(state.data.positions, positionId);
            if (!position || entry.employeeIds.size <= Number(position.maxAway || 0)) continue;
            conflicts.push({
                type: "position",
                date: day,
                position,
                employeeIds: Array.from(entry.employeeIds),
                requestIds: Array.from(entry.requestIds)
            });
        }

        for (const request of requests) {
            const employee = byId(state.data.employees, request.employeeId);
            const replacement = byId(state.data.employees, request.representativeId);
            if (!employee || !replacement || employee.representativeId === null) continue;
            const replacementRequests = employeeRequests.get(replacement.id) || [];
            for (const overlap of replacementRequests) {
                if (overlap.id === request.id) continue;
                if (!rangesOverlap(request.start, request.end, overlap.start, overlap.end)) continue;
                const duplicate = conflicts.some((conflict) =>
                    conflict.type === "replacement" &&
                    conflict.requestIds.every((id) => [request.id, overlap.id].includes(id)) &&
                    [request.id, overlap.id].every((id) => conflict.requestIds.includes(id))
                );
                if (!duplicate) {
                    conflicts.push({
                        type: "replacement",
                        employeeIds: [employee.id, replacement.id],
                        requestIds: [request.id, overlap.id],
                        start: request.start > overlap.start ? request.start : overlap.start,
                        end: request.end < overlap.end ? request.end : overlap.end
                    });
                }
            }
        }

        return conflicts;
    }

    function conflictsForRequest(request, conflicts = collectConflicts()) {
        return conflicts.filter((conflict) => conflict.requestIds.includes(request.id));
    }

    function conflictMessage(conflict) {
        if (conflict.type === "position") {
            const names = conflict.employeeIds.map((id) => employeeName(byId(state.data.employees, id))).join(", ");
            return `${conflict.position.name}: ${names} sind am ${formatDate(conflict.date)} gleichzeitig abwesend. Maximal ${conflict.position.maxAway} gleichzeitig.`;
        }
        const owner = employeeName(byId(state.data.employees, conflict.employeeIds[0]));
        const replacement = employeeName(byId(state.data.employees, conflict.employeeIds[1]));
        return `Vertretungskonflikt: ${owner} ist von ${formatDate(conflict.start)} bis ${formatDate(conflict.end)} abwesend, während ${replacement} ebenfalls Urlaub hat.`;
    }

    function requestConflictMessage(request, conflict) {
        const ownName = employeeName(byId(state.data.employees, request.employeeId));
        if (conflict.type === "position") {
            const others = conflict.employeeIds
                .filter((id) => Number(id) !== Number(request.employeeId))
                .map((id) => employeeName(byId(state.data.employees, id)));
            const names = others.length ? others.join(", ") : ownName;
            return `Dein Urlaub überschneidet sich im Zeitraum um den ${formatDate(conflict.date)} mit ${names}. Bitte den Zeitraum vorab gemeinsam klären.`;
        }
        const otherEmployeeId = conflict.employeeIds.find((id) => Number(id) !== Number(request.employeeId));
        const isOwnerReplacement = Number(request.representativeId) === Number(otherEmployeeId);
        const otherName = employeeName(byId(state.data.employees, otherEmployeeId));
        return isOwnerReplacement
            ? `Deine Vertretung ${otherName} hat vom ${formatDate(conflict.start)} bis ${formatDate(conflict.end)} ebenfalls Urlaub. Bitte den Zeitraum vorab gemeinsam klären.`
            : `Du bist als Vertretung für ${otherName} eingeplant und hast vom ${formatDate(conflict.start)} bis ${formatDate(conflict.end)} ebenfalls Urlaub. Bitte den Zeitraum vorab gemeinsam klären.`;
    }

    function groupedPositionConflicts(conflicts) {
        const groups = [];
        const sorted = conflicts.filter((conflict) => conflict.type === "position").sort((a, b) => a.date.localeCompare(b.date));
        for (const conflict of sorted) {
            const previous = groups[groups.length - 1];
            const sameMembers = previous &&
                previous.position.id === conflict.position.id &&
                previous.employeeIds.join(",") === conflict.employeeIds.join(",") &&
                Math.round((dateFromIso(conflict.date) - dateFromIso(previous.end)) / 86400000) <= 1;
            if (sameMembers) {
                previous.end = conflict.date;
                previous.requestIds = Array.from(new Set([...previous.requestIds, ...conflict.requestIds]));
            } else {
                groups.push({ ...conflict, end: conflict.date });
            }
        }
        return [
            ...groups,
            ...conflicts.filter((conflict) => conflict.type === "replacement")
        ];
    }

    function showToast(message, type = "success") {
        const region = $("#toast-region");
        const toast = document.createElement("div");
        toast.className = `toast toast-${type}`;
        toast.textContent = message;
        region.appendChild(toast);
        window.setTimeout(() => toast.remove(), 3600);
    }

    function statusBadge(status) {
        return `<span class="status-badge status-${status}">${STATUS_LABELS[status]}</span>`;
    }

    function toggleTheme() {
        const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
        document.documentElement.dataset.theme = next;
        localStorage.setItem(THEME_KEY, next);
    }

    function setupStaticEvents() {
        $("#login-form").addEventListener("submit", handleLogin);
        $$(".demo-login").forEach((button) => {
            button.addEventListener("click", () => {
                const employee = state.data.employees.find((entry) =>
                    `${entry.firstname}.${entry.lastname}`.toLowerCase() === button.dataset.email
                );
                if (!employee) return;
                $("#login-firstname").value = employee.firstname;
                $("#login-lastname").value = employee.lastname;
                $("#login-pin").value = employee.pin;
                $("#login-form").requestSubmit();
            });
        });
        $("#theme-toggle").addEventListener("click", toggleTheme);
        $("#login-theme-toggle").addEventListener("click", toggleTheme);
        $("#mobile-menu").addEventListener("click", () => $("#sidebar").classList.toggle("open"));
        $("#sidebar").addEventListener("click", (event) => {
            const target = event.target.closest("[data-view]");
            if (target) {
                showView(target.dataset.view);
                $("#sidebar").classList.remove("open");
            }
        });
        document.addEventListener("click", handleGlobalClick);
        $("#calendar-search").addEventListener("input", renderCalendar);
        $("#calendar-position-filter").addEventListener("change", renderCalendar);
        $("#calendar-status-filter").addEventListener("change", renderCalendar);
        $("#plant-filter-buttons").addEventListener("click", (event) => {
            const button = event.target.closest("[data-plant-filter]");
            if (!button) return;
            state.calendarPlant = button.dataset.plantFilter;
            renderCalendar();
        });
        $("#calendar-rule-form").addEventListener("submit", saveCalendarRule);
        $("#calendar-rule-list").addEventListener("click", (event) => {
            const removeButton = event.target.closest("[data-remove-rule]");
            if (!removeButton) return;
            deleteCalendarRule(Number(removeButton.dataset.removeRule));
        });
        $("#employee-search").addEventListener("input", renderEmployeeTable);
        $("#request-start").addEventListener("change", updateRequestPreview);
        $("#request-end").addEventListener("change", updateRequestPreview);
        $("#request-representative").addEventListener("change", updateRequestPreview);
        $("#request-type").addEventListener("change", updateRequestPreview);
        $("#request-form").addEventListener("submit", submitRequest);
        $("#employee-form").addEventListener("submit", submitEmployee);
        $("#decision-form").addEventListener("submit", (event) => event.preventDefault());
        $("#pin-form").addEventListener("submit", changePin);
        $("#admin-tabs").addEventListener("click", handleAdminTab);
        $("#approval-filter").addEventListener("click", handleApprovalFilter);
        window.addEventListener("afterprint", () => $("#print-sheet").setAttribute("aria-hidden", "true"));
    }

    function handleLogin(event) {
        event.preventDefault();
        const firstname = $("#login-firstname").value.trim().toLocaleLowerCase("de-DE");
        const lastname = $("#login-lastname").value.trim().toLocaleLowerCase("de-DE");
        const pin = $("#login-pin").value.trim();
        const employee = state.data.employees.find((entry) =>
            entry.active &&
            entry.firstname.toLocaleLowerCase("de-DE") === firstname &&
            entry.lastname.toLocaleLowerCase("de-DE") === lastname &&
            entry.pin === pin
        );
        if (!employee) {
            $("#login-error").textContent = "Name oder PIN ist nicht korrekt. Bitte prüfe deine Eingaben.";
            $("#login-error").hidden = false;
            return;
        }
        $("#login-error").hidden = true;
        state.currentUserId = employee.id;
        state.reminderDismissed = false;
        $("#login-view").hidden = true;
        $("#app-view").hidden = false;
        renderApp();
        showView("dashboard");
        showToast(`Willkommen, ${employee.firstname}.`, "success");
    }

    function logout() {
        state.currentUserId = null;
        $("#app-view").hidden = true;
        $("#login-view").hidden = false;
        $("#login-form").reset();
        $("#user-menu").hidden = true;
    }

    function canApprove() {
        const user = getCurrentUser();
        return user && ["approver", "admin"].includes(user.role);
    }

    function isAdmin() {
        return getCurrentUser()?.role === "admin";
    }

    function canManageRepresentatives() {
        return canApprove();
    }

    function renderApp() {
        const user = getCurrentUser();
        if (!user) return;
        state.calendarYear = Number(state.data.settings.year);
        $("#current-user-name").textContent = employeeName(user);
        $("#current-role").textContent = ROLE_LABELS[user.role];
        $("#current-avatar").textContent = initials(user);
        $$("[data-current-firstname]").forEach((node) => { node.textContent = user.firstname; });
        $$(".approver-nav").forEach((node) => { node.hidden = !canApprove(); });
        $$(".admin-nav").forEach((node) => { node.hidden = !isAdmin(); });
        $$(".employee-only").forEach((node) => { node.hidden = false; });
        populateFilterOptions();
        renderDashboard();
        renderCalendar();
        renderApprovals();
        renderAdmin();
        renderMyVacation();
        updateApprovalBadge();
    }

    function showView(viewName) {
        if (viewName === "approvals" && !canApprove()) {
            showToast("Für Freigaben ist eine entsprechende Berechtigung nötig.", "warning");
            return;
        }
        if (viewName === "admin" && !isAdmin()) {
            showToast("Die Verwaltung ist nur für Administratoren sichtbar.", "warning");
            return;
        }
        $$(".app-page").forEach((view) => view.classList.toggle("active", view.dataset.page === viewName));
        $$(".nav-item").forEach((item) => item.classList.toggle("active", item.dataset.view === viewName));
        const labels = {
            dashboard: "Übersicht",
            "my-vacation": "Mein Urlaub",
            calendar: "Teamkalender",
            approvals: "Freigaben",
            admin: "Verwaltung"
        };
        $("#breadcrumb-view").textContent = labels[viewName] || "Übersicht";
        if (viewName === "dashboard") renderDashboard();
        if (viewName === "my-vacation") renderMyVacation();
        if (viewName === "calendar") renderCalendar();
        if (viewName === "approvals") renderApprovals();
        if (viewName === "admin") renderAdmin();
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function handleGlobalClick(event) {
        const viewTarget = event.target.closest("[data-view], [data-view-target]");
        if (viewTarget) {
            event.preventDefault();
            showView(viewTarget.dataset.view || viewTarget.dataset.viewTarget);
        }

        const modalClose = event.target.closest("[data-close-modal]");
        if (modalClose) {
            document.getElementById(modalClose.dataset.closeModal)?.close();
        }

        const action = event.target.closest("[data-action]")?.dataset.action;
        if (action) {
            handleAction(action, event.target.closest("[data-action]"));
        }

        const requestEdit = event.target.closest("[data-edit-request]");
        if (requestEdit) openRequestModal(Number(requestEdit.dataset.editRequest));

        const requestPrint = event.target.closest("[data-print-request]");
        if (requestPrint) printRequest(Number(requestPrint.dataset.printRequest));

        const requestReview = event.target.closest("[data-review-request]");
        if (requestReview) openDecisionModal(Number(requestReview.dataset.reviewRequest));

        const editEmployee = event.target.closest("[data-edit-employee]");
        if (editEmployee) openEmployeeModal(Number(editEmployee.dataset.editEmployee));

        const viewEmployee = event.target.closest("[data-view-employee]");
        if (viewEmployee && !event.target.closest("[data-edit-employee], [data-toggle-employee]")) {
            openEmployeeVacationModal(Number(viewEmployee.dataset.viewEmployee));
        }

        const toggleEmployee = event.target.closest("[data-toggle-employee]");
        if (toggleEmployee) toggleEmployeeActive(Number(toggleEmployee.dataset.toggleEmployee));

        if (!event.target.closest("#user-menu") && !event.target.closest("#user-menu-button")) {
            $("#user-menu").hidden = true;
            $("#user-menu-button").setAttribute("aria-expanded", "false");
        }
    }

    $("#employee-table").addEventListener("keydown", (event) => {
        const row = event.target.closest("[data-view-employee]");
        if (!row || !["Enter", " "].includes(event.key)) return;
        event.preventDefault();
        openEmployeeVacationModal(Number(row.dataset.viewEmployee));
    });

    function handleAction(action, target) {
        switch (action) {
            case "open-request":
                openRequestModal();
                break;
            case "dismiss-reminder":
                state.reminderDismissed = true;
                $("#reminder-banner").hidden = true;
                break;
            case "previous-year":
                state.calendarYear -= 1;
                $("#calendar-year").textContent = state.calendarYear;
                renderCalendar();
                break;
            case "next-year":
                state.calendarYear += 1;
                $("#calendar-year").textContent = state.calendarYear;
                renderCalendar();
                break;
            case "scroll-conflict":
                $(".calendar-alert")?.scrollIntoView({ behavior: "smooth", block: "center" });
                if (!$(".calendar-alert")) showToast("Für das gewählte Jahr sind keine Konflikte vorhanden.", "success");
                break;
            case "open-employee-modal":
                openEmployeeModal();
                break;
            case "print-blank":
                printBlankVacationForm();
                break;
            case "print-all-employees":
                printAllEmployees();
                break;
            case "save-settings":
                saveSettings();
                break;
            case "add-position":
                addPosition();
                break;
            case "add-plant":
                addPlant();
                break;
            case "logout":
                logout();
                break;
            case "reset-demo":
                resetDemo();
                break;
            case "change-pin":
                $("#pin-form").reset();
                $("#pin-error").hidden = true;
                $("#user-menu").hidden = true;
                $("#pin-modal").showModal();
                break;
            default:
                if (target?.id === "user-menu-button") {
                    $("#user-menu").hidden = !$("#user-menu").hidden;
                }
        }
    }

    $("#user-menu-button").addEventListener("click", (event) => {
        event.stopPropagation();
        $("#user-menu").hidden = !$("#user-menu").hidden;
        $("#user-menu-button").setAttribute("aria-expanded", String(!$("#user-menu").hidden));
    });

    function renderReminder() {
        if (state.reminderDismissed) {
            $("#reminder-banner").hidden = true;
            return;
        }
        const today = iso(new Date());
        const reminderLimit = iso(addDays(new Date(), Number(state.data.settings.reminderDays)));
        const request = state.data.requests
            .filter((entry) => Number(entry.employeeId) === Number(state.currentUserId) && entry.status === "approved")
            .filter((entry) => entry.start >= today && entry.start <= reminderLimit)
            .sort((a, b) => a.start.localeCompare(b.start))[0];
        if (!request) {
            $("#reminder-banner").hidden = true;
            return;
        }
        const replacement = employeeName(byId(state.data.employees, request.representativeId));
        $("#reminder-text").textContent = `Vom ${formatDateLong(request.start)} bis ${formatDateLong(request.end)}. Deine Vertretung ist ${replacement}.`;
        $("#reminder-banner").hidden = false;
    }

    function renderDashboard() {
        const user = getCurrentUser();
        if (!user) return;
        const year = state.data.settings.year;
        const balance = balanceFor(user, year);
        $("#stat-entitlement").textContent = balance.entitlement;
        $("#stat-approved").textContent = balance.approved;
        $("#stat-pending").textContent = balance.pending;
        $("#stat-remaining").textContent = balance.remaining;
        $("#dashboard-subtitle").textContent = canApprove()
            ? "Alle offenen Anträge, Teamtermine und Konflikte im Überblick."
            : "Alle deine Anträge, Urlaubstage und kommenden Termine auf einen Blick.";
        renderReminder();
        renderUpcoming();
        renderDashboardConflicts();
        renderDashboardRequests();
    }

    function renderUpcoming() {
        const today = iso(new Date());
        const upcoming = state.data.requests
            .filter((request) => request.status === "approved" && request.end >= today)
            .sort((a, b) => a.start.localeCompare(b.start))
            .slice(0, 5);
        $("#upcoming-list").innerHTML = upcoming.length ? upcoming.map((request) => {
            const employee = byId(state.data.employees, request.employeeId);
            const position = getPosition(employee);
            return `
                <div class="upcoming-item">
                    <span class="avatar avatar-cyan">${initials(employee)}</span>
                    <span class="upcoming-person">
                        <b>${escapeHtml(employeeName(employee))}</b>
                        <small>${escapeHtml(position?.name || "Mitarbeiter")}</small>
                    </span>
                    <span class="upcoming-date">
                        <strong>${formatDate(request.start, { short: true })} – ${formatDate(request.end, { short: true })}</strong>
                        <small>${workdaysBetween(request.start, request.end)} Arbeitstage</small>
                    </span>
                </div>`;
        }).join("") : `<div class="empty-state">Keine kommenden genehmigten Urlaube.</div>`;
    }

    function renderDashboardConflicts() {
        const conflicts = groupedPositionConflicts(collectConflicts()).slice(0, 3);
        $("#dashboard-conflicts").innerHTML = conflicts.length ? conflicts.map((conflict) => `
            <div class="conflict-item">
                <b>${conflict.type === "position" ? escapeHtml(conflict.position.name) : "Vertretung nicht verfügbar"}</b>
                <p>${escapeHtml(conflictMessage(conflict))}</p>
            </div>
        `).join("") : `
            <div class="all-clear">
                <span style="font-size:28px">✓</span>
                <strong>Team ausreichend besetzt</strong>
                <span>Aktuell wurden keine Konflikte erkannt.</span>
            </div>`;
    }

    function renderDashboardRequests() {
        const requests = getAllEmployeeRequests(state.currentUserId);
        $("#dashboard-requests").innerHTML = requests.length ? requests.map((request) => {
            const replacement = byId(state.data.employees, request.representativeId);
            const conflicts = conflictsForRequest(request);
            const actionLabel = request.status === "approved" ? "Verschieben" : request.status === "submitted" ? "Ändern" : "Öffnen";
            return `
                <tr>
                    <td>
                        <b>${formatDate(request.start)} – ${formatDate(request.end)}</b>
                        ${conflicts.length ? `<small class="table-warning">${escapeHtml(requestConflictMessage(request, conflicts[0]))}</small>` : ""}
                    </td>
                    <td>${workdaysBetween(request.start, request.end)}</td>
                    <td>${escapeHtml(employeeName(replacement))}</td>
                    <td>${statusBadge(request.status)}</td>
                    <td class="align-right">
                        ${request.status !== "rejected" ? `<button class="table-action" type="button" data-edit-request="${request.id}">${actionLabel}</button>` : ""}
                        ${canApprove() ? `<button class="table-action" type="button" data-print-request="${request.id}">Druck</button>` : ""}
                    </td>
                </tr>`;
        }).join("") : `<tr><td colspan="5" class="empty-state">Noch keine Urlaubsanträge vorhanden.</td></tr>`;
    }

    function renderMyVacation() {
        const user = getCurrentUser();
        if (!user) return;
        const year = state.data.settings.year;
        const balance = balanceFor(user, year);
        const usedPercent = balance.entitlement > 0 ? Math.min(100, Math.round((balance.reserved / balance.entitlement) * 100)) : 0;
        $("#my-year").textContent = year;
        $("#my-remaining").textContent = balance.remaining;
        $("#balance-percent").textContent = `${usedPercent}%`;
        $("#my-approved").textContent = balance.approved;
        $("#my-pending").textContent = balance.pending;
        $("#my-available").textContent = Math.max(0, balance.remaining);
        $("#balance-ring").style.background =
            `radial-gradient(circle closest-side, var(--surface) 73%, transparent 75% 100%), conic-gradient(var(--cyan) ${usedPercent * 3.6}deg, var(--surface-3) 0deg)`;
        $("#balance-used").style.width = `${usedPercent}%`;
        const requests = getAllEmployeeRequests(user.id);
        $("#my-request-list").innerHTML = requests.length ? requests.map(renderRequestCard).join("") : `
            <div class="empty-state">Du hast noch keinen Urlaubsantrag gestellt.</div>`;
    }

    function renderRequestCard(request) {
        const replacement = byId(state.data.employees, request.representativeId);
        const conflicts = conflictsForRequest(request);
        const note = request.status === "rejected" && request.reason ? request.reason : request.note || "Keine Bemerkung";
        const actionLabel = request.status === "approved"
            ? "Verschieben"
            : request.rescheduledFrom
                ? "Verschiebung ändern"
                : "Bearbeiten";
        return `
            <article class="request-card">
                <div class="request-date">
                    <strong>${formatDateLong(request.start)} – ${formatDateLong(request.end)}</strong>
                    <small>${request.version > 1 ? `Version ${request.version} · ` : ""}${workdaysBetween(request.start, request.end)} Arbeitstage</small>
                    ${request.rescheduledFrom ? `<small class="reschedule-note">Verschiebung vom ursprünglichen Zeitraum ${formatDate(request.rescheduledFrom.start)} – ${formatDate(request.rescheduledFrom.end)}</small>` : ""}
                </div>
                <div class="request-meta">
                    ${statusBadge(request.status)}
                    <small class="request-type">${escapeHtml(REQUEST_TYPE_LABELS[request.type] || REQUEST_TYPE_LABELS.urlaub)}</small>
                    ${conflicts.length ? `<small class="request-conflict-text">${escapeHtml(requestConflictMessage(request, conflicts[0]))}</small>` : ""}
                </div>
                <div class="request-meta">
                    <b>Vertretung: ${escapeHtml(employeeName(replacement))}</b>
                    <small>${escapeHtml(note)}</small>
                </div>
                <div class="request-card-actions">
                    ${canApprove() ? `<button class="table-action" type="button" data-print-request="${request.id}">Drucken</button>` : ""}
                    ${request.status !== "rejected" ? `<button class="table-action" type="button" data-edit-request="${request.id}">${actionLabel}</button>` : ""}
                </div>
            </article>`;
    }

    function openRequestModal(requestId = null) {
        const current = getCurrentUser();
        if (!current) return;
        const request = requestId ? byId(state.data.requests, Number(requestId)) : null;
        if (request && Number(request.employeeId) !== Number(current.id)) {
            if (canApprove()) {
                openDecisionModal(request.id);
            } else {
                showToast("Hier kannst du nur deine eigenen Urlaubsanträge bearbeiten.", "warning");
            }
            return;
        }
        $("#request-form").reset();
        $("#request-id").value = request?.id || "";
        const isReschedule = request?.status === "approved";
        $("#request-modal-title").textContent = isReschedule
            ? "Genehmigten Urlaub verschieben"
            : request
                ? "Urlaubsantrag bearbeiten"
                : "Neuen Urlaub beantragen";
        populateRepresentativeSelect($("#request-representative"), current.id, request?.representativeId || current.representativeId);
        $("#request-representative").disabled = !canManageRepresentatives();
        $("#request-representative-hint").textContent = canManageRepresentatives()
            ? "Die Vertretung kann für diesen Antrag angepasst werden."
            : `Deine fest zugeordnete Vertretung ist ${employeeName(byId(state.data.employees, current.representativeId))}. Änderungen sind nur durch berechtigte Personen möglich.`;
        $("#request-submit-label").textContent = isReschedule ? "Verschiebung einreichen" : "Antrag einreichen";
        if (request) {
            $("#request-start").value = request.start;
            $("#request-end").value = request.end;
            $("#request-type").value = request.type;
            $("#request-note").value = request.note || "";
        } else {
            const start = new Date(Number(state.data.settings.year), new Date().getMonth(), Math.min(20, new Date().getDate() + 7));
            $("#request-start").value = iso(start);
            $("#request-end").value = iso(addDays(start, 4));
        }
        updateRequestPreview();
        $("#request-modal").showModal();
    }

    function updateRequestPreview() {
        const start = $("#request-start").value;
        const end = $("#request-end").value;
        const user = getCurrentUser();
        const requestType = $("#request-type").value;
        const days = workdaysBetween(start, end);
        const balance = balanceFor(user, Number(start?.slice(0, 4) || state.data.settings.year));
        const editing = byId(state.data.requests, Number($("#request-id").value));
        $("#request-workdays").textContent = `${days} Tage`;
        const balanceImpact = requestType === "unpaid" ? 0 : days;
        const previousBalanceImpact = editing && editing.type !== "unpaid" && ["approved", "submitted"].includes(editing.status)
            ? workdaysBetween(editing.start, editing.end)
            : 0;
        $("#request-rest").textContent = requestType === "unpaid"
            ? `${balance.remaining + previousBalanceImpact} Tage · keine Abzüge`
            : `${balance.remaining + previousBalanceImpact - balanceImpact} Tage`;

        const preview = {
            id: editing?.id || -1,
            employeeId: user.id,
            start: start || "9999-12-31",
            end: end || "0000-01-01",
            representativeId: Number($("#request-representative").value),
            status: "submitted"
        };
        if (start && end && end >= start) {
            const calendarRuleMessages = calendarRuleMessagesForRange(start, end);
            const blockingRule = calendarRuleMessages.find((rule) => rule.type === "blocked");
            const conflicts = conflictsForRequest(preview, collectConflicts([
                ...activeRequests().filter((request) => request.id !== editing?.id),
                preview
            ]));
            const messages = calendarRuleMessages.map((rule) => `
                <div class="notice ${rule.type === "blocked" ? "notice-error" : "notice-info"}">
                    <span class="notice-icon">${rule.type === "blocked" ? "!" : "i"}</span>
                    <div><b>${rule.type === "blocked" ? "Urlaubssperre" : "Betriebsferien"}</b><p>${escapeHtml(rule.message)}</p></div>
                </div>`).join("");
            $("#request-conflict-preview").innerHTML = messages + (conflicts.length ? conflicts.slice(0, 3).map((conflict) => `
                <div class="notice notice-warning">
                    <span class="notice-icon">!</span>
                    <div><b>Bitte vorab klären</b><p>${escapeHtml(requestConflictMessage(preview, conflict))}</p></div>
                </div>`).join("") : !blockingRule ? `
                <div class="notice notice-success">
                    <span class="notice-icon">✓</span>
                    <div><b>Keine Überschneidung erkannt</b><p>Vertretung und Position sind in diesem Zeitraum verfügbar.</p></div>
                </div>` : "");
        } else {
            $("#request-conflict-preview").innerHTML = "";
        }
    }

    function submitRequest(event) {
        event.preventDefault();
        const user = getCurrentUser();
        const start = $("#request-start").value;
        const end = $("#request-end").value;
        if (!start || !end || end < start) {
            showToast("Das Enddatum muss auf oder nach dem Startdatum liegen.", "error");
            return;
        }
        const days = workdaysBetween(start, end);
        if (!days) {
            showToast("Im gewählten Zeitraum liegen keine zählbaren Arbeitstage.", "warning");
            return;
        }
        const idValue = Number($("#request-id").value);
        const existing = byId(state.data.requests, idValue);
        if (existing && Number(existing.employeeId) !== Number(user.id)) {
            showToast("Hier kannst du nur deine eigenen Urlaubsanträge ändern.", "warning");
            return;
        }
        const balance = balanceFor(user, Number(start.slice(0, 4)));
        const previousDays = existing && existing.type !== "unpaid" && ["approved", "submitted"].includes(existing.status)
            ? workdaysBetween(existing.start, existing.end)
            : 0;
        const paidImpact = $("#request-type").value === "unpaid" ? 0 : days;
        if (balance.remaining + previousDays - paidImpact < 0) {
            showToast(`Für ${start.slice(0, 4)} verbleiben nach der Änderung nicht genügend Urlaubstage.`, "error");
            return;
        }
        const blockingRule = calendarRuleMessagesForRange(start, end).find((rule) => rule.type === "blocked");
        if (blockingRule) {
            showToast(`Antrag nicht möglich: ${blockingRule.message}`, "error");
            return;
        }
        const representativeId = canManageRepresentatives()
            ? Number($("#request-representative").value)
            : Number(user.representativeId);
        if (!representativeId) {
            showToast("Für dich ist noch keine Vertretung zugeordnet. Bitte den Administrator informieren.", "error");
            return;
        }
        if (existing) {
            if (existing.status === "approved" && (existing.start !== start || existing.end !== end)) {
                existing.rescheduledFrom = {
                    start: existing.start,
                    end: existing.end,
                    decidedAt: existing.decidedAt,
                    decidedById: existing.decidedById
                };
            }
            existing.start = start;
            existing.end = end;
            existing.representativeId = representativeId;
            existing.type = $("#request-type").value;
            existing.note = $("#request-note").value.trim();
            existing.status = "submitted";
            existing.version += 1;
            existing.createdAt = new Date().toISOString();
            existing.decidedAt = null;
            existing.decidedById = null;
            existing.reason = "";
        } else {
            state.data.requests.push({
                id: Math.max(...state.data.requests.map((entry) => entry.id), 0) + 1,
                employeeId: user.id,
                start,
                end,
                representativeId,
                type: $("#request-type").value,
                note: $("#request-note").value.trim(),
                status: "submitted",
                version: 1,
                createdAt: new Date().toISOString(),
                decidedAt: null,
                decidedById: null,
                reason: ""
            });
        }
        saveData();
        $("#request-modal").close();
        renderApp();
        showView("my-vacation");
        showToast(existing?.rescheduledFrom
            ? "Verschiebung zur erneuten Freigabe eingereicht."
            : existing
                ? "Änderung erneut zur Freigabe eingereicht."
                : "Urlaubsantrag eingereicht.", "success");
    }

    function printRequest(requestId) {
        if (!canApprove()) {
            showToast("Urlaubsanträge dürfen nur von berechtigten Personen gedruckt werden.", "warning");
            return;
        }
        $("#print-sheet").innerHTML = PRINT_TEMPLATE;
        const request = byId(state.data.requests, Number(requestId));
        if (!request) return;
        const employee = byId(state.data.employees, request.employeeId);
        const year = Number(request.start.slice(0, 4));
        const approvedRequests = state.data.requests
            .filter((entry) =>
                Number(entry.employeeId) === Number(employee.id) &&
                entry.status === "approved" &&
                Number(entry.start.slice(0, 4)) <= year &&
                Number(entry.end.slice(0, 4)) >= year
            )
            .sort((a, b) => a.start.localeCompare(b.start));
        const printedRequests = [...approvedRequests];
        if (!printedRequests.some((entry) => Number(entry.id) === Number(request.id))) {
            printedRequests.push(request);
        }
        const paidRequests = printedRequests.filter((entry) => entry.type !== "unpaid" && entry.status !== "rejected");
        const printedDays = paidRequests.reduce((total, entry) => total + workdaysBetween(entry.start, entry.end), 0);
        $("#print-name").textContent = `${employee.lastname}, ${employee.firstname}`;
        $("#print-year").textContent = year;
        $("#print-year-value").textContent = year;
        $("#print-entitlement").textContent = entitlementFor(employee, year);
        $("#print-request-type").textContent = REQUEST_TYPE_LABELS[request.type] || REQUEST_TYPE_LABELS.urlaub;
        $("#print-total").textContent = `${printedDays} (${printedRequests.filter((entry) => entry.status === "approved").length} genehmigt)`;
        $("#print-remaining").textContent = Math.max(0, entitlementFor(employee, year) - printedDays);
        $("#print-company").textContent = state.data.settings.company;
        $("#print-address").textContent = state.data.settings.address;
        $("#print-footer").textContent = `${state.data.settings.company} · ${state.data.settings.address}`;
        $("#print-approved").textContent = request.status === "approved" ? "☒ GENEHMIGT" : "☐ Genehmigt";
        $("#print-rejected").textContent = request.status === "rejected" ? "☒ ABGELEHNT" : "☐ Abgelehnt";
        $("#print-approved").classList.toggle("selected", request.status === "approved");
        $("#print-rejected").classList.toggle("selected", request.status === "rejected");
        $("#print-status-stamp").textContent = request.status === "approved"
            ? "GENEHMIGT"
            : request.status === "rejected"
                ? "ABGELEHNT"
                : "OFFEN";
        $("#print-status-stamp").className = `print-status-stamp status-${request.status}`;
        $("#print-reason").textContent = request.reason ? `Grund / Hinweis: ${request.reason}` : "";
        const rowCount = Math.max(8, printedRequests.length);
        $("#print-periods").innerHTML = Array.from({ length: rowCount }, (_, index) => {
            const entry = printedRequests[index];
            if (!entry) return `<tr><td>${index + 1}</td><td></td><td></td><td></td><td></td></tr>`;
            const entryDays = workdaysBetween(entry.start, entry.end);
            const entryReplacement = employeeName(byId(state.data.employees, entry.representativeId));
            const currentLabel = Number(entry.id) === Number(request.id) && request.status !== "approved"
                ? `Neu: ${STATUS_LABELS[request.status]}`
                : STATUS_LABELS[entry.status];
            const note = [
                currentLabel,
                REQUEST_TYPE_LABELS[entry.type] || REQUEST_TYPE_LABELS.urlaub,
                entryReplacement,
                entry.type === "unpaid" ? "kein Abzug" : "",
                entry.note
            ].filter(Boolean).join(" · ");
            const rowClass = Number(entry.id) === Number(request.id)
                ? `print-current print-${request.status}`
                : "print-existing";
            return `<tr class="${rowClass}"><td>${index + 1}</td><td>${formatDate(entry.start)}</td><td>${formatDate(entry.end)}</td><td>${entryDays}${entry.type === "unpaid" ? " (UB)" : ""}</td><td>${escapeHtml(note)}</td></tr>`;
        }).join("");
        $("#print-sheet").setAttribute("aria-hidden", "false");
        window.setTimeout(() => window.print(), 50);
    }

    function employeeRequestYears(employeeId) {
        const years = getAllEmployeeRequests(employeeId).map((request) => Number(request.start.slice(0, 4)));
        return Array.from(new Set([...years, Number(state.data.settings.year)])).sort((a, b) => b - a);
    }

    function annualRequests(employeeId, year) {
        return getAllEmployeeRequests(employeeId)
            .filter((request) => Number(request.start.slice(0, 4)) <= Number(year) && Number(request.end.slice(0, 4)) >= Number(year))
            .filter((request) => request.status !== "draft")
            .sort((a, b) => a.start.localeCompare(b.start));
    }

    function openEmployeeVacationModal(employeeId) {
        const employee = byId(state.data.employees, Number(employeeId));
        if (!employee || !isAdmin()) return;
        const requests = getAllEmployeeRequests(employee.id);
        const years = employeeRequestYears(employee.id);
        const balance = balanceFor(employee);
        $("#employee-vacation-title").textContent = `Urlaube · ${employeeName(employee)}`;
        $("#employee-vacation-summary").innerHTML = `
            <div class="employee-vacation-summary">
                <div><span>Position</span><b>${escapeHtml(getPosition(employee)?.name || "—")}</b></div>
                <div><span>Anlagen</span><b>${escapeHtml(getPlantNames(employee).join(", ") || "Keine")}</b></div>
                <div><span>Jahresanspruch ${state.data.settings.year}</span><b>${entitlementFor(employee)} Tage</b></div>
                <div><span>Resturlaub ${state.data.settings.year}</span><b>${balance.remaining} Tage</b></div>
            </div>`;
        $("#employee-vacation-list").innerHTML = requests.length ? requests.map((request) => {
            const replacement = byId(state.data.employees, request.representativeId);
            return `
                <article class="employee-vacation-row">
                    <div>
                        <b>${formatDateLong(request.start)} – ${formatDateLong(request.end)}</b>
                        <small>${escapeHtml(REQUEST_TYPE_LABELS[request.type] || REQUEST_TYPE_LABELS.urlaub)} · ${workdaysBetween(request.start, request.end)} Arbeitstage · Vertretung ${escapeHtml(employeeName(replacement))}</small>
                    </div>
                    <span>${statusBadge(request.status)}</span>
                    <small>${escapeHtml(request.note || request.reason || "Keine Bemerkung")}</small>
                </article>`;
        }).join("") : `<div class="empty-state">Für ${employeeName(employee)} sind noch keine Urlaube eingetragen.</div>`;
        $("#employee-vacation-print").dataset.employeePrint = String(employee.id);
        $("#employee-vacation-print").textContent = `Alle ${years.length > 1 ? `${years.length} Jahresformulare` : "Urlaube"} drucken`;
        $("#employee-vacation-modal").showModal();
    }

    function createPrintPage(employee = null, year = state.data.settings.year, currentRequest = null, blank = false) {
        const page = document.createElement("section");
        page.className = "print-page";
        page.innerHTML = PRINT_TEMPLATE;
        const find = (selector) => $(selector, page);
        const requests = blank ? [] : annualRequests(employee.id, year);
        const paidDays = requests
            .filter((request) => request.type !== "unpaid" && request.status !== "rejected")
            .reduce((total, request) => total + workdaysBetween(request.start, request.end), 0);
        const entitlement = blank ? "" : entitlementFor(employee, year);
        find("#print-company").textContent = state.data.settings.company;
        find("#print-address").textContent = state.data.settings.address;
        find("#print-footer").textContent = `${state.data.settings.company} · ${state.data.settings.address}`;
        find("#print-year").textContent = blank ? "20__" : year;
        find("#print-year-value").textContent = blank ? "________" : year;
        find("#print-name").textContent = blank ? "________________________________________" : `${employee.lastname}, ${employee.firstname}`;
        find("#print-entitlement").textContent = blank ? "________" : entitlement;
        find("#print-request-type").textContent = blank
            ? "☐ Erholungsurlaub   ☐ Sonderurlaub   ☐ UB"
            : REQUEST_TYPE_LABELS[currentRequest?.type] || "Alle eingetragenen Urlaube";
        find("#print-total").textContent = blank ? "________" : `${paidDays} Tage`;
        find("#print-remaining").textContent = blank ? "________" : `${Math.max(0, Number(entitlement) - paidDays)} Tage`;
        find("#print-approved").textContent = currentRequest?.status === "approved" ? "☒ GENEHMIGT" : "☐ Genehmigt";
        find("#print-rejected").textContent = currentRequest?.status === "rejected" ? "☒ ABGELEHNT" : "☐ Abgelehnt";
        find("#print-approved").classList.toggle("selected", currentRequest?.status === "approved");
        find("#print-rejected").classList.toggle("selected", currentRequest?.status === "rejected");
        find("#print-status-stamp").textContent = blank
            ? "BLANKO"
            : currentRequest
                ? STATUS_LABELS[currentRequest.status].toLocaleUpperCase("de-DE")
                : "JAHRESÜBERSICHT";
        find("#print-status-stamp").className = `print-status-stamp ${blank ? "status-blank" : `status-${currentRequest?.status || "annual"}`}`;
        find("#print-reason").textContent = blank ? "Grund / Hinweis: ________________________________________________" : "";
        const rowCount = Math.max(8, requests.length);
        find("#print-periods").innerHTML = Array.from({ length: rowCount }, (_, index) => {
            const request = requests[index];
            if (blank || !request) return `<tr><td>${index + 1}</td><td></td><td></td><td></td><td></td></tr>`;
            const replacement = byId(state.data.employees, request.representativeId);
            const rowClass = currentRequest && Number(currentRequest.id) === Number(request.id)
                ? `print-current print-${request.status}`
                : request.status === "approved"
                    ? "print-existing"
                    : "";
            const note = [
                STATUS_LABELS[request.status],
                REQUEST_TYPE_LABELS[request.type] || REQUEST_TYPE_LABELS.urlaub,
                employeeName(replacement),
                request.type === "unpaid" ? "kein Abzug" : "",
                request.note || request.reason
            ].filter(Boolean).join(" · ");
            return `<tr class="${rowClass}"><td>${index + 1}</td><td>${formatDate(request.start)}</td><td>${formatDate(request.end)}</td><td>${workdaysBetween(request.start, request.end)}${request.type === "unpaid" ? " (UB)" : ""}</td><td>${escapeHtml(note)}</td></tr>`;
        }).join("");
        $$("[id]", page).forEach((node) => node.removeAttribute("id"));
        return page;
    }

    function printAnnualEmployee(employeeId) {
        if (!isAdmin()) {
            showToast("Nur Administratoren können komplette Jahresausdrucke erstellen.", "warning");
            return;
        }
        const employee = byId(state.data.employees, Number(employeeId));
        if (!employee) return;
        showPrintPages(employeeRequestYears(employee.id).map((year) => createPrintPage(employee, year)));
    }

    function printAllEmployees() {
        if (!isAdmin()) return;
        const pages = state.data.employees
            .filter((employee) => employee.active)
            .flatMap((employee) => employeeRequestYears(employee.id).map((year) => createPrintPage(employee, year)));
        showPrintPages(pages);
    }

    function printBlankVacationForm() {
        if (!isAdmin()) return;
        showPrintPages([createPrintPage(null, state.data.settings.year, null, true)]);
    }

    function showPrintPages(pages) {
        if (!pages.length) {
            showToast("Für den Ausdruck sind keine Mitarbeitenden vorhanden.", "warning");
            return;
        }
        $("#print-sheet").replaceChildren(...pages);
        $("#print-sheet").setAttribute("aria-hidden", "false");
        window.setTimeout(() => window.print(), 50);
    }

    $("#employee-vacation-print").addEventListener("click", () => {
        const employeeId = Number($("#employee-vacation-print").dataset.employeePrint);
        $("#employee-vacation-modal").close();
        printAnnualEmployee(employeeId);
    });

    function populateFilterOptions() {
        const current = $("#calendar-position-filter").value;
        $("#calendar-position-filter").innerHTML = `<option value="">Alle Positionen</option>${state.data.positions.map((position) =>
            `<option value="${position.id}">${escapeHtml(position.name)}</option>`
        ).join("")}`;
        $("#calendar-position-filter").value = current;
        renderPlantFilterButtons();
    }

    function renderPlantFilterButtons() {
        $("#plant-filter-buttons").innerHTML = `
            <button class="plant-filter-button ${state.calendarPlant ? "" : "active"}" type="button" data-plant-filter="">Alle Anlagen</button>
            ${state.data.plants.map((plant) => `
                <button class="plant-filter-button ${state.calendarPlant === plant.id ? "active" : ""}" style="--plant-color:${plant.color}" type="button" data-plant-filter="${plant.id}">
                    <i class="plant-color-dot"></i>
                    ${escapeHtml(plant.name)}
                </button>`).join("")}`;
    }

    function renderCalendar() {
        const year = state.calendarYear;
        $("#calendar-year").textContent = year;
        const search = $("#calendar-search").value.trim().toLocaleLowerCase("de-DE");
        const positionFilter = $("#calendar-position-filter").value;
        const statusFilter = $("#calendar-status-filter").value;
        const employees = state.data.employees.filter((employee) => {
            if (!employee.active) return false;
            if (state.calendarPlant && !(employee.plantIds || []).includes(state.calendarPlant)) return false;
            if (positionFilter && employee.positionId !== positionFilter) return false;
            const text = `${employee.firstname} ${employee.lastname} ${getPosition(employee)?.name || ""} ${getPlantNames(employee).join(" ")}`.toLocaleLowerCase("de-DE");
            return !search || text.includes(search);
        });
        const employeeIds = new Set(employees.map((employee) => Number(employee.id)));
        const visibleRequests = state.data.requests.filter((request) => {
            if (["approved", "submitted", "rejected"].includes(statusFilter) && request.status !== statusFilter) return false;
            if (!statusFilter && request.status === "rejected") return false;
            if (!employeeIds.has(Number(request.employeeId))) return false;
            return Number(request.start.slice(0, 4)) <= year && Number(request.end.slice(0, 4)) >= year;
        });
        const selectedPlant = byId(state.data.plants, state.calendarPlant);
        $("#calendar-scope").textContent = selectedPlant ? `Anlage ${selectedPlant.name}` : "Alle Mitarbeiter";
        renderPlantFilterButtons();
        const conflicts = collectConflicts(visibleRequests.filter((request) => request.status !== "rejected"));
        renderCalendarAlerts(conflicts.filter((conflict) => conflict.date ? conflict.date.startsWith(String(year)) : conflict.start.startsWith(String(year))));
        const conflictRequestIds = new Set(conflicts.flatMap((conflict) => conflict.requestIds));
        const monthHead = `<div class="timeline-row timeline-head"><div class="timeline-name">Mitarbeiter / Position</div>${MONTHS.map((month) => `<div class="timeline-month">${month.slice(0, 3)}</div>`).join("")}</div>`;
        const rows = employees.map((employee) => {
            const requests = visibleRequests.filter((request) => request.employeeId === employee.id);
            const position = getPosition(employee);
            const plantBadges = (employee.plantIds || []).map((id) => {
                const plant = byId(state.data.plants, id);
                return plant ? `<span class="plant-badge" style="--plant-color:${plant.color}">${escapeHtml(plant.name)}</span>` : "";
            }).join("");
            const cells = MONTHS.map((month, monthIndex) => {
                const monthRequests = requests.filter((request) =>
                    request.start <= iso(new Date(year, monthIndex + 1, 0)) &&
                    request.end >= iso(new Date(year, monthIndex, 1))
                );
                const bars = monthRequests.map((request) => {
                    const start = new Date(Math.max(dateFromIso(request.start).getTime(), new Date(year, monthIndex, 1).getTime()));
                    const end = new Date(Math.min(dateFromIso(request.end).getTime(), new Date(year, monthIndex + 1, 0).getTime()));
                    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
                    const left = ((start.getDate() - 1) / daysInMonth) * 100;
                    const width = ((end.getDate() - start.getDate() + 1) / daysInMonth) * 100;
                    return `<button class="vacation-bar ${conflictRequestIds.has(request.id) ? "conflict" : request.status}" type="button"
                        style="left:${left}%;width:${Math.max(width, 3)}%"
                        title="${escapeHtml(`${employeeName(employee)}: ${formatDate(request.start)} – ${formatDate(request.end)} (${STATUS_LABELS[request.status]})`)}"
                        data-edit-request="${request.id}" aria-label="${escapeHtml(`${employeeName(employee)}, ${formatDate(request.start)} bis ${formatDate(request.end)}`)}"></button>`;
                }).join("");
                return `<div class="timeline-cell">${bars}</div>`;
            }).join("");
            return `<div class="timeline-row">
                <div class="timeline-name">
                    <span class="avatar" style="color:${position?.color || "var(--cyan)"};background:color-mix(in srgb, ${position?.color || "var(--cyan)"} 11%, transparent)">${initials(employee)}</span>
                    <span class="timeline-person"><b>${escapeHtml(employeeName(employee))}</b><small>${escapeHtml(position?.name || "")}</small><span class="plant-badge-list">${plantBadges}</span></span>
                </div>${cells}
            </div>`;
        }).join("");
        $("#calendar-timeline").innerHTML = monthHead + (rows || `<div class="empty-state">Keine Mitarbeiter für die gewählten Filter gefunden.</div>`);
        renderMonthCards(year, visibleRequests, conflictRequestIds);
    }

    function renderCalendarAlerts(conflicts) {
        const grouped = groupedPositionConflicts(conflicts);
        $("#calendar-alerts").innerHTML = grouped.length ? grouped.slice(0, 4).map((conflict) => `
            <div class="calendar-alert">
                <span>⚠</span>
                <div><b>${conflict.type === "position" ? escapeHtml(conflict.position.name) : "Vertretungskonflikt"}</b><p>${escapeHtml(conflictMessage(conflict))}</p></div>
            </div>
        `).join("") : `<div class="notice notice-success" style="margin:0"><span class="notice-icon">✓</span><div><b>Keine Konflikte im gewählten Jahr</b><p>Positionen und Vertretungen überschneiden sich derzeit nicht.</p></div></div>`;
    }

    function renderMonthCards(year, requests, conflictRequestIds) {
        const holidays = holidayDates(year);
        $("#calendar-months").innerHTML = MONTHS.map((month, monthIndex) => {
            const first = new Date(year, monthIndex, 1);
            const offset = (first.getDay() + 6) % 7;
            const count = new Date(year, monthIndex + 1, 0).getDate();
            const monthRequestCount = requests.filter((request) =>
                request.start <= iso(new Date(year, monthIndex + 1, 0)) &&
                request.end >= iso(new Date(year, monthIndex, 1))
            ).length;
            const cells = Array.from({ length: offset }, () => `<span class="mini-day empty"></span>`);
            for (let day = 1; day <= count; day += 1) {
                const date = iso(new Date(year, monthIndex, day));
                const active = requests.filter((request) => request.start <= date && request.end >= date);
                const rule = calendarRuleForDate(date);
                const isConflict = active.some((request) => conflictRequestIds.has(request.id));
                const classes = ["mini-day"];
                if (first.getDay() === 0 || new Date(year, monthIndex, day).getDay() === 0 || new Date(year, monthIndex, day).getDay() === 6) classes.push("weekend");
                if (holidays.has(date)) classes.push("holiday");
                if (rule?.type === "company") classes.push("company-holiday");
                if (rule?.type === "blocked") classes.push("blocked-day");
                if (active.length) classes.push("vacation");
                if (isConflict) classes.push("conflict");
                const title = [
                    active.length ? active.map((request) => employeeName(byId(state.data.employees, request.employeeId))).join(", ") : date,
                    rule ? `${rule.type === "company" ? "Betriebsferien" : "Urlaubssperre"}: ${rule.name}` : "",
                    holidays.has(date) ? `NRW-Feiertag: ${holidayName(year, date)}` : ""
                ].filter(Boolean).join(" · ");
                cells.push(`<span class="${classes.join(" ")}" title="${escapeHtml(title)}">${day}</span>`);
            }
            return `<article class="month-card">
                <h3>${month}<span>${monthRequestCount} Vorgang${monthRequestCount === 1 ? "" : "änge"}</span></h3>
                <div class="mini-month-grid">${WEEKDAYS.map((weekday) => `<span class="mini-weekday">${weekday}</span>`).join("")}${cells.join("")}</div>
            </article>`;
        }).join("");
    }

    function updateApprovalBadge() {
        const count = state.data.requests.filter((request) => request.status === "submitted").length;
        $("#approval-badge").textContent = count;
        $("#approval-badge").hidden = count === 0 || !canApprove();
    }

    function renderApprovals() {
        const open = state.data.requests.filter((request) => request.status === "submitted");
        $("#approval-count-box strong").textContent = open.length;
        const conflicts = collectConflicts();
        const conflictRequestIds = new Set(conflicts.flatMap((conflict) => conflict.requestIds));
        const conflictAlert = groupedPositionConflicts(conflicts).slice(0, 2);
        $("#approval-alerts").innerHTML = conflictAlert.length ? conflictAlert.map((conflict) => `
            <div class="notice notice-warning">
                <span class="notice-icon">⚠</span>
                <div><b>Konflikt vor Entscheidung beachten</b><p>${escapeHtml(conflictMessage(conflict))}</p></div>
            </div>`).join("") : "";
        const requests = state.data.requests
            .filter((request) => !state.approvalFilter || request.status === state.approvalFilter)
            .filter((request) => request.status !== "draft")
            .sort((a, b) => {
                if (a.status === "submitted" && b.status !== "submitted") return -1;
                if (b.status === "submitted" && a.status !== "submitted") return 1;
                return b.createdAt.localeCompare(a.createdAt);
            });
        $("#approval-list").innerHTML = requests.length ? requests.map((request) => {
            const employee = byId(state.data.employees, request.employeeId);
            const position = getPosition(employee);
            const replacement = byId(state.data.employees, request.representativeId);
            const requestConflicts = conflicts.filter((conflict) => conflict.requestIds.includes(request.id));
            return `
                <article class="approval-card">
                    <div class="approval-person">
                        <span class="avatar avatar-cyan">${initials(employee)}</span>
                        <div><h3>${escapeHtml(employeeName(employee))}</h3><p>${escapeHtml(position?.name || "")}</p><small>Version ${request.version} · erstellt ${formatDate(request.createdAt.slice(0, 10))}</small></div>
                    </div>
                    <div class="approval-data">
                        <div><span>Zeitraum</span><b>${formatDate(request.start)} – ${formatDate(request.end)}</b></div>
                        <div><span>Arbeitstage</span><b>${workdaysBetween(request.start, request.end)}</b></div>
                        <div><span>Vertretung</span><b>${escapeHtml(employeeName(replacement))}</b></div>
                        <div><span>Status</span>${statusBadge(request.status)}</div>
                        ${request.rescheduledFrom ? `<div class="full-width"><span>Verschiebung von</span><b>${formatDate(request.rescheduledFrom.start)} – ${formatDate(request.rescheduledFrom.end)}</b></div>` : ""}
                    </div>
                    <div class="approval-actions">
                        <button class="button button-small button-secondary" type="button" data-print-request="${request.id}">Drucken</button>
                        <button class="button button-small ${request.status === "submitted" ? "button-primary" : "button-secondary"}" type="button" data-review-request="${request.id}">${request.status === "submitted" ? "Prüfen" : "Details"}</button>
                    </div>
                    ${requestConflicts.length ? `<div class="approval-warning">⚠ ${escapeHtml(conflictMessage(requestConflicts[0]))}</div>` : ""}
                </article>`;
        }).join("") : `<div class="empty-state">Für diesen Status sind keine Anträge vorhanden.</div>`;
    }

    function handleApprovalFilter(event) {
        const button = event.target.closest("[data-status]");
        if (!button) return;
        state.approvalFilter = button.dataset.status;
        $$("#approval-filter button").forEach((item) => item.classList.toggle("active", item === button));
        renderApprovals();
    }

    function openDecisionModal(requestId) {
        const request = byId(state.data.requests, Number(requestId));
        if (!request) return;
        const employee = byId(state.data.employees, request.employeeId);
        const replacement = byId(state.data.employees, request.representativeId);
        const position = getPosition(employee);
        const conflicts = conflictsForRequest(request);
        $("#decision-id").value = request.id;
        $("#decision-title").textContent = `${employeeName(employee)} · ${STATUS_LABELS[request.status]}`;
        $("#decision-reason").value = request.reason || "";
        $("#decision-summary").innerHTML = `
            <div class="decision-summary-card">
                <div><span>Zeitraum</span><b>${formatDate(request.start)} – ${formatDate(request.end)}</b></div>
                <div><span>Arbeitstage</span><b>${workdaysBetween(request.start, request.end)} Tage</b></div>
                <div><span>Position</span><b>${escapeHtml(position?.name || "")}</b></div>
                <div><span>Vertretung</span><b>${escapeHtml(employeeName(replacement))}</b></div>
                ${request.rescheduledFrom ? `<div class="full-width"><span>Ursprünglich genehmigt</span><b>${formatDate(request.rescheduledFrom.start)} – ${formatDate(request.rescheduledFrom.end)}</b></div>` : ""}
                <div class="full-width"><span>Bemerkung</span><b>${escapeHtml(request.note || "Keine Bemerkung")}</b></div>
            </div>
            ${conflicts.length ? conflicts.map((conflict) => `<div class="notice notice-warning" style="margin-top:12px"><span class="notice-icon">⚠</span><div><b>Konflikt erkannt</b><p>${escapeHtml(conflictMessage(conflict))}</p></div></div>`).join("") : `<div class="notice notice-success" style="margin-top:12px"><span class="notice-icon">✓</span><div><b>Keine Konflikte erkannt</b><p>Freigabe aus Planungssicht möglich.</p></div></div>`}`;
        const buttons = $$("[data-decision]", $("#decision-form"));
        buttons.forEach((button) => { button.hidden = request.status !== "submitted"; });
        $("#decision-modal").showModal();
    }

    $$("[data-decision]").forEach((button) => {
        button.addEventListener("click", () => {
            const request = byId(state.data.requests, Number($("#decision-id").value));
            if (!request || request.status !== "submitted") return;
            const decision = button.dataset.decision;
            const reason = $("#decision-reason").value.trim();
            if (decision === "rejected" && !reason) {
                showToast("Bitte eine kurze Ablehnungsbegründung eintragen.", "warning");
                $("#decision-reason").focus();
                return;
            }
            request.status = decision;
            request.reason = reason || "Genehmigt";
            request.decidedAt = new Date().toISOString();
            request.decidedById = state.currentUserId;
            saveData();
            $("#decision-modal").close();
            renderApp();
            showToast(decision === "approved" ? "Urlaubsantrag genehmigt." : "Urlaubsantrag abgelehnt.", "success");
        });
    });

    function renderAdmin() {
        $("#setting-default-days").value = state.data.settings.defaultDays;
        $("#setting-reminder-days").value = state.data.settings.reminderDays;
        $("#setting-weekends").checked = Boolean(state.data.settings.excludeWeekends);
        $("#setting-company").value = state.data.settings.company;
        $("#setting-address").value = state.data.settings.address;
        $("#setting-login-subtitle").value = state.data.settings.loginSubtitle || "";
        $("#setting-login-description").value = state.data.settings.loginDescription || "";
        $("#setting-year").value = state.data.settings.year;
        renderEmployeeTable();
        renderPositionCards();
        renderPlantAdminCards();
        renderCalendarRules();
    }

    function renderEmployeeTable() {
        const search = $("#employee-search").value.trim().toLocaleLowerCase("de-DE");
        const employees = state.data.employees.filter((employee) => {
            const content = `${employee.firstname} ${employee.lastname} ${getPosition(employee)?.name || ""} ${getPlantNames(employee).join(" ")}`.toLocaleLowerCase("de-DE");
            return !search || content.includes(search);
        });
        $("#employee-table").innerHTML = employees.length ? employees.map((employee) => {
            const position = getPosition(employee);
            const balance = balanceFor(employee);
            return `
                <article class="employee-row" data-view-employee="${employee.id}" tabindex="0" style="${employee.active ? "" : "opacity:.55"}">
                    <div class="employee-identity">
                        <span class="avatar avatar-cyan">${initials(employee)}</span>
                        <span><b>${escapeHtml(employeeName(employee))}</b><small>${escapeHtml(ROLE_LABELS[employee.role])}${employee.active ? "" : " · deaktiviert"}</small></span>
                    </div>
                    <div class="employee-cell">
                        <b>${escapeHtml(position?.name || "—")}</b>
                        <small>Position</small>
                        <b class="employee-plants">${escapeHtml(getPlantNames(employee).join(", ") || "Keine")}</b>
                        <small>Anlagen</small>
                    </div>
                    <div class="employee-cell"><b>${balance.remaining}</b><small>Resttage</small></div>
                    <div class="employee-actions">
                        <button class="table-action" type="button" data-edit-employee="${employee.id}">Bearbeiten</button>
                        ${employee.id === state.currentUserId ? "" : `<button class="table-action" type="button" data-toggle-employee="${employee.id}">${employee.active ? "Deaktiv." : "Aktiv."}</button>`}
                    </div>
                </article>`;
        }).join("") : `<div class="empty-state">Keine Mitarbeitenden gefunden.</div>`;
    }

    function renderPositionCards() {
        $("#position-cards").innerHTML = state.data.positions.map((position) => {
            const count = state.data.employees.filter((employee) => employee.positionId === position.id && employee.active).length;
            return `
                <article class="position-card">
                    <div class="position-card-head"><h3>${escapeHtml(position.name)}</h3><span class="position-count">${count} MA</span></div>
                    <p>Warnung, wenn mehr Mitarbeitende dieser Position gleichzeitig abwesend sind.</p>
                    <label><span>Maximal gleichzeitig abwesend</span><input type="number" min="0" max="${Math.max(count, 1)}" value="${position.maxAway}" data-position-max="${position.id}"></label>
                </article>`;
        }).join("");
        $$("[data-position-max]").forEach((input) => {
            input.addEventListener("change", () => {
                const position = byId(state.data.positions, input.dataset.positionMax);
                position.maxAway = Math.max(0, Number(input.value));
                saveData();
                renderCalendar();
                renderDashboardConflicts();
                renderApprovals();
                showToast(`Regel für ${position.name} gespeichert.`, "success");
            });
        });
    }

    function renderPlantAdminCards() {
        $("#plant-admin-cards").innerHTML = state.data.plants.map((plant) => {
            const count = state.data.employees.filter((employee) => employee.active && (employee.plantIds || []).includes(plant.id)).length;
            return `
                <article class="plant-admin-card" style="--plant-color:${plant.color}">
                    <div class="position-card-head"><h3>${escapeHtml(plant.name)}</h3><span class="position-count">${count} MA</span></div>
                    <label><span>Bezeichnung</span><input type="text" value="${escapeHtml(plant.name)}" data-plant-name="${plant.id}"></label>
                    <label><span>Farbe</span><input type="color" value="${plant.color}" data-plant-color="${plant.id}"></label>
                </article>`;
        }).join("");
        $$("[data-plant-name]").forEach((input) => {
            input.addEventListener("change", () => {
                const plant = byId(state.data.plants, input.dataset.plantName);
                if (!input.value.trim()) {
                    renderPlantAdminCards();
                    showToast("Die Anlagenbezeichnung darf nicht leer sein.", "warning");
                    return;
                }
                plant.name = input.value.trim();
                saveData();
                renderApp();
                showToast("Anlagenbezeichnung gespeichert.", "success");
            });
        });
        $$("[data-plant-color]").forEach((input) => {
            input.addEventListener("change", () => {
                const plant = byId(state.data.plants, input.dataset.plantColor);
                plant.color = input.value;
                saveData();
                renderApp();
                showToast(`Farbe für ${plant.name} gespeichert.`, "success");
            });
        });
    }

    function renderCalendarRules() {
        const rules = [...state.data.calendarRules].sort((a, b) => a.start.localeCompare(b.start));
        $("#calendar-rule-list").innerHTML = rules.length ? rules.map((rule) => `
            <article class="calendar-rule-row ${rule.type}">
                <div><b>${escapeHtml(rule.name)}</b><small>${rule.type === "company" ? "Betriebsferien" : "Urlaubssperre"}</small></div>
                <span>${formatDate(rule.start)} – ${formatDate(rule.end)}</span>
                <button class="table-action" type="button" data-remove-rule="${rule.id}">Entfernen</button>
            </article>`).join("") : `<div class="empty-state">Noch keine Betriebsferien oder Urlaubssperren eingerichtet.</div>`;
    }

    function saveCalendarRule(event) {
        event.preventDefault();
        const name = $("#calendar-rule-name").value.trim();
        const start = $("#calendar-rule-start").value;
        const end = $("#calendar-rule-end").value;
        if (!name || !start || !end || end < start) {
            showToast("Bitte Bezeichnung und gültigen Zeitraum angeben.", "warning");
            return;
        }
        state.data.calendarRules.push({
            id: Math.max(...state.data.calendarRules.map((rule) => Number(rule.id) || 0), 0) + 1,
            type: $("#calendar-rule-type").value,
            name,
            start,
            end
        });
        saveData();
        $("#calendar-rule-form").reset();
        renderCalendarRules();
        renderCalendar();
        showToast("Kalenderregel gespeichert.", "success");
    }

    function deleteCalendarRule(ruleId) {
        state.data.calendarRules = state.data.calendarRules.filter((rule) => Number(rule.id) !== Number(ruleId));
        saveData();
        renderCalendarRules();
        renderCalendar();
        showToast("Kalenderregel entfernt.", "success");
    }

    function calendarRuleForDate(date) {
        return state.data.calendarRules.find((rule) => rule.start <= date && rule.end >= date);
    }

    function calendarRuleMessagesForRange(start, end) {
        return state.data.calendarRules
            .filter((rule) => rangesOverlap(start, end, rule.start, rule.end))
            .map((rule) => ({
                ...rule,
                message: `${rule.name}: ${formatDate(rule.start)} bis ${formatDate(rule.end)}. ${
                    rule.type === "blocked"
                        ? "In diesem Zeitraum können keine Urlaubsanträge eingereicht werden."
                        : "Dieser Zeitraum ist als gemeinsame Betriebsferien markiert."
                }`
            }));
    }

    function handleAdminTab(event) {
        const button = event.target.closest("[data-tab]");
        if (!button) return;
        state.adminTab = button.dataset.tab;
        $$("#admin-tabs button").forEach((item) => item.classList.toggle("active", item === button));
        $$("[data-admin-tab]").forEach((tab) => tab.classList.toggle("active", tab.dataset.adminTab === state.adminTab));
    }

    function populateRepresentativeSelect(select, ownId = null, selected = null) {
        select.innerHTML = `<option value="">Bitte wählen</option>${state.data.employees
            .filter((employee) => employee.active && employee.id !== ownId)
            .map((employee) => `<option value="${employee.id}">${escapeHtml(employeeName(employee))} · ${escapeHtml(getPosition(employee)?.name || "")}</option>`)
            .join("")}`;
        if (selected) select.value = String(selected);
    }

    function populateEmployeeModalOptions() {
        $("#employee-position").innerHTML = state.data.positions.map((position) =>
            `<option value="${position.id}">${escapeHtml(position.name)}</option>`
        ).join("");
        populateRepresentativeSelect($("#employee-representative"), Number($("#employee-id").value) || null);
        $("#employee-plants").innerHTML = state.data.plants.map((plant) =>
            `<label class="plant-choice"><input type="checkbox" name="employee-plants" value="${plant.id}"><span>${escapeHtml(plant.name)}</span></label>`
        ).join("");
    }

    function openEmployeeModal(employeeId = null) {
        const employee = employeeId ? byId(state.data.employees, Number(employeeId)) : null;
        $("#employee-form").reset();
        $("#employee-id").value = employee?.id || "";
        $("#employee-modal-title").textContent = employee ? "Mitarbeiter bearbeiten" : "Mitarbeiter anlegen";
        populateEmployeeModalOptions();
        $("#employee-pin").required = !employee;
        if (employee) {
            $("#employee-firstname").value = employee.firstname;
            $("#employee-lastname").value = employee.lastname;
            $("#employee-position").value = employee.positionId;
            $("#employee-role").value = employee.role;
            $("#employee-days").value = entitlementFor(employee);
            $("#employee-pin").value = employee.pin;
            populateRepresentativeSelect($("#employee-representative"), employee.id, employee.representativeId);
            $$('input[name="employee-plants"]', $("#employee-plants")).forEach((input) => {
                input.checked = (employee.plantIds || []).includes(input.value);
            });
        } else {
            $("#employee-days").value = state.data.settings.defaultDays;
        }
        $("#employee-modal").showModal();
    }

    function submitEmployee(event) {
        event.preventDefault();
        const id = Number($("#employee-id").value);
        const existing = byId(state.data.employees, id);
        const values = {
            firstname: $("#employee-firstname").value.trim(),
            lastname: $("#employee-lastname").value.trim(),
            positionId: $("#employee-position").value,
            role: $("#employee-role").value,
            pin: $("#employee-pin").value.trim(),
            plantIds: $$('input[name="employee-plants"]:checked', $("#employee-plants")).map((input) => input.value),
            representativeId: Number($("#employee-representative").value) || null,
            entitlement: Number($("#employee-days").value)
        };
        if (!/^\d{4}$/.test(values.pin)) {
            showToast("Die Demo-PIN muss aus genau vier Ziffern bestehen.", "warning");
            return;
        }
        if (values.representativeId === id) {
            showToast("Eine Person kann nicht ihre eigene Vertretung sein.", "warning");
            return;
        }
        if (existing) {
            existing.firstname = values.firstname;
            existing.lastname = values.lastname;
            existing.positionId = values.positionId;
            existing.role = values.role;
            existing.pin = values.pin;
            existing.plantIds = values.plantIds;
            existing.representativeId = values.representativeId;
            existing.entitlement[String(state.data.settings.year)] = values.entitlement;
        } else {
            state.data.employees.push({
                id: Math.max(...state.data.employees.map((employee) => employee.id), 0) + 1,
                firstname: values.firstname,
                lastname: values.lastname,
                pin: values.pin,
                positionId: values.positionId,
                role: values.role,
                plantIds: values.plantIds,
                entitlement: { [String(state.data.settings.year)]: values.entitlement },
                representativeId: values.representativeId,
                active: true
            });
        }
        saveData();
        $("#employee-modal").close();
        renderApp();
        showView("admin");
        showToast(existing ? "Mitarbeiterdaten aktualisiert." : "Mitarbeiter angelegt.", "success");
    }

    function toggleEmployeeActive(employeeId) {
        const employee = byId(state.data.employees, employeeId);
        if (!employee || employee.id === state.currentUserId) return;
        employee.active = !employee.active;
        saveData();
        renderAdmin();
        renderCalendar();
        showToast(`${employeeName(employee)} ${employee.active ? "aktiviert" : "deaktiviert"}.`, "success");
    }

    function addPosition() {
        const name = window.prompt("Bezeichnung der neuen Position:");
        if (!name?.trim()) return;
        const maxRaw = window.prompt("Wie viele Mitarbeitende dürfen gleichzeitig abwesend sein?", "1");
        const maxAway = Number.parseInt(maxRaw || "1", 10);
        const slug = `${name.toLocaleLowerCase("de-DE").replace(/[^a-z0-9äöüß]+/g, "-")}-${Date.now().toString().slice(-4)}`;
        state.data.positions.push({
            id: slug,
            name: name.trim(),
            maxAway: Number.isFinite(maxAway) ? Math.max(0, maxAway) : 1,
            color: "#22d3ee"
        });
        saveData();
        renderAdmin();
        populateFilterOptions();
        showToast(`Position ${name.trim()} hinzugefügt.`, "success");
    }

    function addPlant() {
        const name = window.prompt("Bezeichnung der neuen Anlage:");
        if (!name?.trim()) return;
        const color = window.prompt("Farbe als Hex-Code, z. B. #22d3ee:", "#22d3ee") || "#22d3ee";
        if (!/^#[0-9a-f]{6}$/i.test(color)) {
            showToast("Bitte eine gültige Farbe im Format #RRGGBB angeben.", "warning");
            return;
        }
        state.data.plants.push({
            id: `${name.toLocaleLowerCase("de-DE").replace(/[^a-z0-9äöüß]+/g, "-")}-${Date.now().toString().slice(-4)}`,
            name: name.trim(),
            color
        });
        saveData();
        populateFilterOptions();
        renderPlantAdminCards();
        showToast(`Anlage ${name.trim()} hinzugefügt.`, "success");
    }

    function saveSettings() {
        state.data.settings.defaultDays = Number($("#setting-default-days").value);
        state.data.settings.reminderDays = Number($("#setting-reminder-days").value);
        state.data.settings.excludeWeekends = $("#setting-weekends").checked;
        state.data.settings.company = $("#setting-company").value.trim();
        state.data.settings.address = $("#setting-address").value.trim();
        state.data.settings.loginSubtitle = $("#setting-login-subtitle").value.trim();
        state.data.settings.loginDescription = $("#setting-login-description").value.trim();
        const newYear = Number($("#setting-year").value);
        if (newYear >= 2020 && newYear <= 2100) {
            state.data.settings.year = newYear;
            state.calendarYear = newYear;
        }
        saveData();
        renderLoginCopy();
        renderApp();
        showView("admin");
        showToast("Einstellungen gespeichert.", "success");
    }

    function changePin(event) {
        event.preventDefault();
        const first = $("#new-pin").value.trim();
        const second = $("#repeat-pin").value.trim();
        if (!/^\d{4}$/.test(first) || first !== second) {
            $("#pin-error").textContent = "Beide Eingaben müssen dieselbe vierstellige PIN enthalten.";
            $("#pin-error").hidden = false;
            return;
        }
        const user = getCurrentUser();
        user.pin = first;
        saveData();
        $("#pin-modal").close();
        showToast("PIN in der Demo geändert.", "success");
    }

    function resetDemo() {
        if (!window.confirm("Alle Demo-Änderungen verwerfen und die ursprünglichen Beispieldaten wiederherstellen?")) return;
        state.data = makeSeedData();
        saveData();
        state.reminderDismissed = false;
        renderLoginCopy();
        renderApp();
        showView("dashboard");
        $("#user-menu").hidden = true;
        showToast("Demodaten wurden zurückgesetzt.", "success");
    }

    function updateLoginCalendarArt() {
        const now = new Date();
        $("#calendar-art-month").textContent = now
            .toLocaleDateString("de-DE", { month: "short" })
            .replace(".", "")
            .toLocaleUpperCase("de-DE");
        $("#calendar-art-day").textContent = String(now.getDate()).padStart(2, "0");

        const nextDay = new Date(now);
        nextDay.setHours(24, 0, 1, 0);
        window.setTimeout(updateLoginCalendarArt, nextDay.getTime() - now.getTime());
    }

    function renderLoginCopy() {
        const subtitle = state.data.settings.loginSubtitle?.trim() || "";
        const description = state.data.settings.loginDescription?.trim() || "";
        $("#login-brand-subtitle").textContent = subtitle;
        $("#login-brand-subtitle").hidden = !subtitle;
        $("#login-description").textContent = description;
        $("#login-description").hidden = !description;
    }

    function init() {
        state.data = ensurePlantData(loadData());
        renderLoginCopy();
        updateLoginCalendarArt();
        setupStaticEvents();
        $("[data-view]").classList.add("active");
        $("#calendar-year").textContent = state.data.settings.year;
        populateFilterOptions();
    }

    init();
}());
