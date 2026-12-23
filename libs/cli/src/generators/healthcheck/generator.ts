import { formatFiles, installPackagesTask, logger, type Tree } from '@nx/devkit';
import { prompt } from 'enquirer';
import { getImportAlias } from '../../utils/config';
import { type Healthcheck, type HealthcheckReport, HealthcheckStatus, isHealthcheckFixable } from './healthchecks';
import { accordion2Healthcheck } from './healthchecks/accordion-2';
import { accordionMultipleHealthcheck } from './healthchecks/accordion-multiple';
import { brainImportsHealthcheck } from './healthchecks/brain-imports';
import { brainParts2Healthcheck } from './healthchecks/brain-parts-2';
import { brainAccordionTriggerHealthcheck } from './healthchecks/brn-accordion-trigger';
import { brnCheckboxChangedEventRename } from './healthchecks/brn-checkbox-changed-event-rename';
import { brainCollapsibleHealthcheck } from './healthchecks/brn-collapsible';
import { brnInputOtpMaxLengthRename } from './healthchecks/brn-input-otp-max-length-rename';
import { brainRadioHealthcheck } from './healthchecks/brn-radio';
import { brnSelectHealthcheck } from './healthchecks/brn-select';
import { brainSeparatorHealthcheck } from './healthchecks/brn-separator';
import { brnSwitchChangedEventRename } from './healthchecks/brn-switch-changed-event-rename';
import { brainToggleHealthcheck } from './healthchecks/brn-toggle';
import { brainToggleGroupHealthcheck } from './healthchecks/brn-toggle-group';
import { brainToggleGroup2Healthcheck } from './healthchecks/brn-toggle-group-2';
import { buttonType2Healthcheck } from './healthchecks/button-type-2';
import { cnHealthcheck } from './healthchecks/cn';
import { coreImportsHealthcheck } from './healthchecks/core-imports';
import { dataState2Healthcheck } from './healthchecks/data-state-2';
import { dialogRefHealthcheck } from './healthchecks/dialog-ref';
import { dialogRoleHealthcheck } from './healthchecks/dialog-role';
import { field2Healthcheck } from './healthchecks/field-2';
import { floatingUiHealthcheck } from './healthchecks/floating-ui';
import { helmCopiesHealthcheck } from './healthchecks/helm-copies';
import { helmImportsHealthcheck } from './healthchecks/helm-imports';
import { hlmImportHealthcheck } from './healthchecks/hlm';
import { datePickerHealthcheck } from './healthchecks/hlm-date-picker';
import { datePickerMinMaxHealthcheck } from './healthchecks/hlm-date-picker-min-max';
import { helmDialogHealthcheck } from './healthchecks/hlm-dialog';
import { helmDialogPortalHealthcheck } from './healthchecks/hlm-dialog-portal';
import { helmFormFieldHealthcheck } from './healthchecks/hlm-form-field';
import { helmIconHealthcheck } from './healthchecks/hlm-icon';
import { hlmInputIdHealthcheck } from './healthchecks/hlm-input-id';
import { inputOtpHealthcheck } from './healthchecks/hlm-input-otp';
import { helmMenuHealthcheck } from './healthchecks/hlm-menu';
import { progressHealthcheck } from './healthchecks/hlm-progress';
import { scrollAreaHealthcheck } from './healthchecks/hlm-scroll-area';
import { selectHealthcheck } from './healthchecks/hlm-select';
import { hoverCard2Healthcheck } from './healthchecks/hover-card-2';
import { menus2Healthcheck } from './healthchecks/menus-2';
import { moduleImportsHealthcheck } from './healthchecks/module-imports';
import { namingConventionHealthcheck } from './healthchecks/naming-conventions';
import { paginationPageHealthcheck } from './healthchecks/pagination-page';
import { popover2Healthcheck } from './healthchecks/popover-2';
import { removedNames2Healthcheck } from './healthchecks/removed-names-2';
import { resizable2Healthcheck } from './healthchecks/resizable-2';
import { scaffoldIntegrityHealthcheck } from './healthchecks/scaffold-integrity';
import { select2Healthcheck } from './healthchecks/select-2';
import { sheet2Healthcheck } from './healthchecks/sheet-2';
import { sonnerHealthcheck } from './healthchecks/sonner';
import { tabs2Healthcheck } from './healthchecks/tabs-2';
import { tooltip2Healthcheck } from './healthchecks/tooltip-2';
import { versionHealthcheck } from './healthchecks/version';
import type { HealthcheckGeneratorSchema } from './schema';
import { jsonReport, printReport } from './utils/reporter';
import { isRewriteReleased } from './utils/rewrite-files';
import { runHealthcheck } from './utils/runner';
import { upgradeMessage } from './utils/upgrade-message';

export async function healthcheckGenerator(tree: Tree, options: HealthcheckGeneratorSchema & { angularCli?: boolean }) {
	logger.info('Running healthchecks...');

	const healthchecks: Healthcheck[] = [
		versionHealthcheck,
		floatingUiHealthcheck,
		brainImportsHealthcheck,
		coreImportsHealthcheck,
		helmIconHealthcheck,
		scrollAreaHealthcheck,
		brainRadioHealthcheck,
		selectHealthcheck,
		brainToggleGroupHealthcheck,
		helmImportsHealthcheck,
		namingConventionHealthcheck,
		datePickerHealthcheck,
		datePickerMinMaxHealthcheck,
		hlmInputIdHealthcheck,
		progressHealthcheck,
		hlmImportHealthcheck,
		brainSeparatorHealthcheck,
		brnCheckboxChangedEventRename,
		brnSwitchChangedEventRename,
		brainAccordionTriggerHealthcheck,
		moduleImportsHealthcheck,
		brainToggleHealthcheck,
		brainToggleGroup2Healthcheck,
		brainCollapsibleHealthcheck,
		// before the fix of the tooltip: a button that is the trigger of a 2.0 tooltip is left to a person
		buttonType2Healthcheck,
		helmMenuHealthcheck,
		helmDialogHealthcheck,
		brainParts2Healthcheck,
		helmDialogPortalHealthcheck,
		helmFormFieldHealthcheck,
		sonnerHealthcheck,
		brnSelectHealthcheck,
		brnInputOtpMaxLengthRename,
		inputOtpHealthcheck,
		cnHealthcheck,
		popover2Healthcheck,
		hoverCard2Healthcheck,
		tooltip2Healthcheck,
		select2Healthcheck,
		removedNames2Healthcheck,
		menus2Healthcheck,
		resizable2Healthcheck,
		tabs2Healthcheck,
		field2Healthcheck,
		sheet2Healthcheck,
		accordion2Healthcheck,
		accordionMultipleHealthcheck,
		dialogRoleHealthcheck,
		dialogRefHealthcheck,
		paginationPageHealthcheck,
		dataState2Healthcheck,
		helmCopiesHealthcheck,
		scaffoldIntegrityHealthcheck,
	];

	const reports: HealthcheckReport[] = [];
	const fixed = new Set<string>();

	const startedReleased = isRewriteReleased(tree);
	const importAlias = await getImportAlias(tree, options.angularCli);

	for (const healthcheck of healthchecks) {
		const report = await runHealthcheck(tree, healthcheck, importAlias);
		if (!options.json) printReport(report);
		reports.push(report);
	}

	// the version fix runs last: every check looked at the versions from before it, and its fix must see the same
	const isVersion = ({ healthcheck }: HealthcheckReport) => healthcheck === versionHealthcheck;
	const inFixOrder = [...reports.filter((report) => !isVersion(report)), ...reports.filter(isVersion)];

	for (const report of inFixOrder) {
		if (report.status !== HealthcheckStatus.Failure || !report.fixable || !isHealthcheckFixable(report.healthcheck)) {
			continue;
		}
		const fix =
			options.autoFix ||
			(!options.json &&
				(
					await prompt<{ confirmed: boolean }>({
						type: 'confirm',
						name: 'confirmed',
						message: report.healthcheck.prompt,
					})
				).confirmed);

		if (fix && (await report.healthcheck.fix(tree, { angularCli: options.angularCli, importAlias }))) {
			fixed.add(report.name);
		}
	}

	if (!startedReleased && isRewriteReleased(tree)) {
		const dependencies = reports.find(isVersion);
		if (dependencies) dependencies.reason = upgradeMessage(options.angularCli ?? false);
		logger.warn(upgradeMessage(options.angularCli ?? false));
	}

	if (options.json) {
		logger.info(JSON.stringify(jsonReport(reports, fixed), null, 2));
	}

	if (!options.skipFormat) {
		await formatFiles(tree);
	}

	// fixes may change package.json (e.g. migrate-cn swaps clsx / tailwind-merge for cn); installs only if it changed
	return (): void => installPackagesTask(tree);
}

export default healthcheckGenerator;
