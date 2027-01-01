import type { BrnSelectProgramCommand, BrnSelectRunTarget } from './brn-select-runner';
import type { BrnSelectOutputOutcome } from './model/brn-select-model';

type BrnSelectReportTarget = Pick<BrnSelectRunTarget, 'highlighted' | 'propose' | 'proposeQuery' | 'send'>;

type BrnSelectReportedCommand = Extract<
	BrnSelectProgramCommand,
	{ readonly type: 'report-highlight' | 'propose-change' | 'propose-query' }
>;

function run(command: BrnSelectReportedCommand, target: BrnSelectReportTarget): void {
	switch (command.type) {
		case 'report-highlight': {
			target.highlighted(command.key, command.index, command.reason);
			return;
		}
		case 'propose-change': {
			target.propose(command.value, command.cause);
			return;
		}
		case 'propose-query': {
			target.proposeQuery(command);
			return;
		}
	}
}

function reportOf(command: BrnSelectReportedCommand): 'highlight-reported' | 'change-proposed' | 'query-proposed' {
	switch (command.type) {
		case 'report-highlight': {
			return 'highlight-reported';
		}
		case 'propose-change': {
			return 'change-proposed';
		}
		case 'propose-query': {
			return 'query-proposed';
		}
	}
}

export function brnSelectReported(command: BrnSelectReportedCommand, target: BrnSelectReportTarget): void {
	const type = reportOf(command);
	const reported = (outcome: BrnSelectOutputOutcome): void => {
		target.send({ type, outcome });
	};
	try {
		run(command, target);
	} catch (error) {
		reported('failed');
		throw error;
	}
	reported('emitted');
}
