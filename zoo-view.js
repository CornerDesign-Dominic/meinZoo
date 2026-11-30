export const climateGroups = { forest: 'Wald', dry: 'Wüste', savanna: 'Savanne' };
export const escapeText = value => String(value).replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
