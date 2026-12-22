import migrateBrnSelectGenerator, {
	BRAIN_SELECT_IMPORT,
	convertSelect,
	needsPerson,
	selectFilesOf1x,
	selectTargetOf,
	usesBrainSelectParts,
} from '../../migrate-brn-select/generator';
import { HealthcheckSeverity, type Healthcheck } from '../healthchecks';

/** What changes without an error with the select of 2.0. The first finding of a run says it, for all of them. */
const SILENT_CHANGES = `
  Then read this for every select. The trigger shows the value and never the text of an item. Where they differ, set \`[items]\` to { value: 'Label' }, or \`itemToStringLabel\` where the values are objects.
  A one-way \`[value]\` or a plain \`value="a"\` keeps the select at that value. Use \`defaultValue\` for a start value, or write each \`(valueChange)\` back. Clear a value with null, not with undefined, and a multiple select with [].
  An open select covers its trigger and blocks the page. For the place of 1.x set \`[alignItemWithTrigger]="false"\`, \`align="start"\` and \`[sideOffset]="6"\`. For a page that stays usable set \`[modal]="false"\` and \`[alignItemWithTrigger]="false"\`.
  \`<hlm-select>\` is no block any more: add \`class="block"\` where the layout needs it.
  A style, a test or an \`<ng-content select>\` that names \`hlm-select-trigger\` finds nothing now: use \`[hlmSelectTrigger]\`.
  Every component with a select needs \`HlmSelectImports\`, or each part its template has now: \`HlmSelectTriggerIcon\`, \`HlmSelectPortal\` and \`HlmSelectGroup\` may be new. Without the portal the select opens nothing.
  2.0 has no \`<hlm-select-placeholder>\`: remove it and put its text in \`placeholder\` on the \`<hlm-select-value>\`. One with markup goes into the content of \`<hlm-select-value #selected="hlmSelectValue">\`, in the \`@else\` of \`@if (selected.value() !== null)\`, or of a test for an empty list in a multiple select. Nor has it \`<hlm-select-values-content>\`: use a \`<span class="flex gap-2">\`.
  These compile and do nothing now: \`state="open"\`, \`closeOnOutsidePointerEvents="false"\`, \`(stateChanged)\` and \`(closed)\`. The page "Migrating to 2.0" of the docs has all changes of the select.`;

export const brnSelectHealthcheck: Healthcheck = {
	name: 'Brain Select',
	async detect(tree, failure, _, { importAlias }) {
		const target = selectTargetOf(tree);
		const keepsBrain = usesBrainSelectParts(tree, target);
		let isExplained = false;
		for (const file of selectFilesOf1x(tree, target)) {
			const contents = tree.read(file, 'utf-8') ?? '';
			if (target.hasHelmOf2) {
				const isLeft = needsPerson(file, contents, target);
				if (!isLeft && convertSelect(file, contents, target) === contents) continue;
				const changes = isExplained ? '' : SILENT_CHANGES;
				isExplained = true;
				if (isLeft) {
					failure(
						`${file}: a template has a select of 1.x that needs a decision. The trigger of 2.0 is a button, and it does not take all that the one of 1.x took. Fix: write \`<button hlmSelectTrigger>\` with \`<hlm-select-trigger-icon />\` last in it, by hand.\n  Or change only what is named below and run the healthcheck again. That does not help where \`open\` is right already.\n  Look for one of these on the trigger: \`forceInvalid\`, which moves to \`<hlm-select>\`; \`disabled\`, which did nothing in 1.x; \`id\` beside \`buttonId\`; a \`#reference\`, which gives the button now; a \`[class]\` that is or may be a list, an object or false, also from a name, a call or \`&&\`; an \`<ng-icon hlm>\` in it.\n  Or on the select: \`open\`, which needs \`(openChange)\` or becomes \`defaultOpen\`, and is right already where it has it; \`(openedChange)\`, which is \`(openChange)\` now; \`closeDelay\`, which is gone; \`hlmSelectValueTemplate\`, \`hlmSelectValues\`, \`brnSelectValueTemplate\` or \`brnSelectValues\`, which compile and show nothing now: write the content into \`<hlm-select-value #selected="hlmSelectValue">\` and read \`selected.value()\` there, in an \`@if\` with the placeholder in its \`@else\`, because it shows also while the value is null or an empty list; \`hlmSelectValue\` as an attribute, which shows nothing now: write \`<hlm-select-value />\` in its place; \`hlmSelectValuesContent\` as an attribute, which has no style now: write \`class="flex gap-2"\` in its place; \`hlmSelectPlaceholder\` or \`brnSelectPlaceholder\` as an attribute, which stays beside the value now: remove the element and put its text in \`placeholder\` on the \`<hlm-select-value>\`, or one with markup into the content of the value, in the \`@else\` of \`@if (selected.value() !== null)\`, or of a test for an empty list in a multiple select; a label outside a \`<hlm-select-group>\`; a \`<brn-select-value>\` of 1.x; a content with \`*ngIf\` or the like; a select in a select; a \`placeholder\` on the select without a \`<hlm-select-value>\` in it, or with one that has a \`placeholder\` already: keep one, on the value, and add a \`<hlm-select-value>\` where there is none; an attribute without a space before it.${changes}`,
						HealthcheckSeverity.Error,
						false,
					);
					continue;
				}
				failure(
					`${file}: a template has the select of 1.x. The trigger of 2.0 is a button, and the select behaves as in Base UI. Fix: accept the fix that \`nx g @spartan-ng/cli:healthcheck\` offers.${changes}`,
					HealthcheckSeverity.Error,
					true,
				);
				continue;
			}
			if (needsPerson(file, contents, target)) {
				failure(
					`${file}: a template has a 1.x select that no script converts. It binds what the helm select does not have, or its parts do not stand in this template as the script expects them. Fix: write \`<hlm-select>\` or \`${target.isOn2 ? '<hlm-select multiple>' : '<hlm-select-multiple>'}\` with a \`<hlm-select-content *hlmSelectPortal>\` by hand.`,
					HealthcheckSeverity.Error,
					false,
				);
				continue;
			}
			const isChanged = convertSelect(file, contents, target) !== contents;
			if (!isChanged && !BRAIN_SELECT_IMPORT.test(contents)) continue;
			if (!isChanged || keepsBrain(file)) {
				failure(
					`${file}: the select package (@spartan-ng/brain/select) is deprecated. The select now lives in the helm library ${importAlias}/select. Fix: import from \`${importAlias}/select\`, and move what it uses of the brain select by hand.`,
					HealthcheckSeverity.Error,
					false,
				);
				continue;
			}
			failure(
				`${file}: the select package (@spartan-ng/brain/select) is deprecated. The select now lives in the helm library ${importAlias}/select. Fix: import from \`${importAlias}/select\`, or accept the fix that \`nx g @spartan-ng/cli:healthcheck\` offers.\n  The trigger now shows the value of the selected option, and not the text of the option. Set \`itemToString\` on the select where the two differ.`,
				HealthcheckSeverity.Error,
				true,
			);
		}
	},
	fix: async (tree) => {
		await migrateBrnSelectGenerator(tree, { skipFormat: true });
		return true;
	},
	prompt:
		'Would you like to migrate @spartan-ng/brain/select imports and selectors? Regenerate the helm select package.',
};
