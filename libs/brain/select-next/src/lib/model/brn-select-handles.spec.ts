import { describe, expect, it } from 'vitest';
import {
	type Command,
	type Mark,
	type Part,
	after,
	listed,
	opened,
	single,
	step,
} from './brn-select-table-fixture.test';

function untouchable<Handle extends object>(handle: Handle): Handle {
	return new Proxy(handle, {
		get: (_target, property) => {
			throw new Error(`The select model read "${String(property)}" of a handle it may only pass on.`);
		},
	});
}

function commandOf<Type extends Command['type']>(
	commands: readonly Command[],
	type: Type,
): Extract<Command, { type: Type }> {
	const found = commands.find((command): command is Extract<Command, { type: Type }> => command.type === type);
	if (found === undefined) throw new Error(`Select handles spec: no ${type} command.`);
	return found;
}

describe('the handles the select model holds for indicators and measured parts', () => {
	it('hands an indicator back in notify-selection by identity, without reading it', () => {
		const mark: Mark = untouchable({ mark: 'b' });
		const added = step(listed(single('banana')), { type: 'indicator-added', key: 'b', indicator: mark });
		const [notice] = commandOf(added.commands, 'notify-selection').notices;
		expect(notice?.indicator === mark).toBe(true);
		expect(notice?.shown).toBe(true);

		const changed = step(added.state, { type: 'value-changed', value: single('cherry'), source: 'written' });
		const [later] = commandOf(changed.commands, 'notify-selection').notices;
		expect(later?.indicator === mark).toBe(true);
		expect(later?.shown).toBe(false);

		const removed = step(changed.state, { type: 'indicator-removed', indicator: mark });
		expect(removed.result.decision).toBe('accepted');
		expect(step(removed.state, { type: 'indicator-removed', indicator: mark }).result.decision).toBe('ignored');
	});

	it('hands the measured value and item text back in measure-alignment by identity, without reading them', () => {
		const value: Part = untouchable({ part: 'value' });
		const text: Part = untouchable({ part: 'b' });
		const registered = after(opened(single('banana')), [
			{ type: 'value-part-added', part: value },
			{ type: 'item-text-added', key: 'b', text },
		]);
		const measure = commandOf(step(registered, { type: 'popup-positioned' }).commands, 'measure-alignment');
		expect(measure.value === value).toBe(true);
		expect(measure.text?.text === text).toBe(true);
		expect(measure.text?.key).toBe('b');

		const without = after(registered, [
			{ type: 'value-part-removed', part: value },
			{ type: 'item-text-removed', text },
		]);
		const bare = commandOf(step(without, { type: 'popup-positioned' }).commands, 'measure-alignment');
		expect(bare.value).toBe(null);
		expect(bare.text).toBe(null);
	});
});
