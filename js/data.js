// data.js - responsible for generating dynamic initial data and persistence
export function getRandomDateWithinDays(daysAgo = 0) {
    const now = new Date();
    const past = new Date(now);
    past.setDate(now.getDate() - Math.floor(Math.random() * (daysAgo + 1)));
    return past.toISOString().split('T')[0];
}

export function generateLotDates(count = 4) {
    const today = new Date();
    const lotDates = [];
    for (let i = 0; i < count; i++) {
        const manufacture = new Date();
        // 3 a 6 meses atrás
        const monthsBack = 3 + Math.floor(Math.random() * 4);
        manufacture.setMonth(today.getMonth() - monthsBack);
        if (manufacture > today) manufacture.setMonth(manufacture.getMonth() - 1);

        const expiry = new Date(manufacture);
        expiry.setFullYear(manufacture.getFullYear() + 1);

        lotDates.push({
            manufacture: manufacture.toISOString().split('T')[0],
            expiry: expiry.toISOString().split('T')[0]
        });
    }
    return lotDates;
}

function buildInitialData() {
    const lotDates = generateLotDates(4);

    return {
        users: [
            { id: 1, name: "Carlos Augusto", email: "kgkzcarlos@estudante.unisa.br", profile: "admin", status: "active" },
            { id: 2, name: "Carolina Lopes", email: "h-carolina2z@estudante.unisa.br", profile: "manager", status: "active" },
            { id: 3, name: "Edson Freire", email: "k-edson3@estudante.unisa.br", profile: "operator", status: "active" },
            { id: 4, name: "Erik Silva", email: "xerik@estudante.unisa.br", profile: "operator", status: "active" },
            { id: 5, name: "Jonathas Santos", email: "fjonathas@estudante.unisa.br", profile: "operator", status: "active" }
        ],
        medicines: [
            { id: 1, name: "Paracetamol 500mg", active: "Paracetamol", manufacturer: "MedFarma", form: "comprimido" },
            { id: 2, name: "Amoxicilina 250mg", active: "Amoxicilina", manufacturer: "BioLab", form: "capsula" },
            { id: 3, name: "Dipirona 500mg/mL", active: "Dipirona", manufacturer: "FarmaPlus", form: "liquido" }
        ],
        lots: [
            // Lotes normais gerados automaticamente
            { id: 1, medicineId: 1, number: "LOT001", manufacture: lotDates[0].manufacture, expiry: lotDates[0].expiry, status: "active" },
            { id: 2, medicineId: 2, number: "LOT002", manufacture: lotDates[1].manufacture, expiry: lotDates[1].expiry, status: "active" },
            { id: 3, medicineId: 3, number: "LOT003", manufacture: lotDates[2].manufacture, expiry: lotDates[2].expiry, status: "active" },

            // LOT004 — agora realmente próximo de vencer
            {
                id: 4,
                medicineId: 1,
                number: "LOT004",
                manufacture: lotDates[3].manufacture,
                expiry: "2025-12-06",   // <<<<<< DATA AJUSTADA PARA ESTAR A 20 DIAS
                status: "expiring"
            }
        ],
        stock: [
            { id: 1, lotId: 1, quantity: 150, location: "Prateleira A1", rfid: "RFID001", status: "normal" },
            { id: 2, lotId: 2, quantity: 80, location: "Prateleira B2", rfid: "RFID002", status: "low" },
            { id: 3, lotId: 3, quantity: 200, location: "Prateleira C3", rfid: "RFID003", status: "normal" },
            { id: 4, lotId: 4, quantity: 30, location: "Prateleira A2", rfid: "RFID004", status: "expiring" }
        ],
        tracking: [
            { id: 1, rfid: "RFID005", medicineId: 1, destination: "Farmácia Central", status: "in_transit", lastUpdate: getRandomDateWithinDays(10) + " 14:30" },
            { id: 2, rfid: "RFID006", medicineId: 2, destination: "Posto de Saúde Norte", status: "delivered", lastUpdate: getRandomDateWithinDays(20) + " 09:15" },
            { id: 3, rfid: "RFID007", medicineId: 3, destination: "Farmácia Oeste", status: "problem", lastUpdate: getRandomDateWithinDays(5) + " 10:45" }
        ],
        reports: [
            { id: 1, date: getRandomDateWithinDays(25), medicineId: 1, lotId: 1, compliance: "conforme", responsible: "João Silva", status: "approved" },
            { id: 2, date: getRandomDateWithinDays(20), medicineId: 2, lotId: 2, compliance: "conforme", responsible: "Maria Santos", status: "approved" },
            { id: 3, date: getRandomDateWithinDays(10), medicineId: 3, lotId: 3, compliance: "não conforme", responsible: "João Silva", status: "pending" }
        ]
    };
}

const STORAGE_KEY = "pharmagest-data";

export function initializeData() {
    if (!localStorage.getItem(STORAGE_KEY)) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(buildInitialData()));
    }
}

export function getData() {
    return JSON.parse(localStorage.getItem(STORAGE_KEY));
}

export function saveData(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}
