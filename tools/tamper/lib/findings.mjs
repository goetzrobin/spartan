/** Whitespace collapsed and trimmed: what an approval names for a line. */
export const normalize = (text) => text.replace(/\s+/g, ' ').trim();

/**
 * One finding: `kind`, the `file` and `line` it is at (line 0 when it has none), the `text` that shows
 * it, a `detail` (the pattern, rule or flag) and the `fingerprint` an approval has to name.
 */
export function finding(kind, file, line, text, detail, fingerprint = normalize(text)) {
	return { kind, file, line: line ?? 0, text: normalize(text), detail, fingerprint };
}

export const TAMPER_DIR = 'tools/tamper/';
export const APPROVALS = 'tools/tamper/approvals.json';
export const SINCE = 'tools/tamper/since';

export const CODE = /\.(?:[cm]?[jt]sx?|html)$/;
export const TEST_FILE = /(?:\.(?:spec|test|e2e-spec)\.[cm]?[jt]sx?$|(?:^|\/)__tests__\/|^apps\/ui-e2e\/src\/)/;
export const TEST_CONFIG =
	/(?:^|\/)(?:playwright|vitest|vite)(?:\.[\w-]+)*\.config\.[cm]?[jt]s$|(?:^|\/)vitest\.workspace\.[cm]?[jt]s$/;

/** Files the other detectors leave alone: the tool itself is judged as a protected file instead. */
export const ownFile = (file) => file.startsWith(TAMPER_DIR);
