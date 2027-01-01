import type { BrnSelectProgramCommand, BrnSelectRunTarget } from './brn-select-runner';
import type { BrnSelectOutputOutcome } from './model/brn-select-model';

type BrnSelectReportTarget = Pick<BrnSelectRunTarget, 'highlighted' | 'proposeQuery' | 'send'>;

type BrnSelectReportedCommand = Extract<
	BrnSelectProgramCommand,
	{ readonly type: 'report-highlight' | 'propose-query' }
>;

function run(command: BrnSelectReportedCommand, target: BrnSelectReportTarget): void {
	switch (command.type) {
		case 'report-highlight': {
			target.highlighted(command.key, command.index, command.reason);
			return;
		}
		case 'propose-query': {
			target.proposeQuery(command);
			return;
		}
	}
}

export function brnSelectReported(command: BrnSelectReportedCommand, target: BrnSelectReportTarget): void {
	const type = command.type === 'report-highlight' ? 'highlight-reported' : 'query-proposed';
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
