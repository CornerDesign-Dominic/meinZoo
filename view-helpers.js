import { chromeIcon } from './zoo-view.js';

const icons = {
  zoo: '<path d="M3 20h18M5 20v-8l7-7 7 7v8M9 20v-6h6v6"/>',
  office: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3m-12 5h18m-9 0v3"/>',
  wiki: '<path d="M12 6v15m0-15c-2-2-6-3-9-2v14c3-1 7 0 9 3 2-3 6-4 9-3V4c-3-1-7 0-9 2Z"/>',
  coin: '<circle cx="12" cy="12" r="8"/><path d="M12 8v8"/>',
  token: '<path d="m12 3 8 5v8l-8 5-8-5V8zM12 9v6m-3-3h6"/>',
  star: '<path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z"/>',
  guests: '<circle cx="9" cy="7" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2m1-16a3 3 0 0 1 0 6m3 10v-2a6 6 0 0 0-2-4"/>',
  tools: '<path d="m14 6 4 4m-7-2 5-5 5 5-5 5m-3-3-8 9a2 2 0 0 1-3-3l8-8"/>',
  lab: '<path d="M9 3h6m-5 0v7l-5 8c-.7 1 .1 3 1.5 3h11c1.4 0 2.2-2 1.5-3l-5-8V3M8 14h8m-5 3h.01m3 1h.01"/>',
};
export const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + icons[name] + '</svg>';
const units = { coin: 'Zoogeld', token: 'Tiermünzen' };
export const money = (value, type = 'coin', illustrated = false) => '<span class="currency ' + type + '">' +
  (illustrated ? chromeIcon(type) : icon(type)) + (typeof value === 'number' ? format.format(value) : value) +
  (units[type] ? '<span class="sr-only"> ' + (type === 'token' && value === 1 ? 'Tiermünze' : units[type]) + '</span>' : '') + '</span>';
export function rows(entries) {
  return entries.map(([label, value]) => '<div><dt>' + label + '</dt><dd>' + value + '</dd></div>').join('');
}

export function woodPanel(title, content, { heading = 'h2', detail = '', bodyClass = '' } = {}) {
  return '<section class="wood-panel"><div class="wood-panel-heading"><' + heading + '>' + title + '</' + heading + '>' +
    detail + '</div><div class="wood-panel-body' + (bodyClass ? ' ' + bodyClass : '') + '">' + content + '</div></section>';
}

export function gold(value) {return money(Math.round(value*100)/100,'coin',true);}
export const recordNumber = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 });
const lengthFormat = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const formatBodyLength = cm => cm == null ? 'Im Wachstum' : lengthFormat.format(cm) + ' cm';
export const decimalAge = lengthFormat;
export const format = new Intl.NumberFormat('de-DE');
