import migrateMenuGenerator, { ignoreMenuFiles, usesBrainMenuOf2 } from '../../migrate-menu/generator';
import { HealthcheckSeverity, type Healthcheck } from '../healthchecks';
import { visitUserFiles } from '../utils/user-files';

export const helmMenuHealthcheck: Healthcheck = {
	name: 'Helm Menu',
	async detect(tree, failure, _, { importAlias }) {
		visitUserFiles(tree, (file) => {
			if (!file.endsWith('.ts') && !file.endsWith('.html')) {
				return;
			}

			if (ignoreMenuFiles.some((menuFile) => file.endsWith(menuFile)) || usesBrainMenuOf2(tree, file, importAlias)) {
				return;
			}

			const contents = tree.read(file, 'utf-8');

			if (!contents) {
				return;
			}

			if (
				contents.includes("'@spartan-ng/brain/menu'") ||
				contents.includes("'@spartan-ng/helm/menu'") ||
				contents.includes(`"${importAlias}/menu"`)
			) {
				failure(
					`${file}: the menu package (${importAlias}/menu and @spartan-ng/brain/menu) is deprecated. The helm packages dropdown-menu, context-menu and menubar replace it. Fix: use \`${importAlias}/dropdown-menu\`, \`context-menu\` or \`menubar\`, or accept the fix that \`nx g @spartan-ng/cli:healthcheck\` offers.`,
					HealthcheckSeverity.Error,
					true,
				);
			}
		});
	},
	fix: async (tree, { importAlias }) => {
		await migrateMenuGenerator(tree, { skipFormat: true, importAlias });
		return true;
	},
	prompt:
		'Would you like to migrate menu imports and selectors? You need to generate the new helm components for dropdown-menu, context-menu or menubar.',
};
