
// ui.js - DOM rendering helpers and small utilities
export function formatDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('pt-BR');
}

export function getProfileName(profile) {
    const profiles = { admin: 'Administrador', manager: 'Gerente', operator: 'Operador', viewer: 'Visualizador' };
    return profiles[profile] || profile;
}

export function getFormName(form) {
    const forms = { comprimido: 'Comprimido', capsula: 'Cápsula', liquido: 'Líquido', creme: 'Creme', injetavel: 'Injetável' };
    return forms[form] || form;
}

export function getStockStatusBadge(status) {
    const badges = { normal: 'badge-success', low: 'badge-warning', expiring: 'badge-danger' };
    return badges[status] || 'badge-success';
}

export function getStockStatusName(status) {
    const names = { normal: 'Normal', low: 'Estoque Baixo', expiring: 'Próximo do Vencimento' };
    return names[status] || status;
}

export function getTrackingStatusBadge(status) {
    const badges = { in_transit: 'badge-warning', delivered: 'badge-success', problem: 'badge-danger' };
    return badges[status] || 'badge-success';
}

export function getTrackingStatusName(status) {
    const names = { in_transit: 'Em Trânsito', delivered: 'Entregue', problem: 'Com Problema' };
    return names[status] || status;
}
