import migrateBrnSelectGenerator, {
	BRAIN_SELECT_IMPORT,
	convertSelect,
	selectFilesOf1x,
	usesBrainSelectParts,
} from '../../migrate-brn-select/generator';
import { HealthcheckSeverity, type Healthcheck } from '../healthchecks';

export const brnSelectHealthcheck: Healthcheck = {
	name: 'Brain Select',
	async detect(tree, failure, _, { importAlias }) {
		const keepsBrain = usesBrainSelectParts(tree);
		for (const file of selectFilesOf1x(tree)) {
			const contents = tree.read(file, 'utf-8') ?? '';
			const isChanged = convertSelect(file, contents) !== contents;
			if (!isChanged && !BRAIN_SELECT_IMPORT.test(contents) && !contents.includes('<brn-select')) continue;
			const canFix = isChanged && !keepsBrain(file);
			failure(
				`${file}: the select package (@spartan-ng/brain/select) is deprecated. The select now lives in the helm library ${importAlias}/select. Fix: import from \`${importAlias}/select\`, ${canFix ? 'or accept the fix that `nx g @spartan-ng/cli:healthcheck` offers' : 'and move what it uses of the brain select by hand'}.`,
				HealthcheckSeverity.Error,
				canFix,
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
