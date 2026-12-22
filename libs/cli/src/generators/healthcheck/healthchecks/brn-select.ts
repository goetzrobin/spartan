import migrateBrnSelectGenerator, {
	BRAIN_SELECT_IMPORT,
	convertSelect,
	needsPerson,
	selectFilesOf1x,
	selectTargetOf,
	usesBrainSelectParts,
} from '../../migrate-brn-select/generator';
import { HealthcheckSeverity, type Healthcheck } from '../healthchecks';

export const brnSelectHealthcheck: Healthcheck = {
	name: 'Brain Select',
	async detect(tree, failure, _, { importAlias }) {
		const keepsBrain = usesBrainSelectParts(tree);
		const target = selectTargetOf(tree);
		for (const file of selectFilesOf1x(tree)) {
			const contents = tree.read(file, 'utf-8') ?? '';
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
			if (target.hasHelmOf2) {
				failure(
					`${file}: a template has the select of 1.x. The trigger of 2.0 is a button, and the select behaves as in Base UI. Fix: accept the fix that \`nx g @spartan-ng/cli:healthcheck\` offers, and read the lines below.\n  The trigger shows the value and never the text of an item. Where they differ, set \`[items]\` to { value: 'Label' }, or \`itemToStringLabel\` where the values are objects.\n  A one-way \`[value]\` keeps the select at that value. Use \`defaultValue\` for a start value, or write each \`(valueChange)\` back.\n  An open select covers its trigger and blocks the page. For the place of 1.x set \`[alignItemWithTrigger]="false"\`, \`align="start"\` and \`[sideOffset]="6"\`, and \`[modal]="false"\` for a page that stays usable.\n  A component that imports single parts also needs \`HlmSelectTriggerIcon\`.`,
					HealthcheckSeverity.Error,
					true,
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
