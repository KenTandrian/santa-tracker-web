/**
 * Build-time i18n message lookup. Must be called as a static tagged template
 * with no interpolations (e.g. _msg`tracker_track`), because release.js
 * replaces TaggedTemplateExpression nodes and strips the __magic import.
 */
export function _msg(strings: TemplateStringsArray): string;

/**
 * Build-time static asset path helper (e.g. _static`img/sleigh`).
 */
export function _static(strings: TemplateStringsArray): string;
