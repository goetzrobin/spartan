import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import { skipReason, visitMigratable } from '../utils/overlay-migration';
import { lineOf, scanTemplateTags, type TemplateTag } from '../utils/template-tags';

const MENTIONS = /sheet|dialog|hlm-tabs|hlmTabs|brnTabs|select-multiple|selectMultiple/i;
const MODAL = /^(?:hlm|brn)-(?:sheet|dialog|alert-dialog)$|^(?:hlm|brn)(?:Sheet|Dialog|AlertDialog)$/;
const TRIGGER_FOR = /^(?:hlm|brn)(Sheet|Dialog|AlertDialog)TriggerFor$/;
const TABS = ['hlm-tabs', 'hlmTabs'];
const MULTIPLE = ['hlm-select-multiple', 'hlmSelectMultiple', 'brn-select-multiple', 'brnSelectMultiple'];

interface RemovedName {
	line: number;
	found: string;
	what: string;
	why: string;
	step: string;
	/** The map and the row that has the change, or null for the select, whose map has none yet. */
	row: string | null;
}

const modalMap = ({ name, attributes }: TemplateTag) =>
	`${[name, ...attributes.map((attribute) => attribute.name)].some((part) => /^(?:hlm|brn)-?sheet$/i.test(part)) ? 'sheet' : 'dialog'}-1x:root-state`;

/** Lists what 1.x templates and code have that 2.0 has under another name, and that no other health check reports. */
export function findRemovedNames(text: string): RemovedName[] {
	const findings: RemovedName[] = [];
	const add = (offset: number, found: string, what: string, why: string, step: string, row: string | null) =>
		findings.push({ line: lineOf(text, offset), found, what, why, step, row });

	for (const tag of scanTemplateTags(text)) {
		const is = (test: (name: string) => boolean) => test(tag.name) || tag.attributes.some(({ name }) => test(name));
		if (MULTIPLE.includes(tag.name)) {
			const step = 'write `<hlm-select multiple>` and rename the closing tag';
			add(
				tag.start,
				`<${tag.name}>`,
				'was removed in 2.0',
				'The select has a multiple input, as in Base UI',
				step,
				null,
			);
		}
		for (const { name, kind, raw, start } of tag.attributes) {
			if (kind === 'ref' || kind === 'star') continue;
			const trigger = TRIGGER_FOR.exec(name);
			if (trigger !== null) {
				const create = `createBrn${trigger[1]}Handle()`;
				const why = 'A trigger outside its popup connects through a handle, as in Base UI';
				const step = `create a handle with \`${create}\`, and bind \`[handle]\` on the trigger and on the root`;
				const map = trigger[1] === 'Sheet' ? 'sheet' : 'dialog';
				add(start, raw, 'was removed in 2.0', why, step, `${map}-1x:trigger-for`);
			}
			if (MULTIPLE.includes(name)) {
				const why = 'The select has a multiple input, as in Base UI';
				add(start, raw, 'was removed in 2.0', why, 'write `hlmSelect multiple` on the element', null);
			}
			if (name === 'state' && is((candidate) => MODAL.test(candidate))) {
				const why = 'open takes a boolean where state took open or closed, and the parent is its only writer';
				add(
					start,
					raw,
					'became open in 2.0',
					why,
					'bind `[open]`, and write the new value back in `(openChange)`',
					modalMap(tag),
				);
			}
			if ((name === 'tab' || name === 'tabChange') && is((candidate) => TABS.includes(candidate))) {
				const to = name === 'tab' ? 'value' : 'valueChange';
				const why =
					'A bound value is controlled, so the tab changes only when the value does. defaultValue is the start value';
				add(
					start,
					raw,
					`became ${to} in 2.0`,
					why,
					`write \`${to}\`, or \`defaultValue\` where the parent does not follow the tab`,
					'tabs-1x:value-controlled',
				);
			}
		}
	}
	for (const call of text.matchAll(/(?<![\w$])injectBrnDialogContext\s*(?:<[^()]*>)?\s*\(\s*(?=[^\s)])/g)) {
		const why = 'It throws outside a dialog that has a context';
		const step =
			'write `inject(BRN_DIALOG_CONTEXT, { optional: true })` where the context can be missing, and remove the options elsewhere';
		add(call.index, 'injectBrnDialogContext', 'takes no options in 2.0', why, step, 'dialog-1x:context-options');
	}
	return findings;
}

export const removedNames2Healthcheck: Healthcheck = {
	name: 'Names 2.0 does not have',
	detect(tree, failure, skip) {
		const reason = skipReason(tree);
		if (reason) return skip(reason);

		visitMigratable(tree, MENTIONS, (file, contents) => {
			for (const { line, found, what, why, step, row } of findRemovedNames(contents)) {
				failure(
					`${file}:${line} ${found} ${what}. ${why}. Fix: ${step}${row === null ? '' : ` [${row}]`}.`,
					HealthcheckSeverity.Error,
					false,
				);
			}
		});
	},
};
