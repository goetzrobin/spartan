import migrateBrnSelectGenerator, {
	BRAIN_SELECT_IMPORT,
	convertSelect,
	needsPerson,
	selectFilesOf1x,
	usesBrainSelectParts,
} from '../../migrate-brn-select/generator';
import { HealthcheckSeverity, type Healthcheck } from '../healthchecks';
import { mayBeOn2 } from '../utils/code-of-1x';

export const brnSelectHealthcheck: Healthcheck = {
	name: 'Brain Select',
	async detect(tree, failure, _, { importAlias }) {
		const keepsBrain = usesBrainSelectParts(tree);
		const isOn2 = mayBeOn2(tree);
		for (const file of selectFilesOf1x(tree)) {
			const contents = tree.read(file, 'utf-8') ?? '';
			if (needsPerson(file, contents, isOn2)) {
				failure(
					`${file}: a template has a 1.x select that no script converts. It binds what the helm select does not have, or its parts do not stand in this template as the script expects them. Fix: write \`<hlm-select>\` or \`${isOn2 ? '<hlm-select multiple>' : '<hlm-select-multiple>'}\` with a \`<hlm-select-content *hlmSelectPortal>\` by hand.`,
					HealthcheckSeverity.Error,
					false,
				);
				continue;
			}
			const isChanged = convertSelect(file, contents, isOn2) !== contents;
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
