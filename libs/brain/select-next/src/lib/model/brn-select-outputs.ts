import {
	type BrnSelectCommand,
	type BrnSelectContext,
	type BrnSelectLive,
	type BrnSelectStep,
	brnSelectIgnored,
	brnSelectStepped,
} from './brn-select-model';
import { brnSelectQueryReset } from './brn-select-query';

type Command<Key, Value, List, Mark, Part, Cause> = BrnSelectCommand<Key, Value, List, Mark, Part, Cause>;

export function brnSelectRunsAppCode<Key, Value, List, Mark, Part, Cause>(
	command: Command<Key, Value, List, Mark, Part, Cause>,
): boolean {
	return command.type === 'report-highlight' || command.type === 'propose-change' || command.type === 'propose-query';
}

function lastHighlightReport<Key, Value, List, Mark, Part, Cause>(
	commands: readonly Command<Key, Value, List, Mark, Part, Cause>[],
): number {
	return commands.reduce((last, command, index) => (command.type === 'report-highlight' ? index : last), -1);
}

export function brnSelectOutputsLast<Key, Value, List, Mark, Part, Cause>(
	step: BrnSelectStep<Key, Value, List, Mark, Part, Cause>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	const last = lastHighlightReport(step.commands);
	const kept = step.commands.filter((command, index) => command.type !== 'report-highlight' || index === last);
	const outputs = kept.filter((command) => brnSelectRunsAppCode(command));
	if (outputs.length > 1) {
		throw new Error(
			`A select step ran ${outputs.map((command) => command.type).join(' and ')}. ` +
				'Only one command that runs app code may end a step, or a throw in the first drops the second. ' +
				"Fix: emit the second output as the model's answer to the first one's outcome event.",
		);
	}
	const commands = [...kept.filter((command) => !brnSelectRunsAppCode(command)), ...outputs];
	const same = commands.length === step.commands.length && commands.every((command, i) => command === step.commands[i]);
	return same ? step : { ...step, commands };
}

export function brnSelectOutputReported<Key, Value, List, Mark, Part, Cause>(
	state: BrnSelectLive<Key, Value, List, Mark, Part>,
	type: 'highlight-reported' | 'change-proposed' | 'query-proposed',
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	if (type !== 'highlight-reported' || state.kind !== 'closed' || state.queryReset === 'none') {
		return brnSelectIgnored(state);
	}
	return brnSelectStepped(
		{ ...state, queryReset: 'none' },
		brnSelectQueryReset<Key, Value, List, Mark, Part, Cause>(state, context),
	);
}
