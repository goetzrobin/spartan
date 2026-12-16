import type { Tree } from '@nx/devkit';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import { applyEdits, type Edit, type MigrationFinding } from '../utils/overlay-migration';
import { componentOf } from '../utils/rewrite-files';
import { lineOf, scanTemplateTags, type TemplateAttribute } from '../utils/template-tags';
import { templateTextOf } from '../utils/template-text';
import { type Primitive, visitDialogFiles } from './dialog-role';

/** The map row this health check reads. */
export const DIALOG_REF_ROW = 'root-ref';

const SKIP_REASON =
	'Runs once @spartan-ng/brain is 2.0 or later, or on files that import dialog-next or alert-dialog-next: ' +
	'the 1.x dialog has open and close itself.';

/** The 1.x names that a reference can have, each with the 2.0 directive that has the api. */
const EXPORTS: ReadonlyMap<string, { primitive: Primitive; directive: string }> = new Map([
	['hlmDialog', { primitive: 'dialog', directive: 'brnDialog' }],
	['brnDialog', { primitive: 'dialog', directive: 'brnDialog' }],
	['hlmAlertDialog', { primitive: 'alert-dialog', directive: 'brnAlertDialog' }],
	['brnAlertDialog', { primitive: 'alert-dialog', directive: 'brnAlertDialog' }],
]);
/** The 1.x components: a reference without a value is their instance. On a directive it is the element. */
const COMPONENTS: ReadonlyMap<string, string> = new Map([
	['hlm-dialog', 'hlmDialog'],
	['hlm-alert-dialog', 'hlmAlertDialog'],
]);

const escaped = (name: string) => name.replace(/\$/g, '\\$&');

/** Every place that names the reference, without the reference itself. */
function mentionsOf(template: string, name: string, { start, end }: TemplateAttribute): number[] {
	return Array.from(
		template.matchAll(new RegExp(`(?<![\\w$.-])${escaped(name)}(?![\\w$-])`, 'g')),
		({ index }) => index,
	).filter((index) => index < start || index >= end);
}

/** Lists the references to a dialog root that call the 1.x `open` or `close`. `code` is the class of the template. */
export function findDialogRefs(
	file: string,
	text: string,
	code: string | null,
	primitives: readonly Primitive[],
): MigrationFinding[] {
	const template = templateTextOf(file, text);
	return scanTemplateTags(template).flatMap((tag) =>
		tag.attributes.flatMap((attribute): MigrationFinding[] => {
			if (attribute.kind !== 'ref') return [];
			const { name, value, raw, start, end } = attribute;
			const target = EXPORTS.get(value ?? COMPONENTS.get(tag.name) ?? '');
			if (target === undefined || !primitives.includes(target.primitive)) return [];

			const mentions = mentionsOf(template, name, attribute);
			const isCall = (index: number) => /^\.(?:open|close)\(/.test(template.slice(index + name.length));
			if (!mentions.some(isCall)) return [];

			const isPlain = (index: number) => /^\.(?:open|close)\(\s*\)/.test(template.slice(index + name.length));
			const isReadInClass = code === null || new RegExp(`(['"\`])${escaped(name)}\\1`).test(code);
			const finding = { row: DIALOG_REF_ROW, line: lineOf(text, start), found: raw };
			if (isReadInClass || !mentions.every(isPlain)) return [finding];

			const edits: Edit[] = mentions.map((index) => ({
				start: index + name.length,
				end: index + name.length,
				text: '.api',
			}));
			return [{ ...finding, edits: [{ start, end, text: `#${name}="${target.directive}"` }, ...edits] }];
		}),
	);
}

function visitDialogRefs(tree: Tree, visit: (file: string, contents: string, findings: MigrationFinding[]) => void) {
	return visitDialogFiles(tree, (file, contents, primitives) => {
		visit(file, contents, findDialogRefs(file, contents, componentOf(tree, file), primitives));
	});
}

export const dialogRefHealthcheck: Healthcheck = {
	name: 'Dialog references',
	detect(tree, failure, skip) {
		const applies = visitDialogRefs(tree, (file, _, findings) => {
			for (const { line, found, edits } of findings) {
				if (edits === undefined) {
					failure(
						`${file}:${line} ${found}: a reference to a 2.0 dialog root has no open and close of its own. They are on the api of the brain directive. Fix: write \`="brnDialog"\` after the reference, or \`="brnAlertDialog"\` for an alert dialog, and call \`api.open()\` and \`api.close()\` on it [${DIALOG_REF_ROW}].`,
						HealthcheckSeverity.Error,
						false,
					);
				} else {
					failure(
						`${file}:${line} ${found}: a reference to a 2.0 dialog root has no open and close of its own. They are on the api of the brain directive. Fix: accept the fix that \`nx g @spartan-ng/cli:healthcheck\` offers [${DIALOG_REF_ROW}].`,
						HealthcheckSeverity.Error,
						true,
					);
				}
			}
		});
		if (!applies) skip(SKIP_REASON);
	},
	fix(tree: Tree) {
		visitDialogRefs(tree, (file, contents, findings) => {
			const fixed = applyEdits(contents, findings);
			if (fixed !== contents) tree.write(file, fixed);
		});
		return true;
	},
	prompt: 'Would you like to call open and close on the api of the dialog references?',
};
