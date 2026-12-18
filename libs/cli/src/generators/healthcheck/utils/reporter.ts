import { logger } from '@nx/devkit';
import pc from 'picocolors';
import { type HealthcheckReport, HealthcheckSeverity, HealthcheckStatus } from '../healthchecks';

export interface HealthcheckJson {
	readonly name: string;
	readonly status: 'success' | 'failure' | 'skipped';
	readonly issues: readonly { readonly details: string; readonly severity: 'error' | 'warning' }[];
	readonly reason?: string;
	readonly fixable: boolean;
	readonly fixed: boolean;
}

const statusNames = {
	[HealthcheckStatus.Success]: 'success',
	[HealthcheckStatus.Failure]: 'failure',
	[HealthcheckStatus.Skipped]: 'skipped',
} as const;

export function jsonReport(reports: readonly HealthcheckReport[], fixed: ReadonlySet<string>): HealthcheckJson[] {
	return reports.map((report) => ({
		name: report.name,
		status: statusNames[report.status],
		issues: (report.issues ?? []).map((issue) => ({
			details: issue.details,
			severity: issue.severity === HealthcheckSeverity.Error ? 'error' : 'warning',
		})),
		...(report.reason === undefined ? {} : { reason: report.reason }),
		fixable: report.fixable,
		fixed: fixed.has(report.name),
	}));
}

/** The start of a detail line, below the text of its issue. */
const DETAIL_LINE = '\n\t\t ';

export function printReport(report: HealthcheckReport): void {
	logger.log(`${getStatus(report.status)} ${report.name}`);

	// if this was a failure log the instructions
	if (report.status === HealthcheckStatus.Failure) {
		for (const issue of report.issues) {
			logger.log(`\t\t ${getSeverity(issue.severity)} ${issue.details.replaceAll('\n', DETAIL_LINE)}`);
		}
	}

	// if the healthcheck was skipped, log the reason
	if (report.status === HealthcheckStatus.Skipped) {
		logger.log(`\t\t ${pc.yellow(report.reason)}`);
	}
}

function getStatus(result: HealthcheckStatus) {
	switch (result) {
		case HealthcheckStatus.Success:
			return pc.green('[ ✔ ]');
		case HealthcheckStatus.Failure:
			return pc.red('[ ✖ ]');
		case HealthcheckStatus.Skipped:
			return pc.yellow('[ ! ]');
	}
}

function getSeverity(severity: HealthcheckSeverity) {
	switch (severity) {
		case HealthcheckSeverity.Error:
			return pc.red('✖');
		case HealthcheckSeverity.Warning:
			return pc.yellow('!');
	}
}
