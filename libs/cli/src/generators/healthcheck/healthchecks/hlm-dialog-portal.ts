import { visitNotIgnoredFiles } from '@nx/devkit';
import migrateDialogPortalGenerator from '../../migrate-dialog-portal/generator';
import { HealthcheckSeverity, type Healthcheck } from '../healthchecks';

export const helmDialogPortalHealthcheck: Healthcheck = {
	name: 'Helm Dialog Portal',
	async detect(tree, failure) {
		visitNotIgnoredFiles(tree, '/', (file) => {
			// if the file is a .ts or .htlm file, check for helm menu
			if (!file.endsWith('.ts') && !file.endsWith('.html')) {
				return;
			}

			const contents = tree.read(file, 'utf-8');

			if (!contents) {
				return;
			}

			if (
				contents.includes('*brnDialogContent') ||
				contents.includes('*brnAlertDialogContent') ||
				contents.includes('*brnPopoverContent') ||
				contents.includes('*brnSheetContent') ||
				contents.includes('*brnNavigationMenuContent')
			) {
				failure(
					`${file}: an alert-dialog, dialog, popover, sheet or navigation-menu uses its old portal. The helm *hlm*Portal directives replace it. Fix: use the \`*hlm*Portal\` directive of the component, or accept the fix that \`nx g @spartan-ng/cli:healthcheck\` offers.`,
					HealthcheckSeverity.Error,
					true,
				);
			}
		});
	},
	fix: async (tree, { importAlias }) => {
		await migrateDialogPortalGenerator(tree, { skipFormat: true, importAlias });
		return true;
	},
	prompt:
		'Would you like to migrate *brn*Content selectors to *hlm*Portal? You need to regenerate helm components to have *hlm*Portal in your project.',
};
