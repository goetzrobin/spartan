import { describe, expect, it } from 'vitest';
import { brnInitialComboboxState } from './brn-combobox-steps';
import {
	BESIDE,
	CONTEXT,
	type State,
	added,
	after,
	describeCommand,
	describeState,
	entry,
	single,
	step,
} from './brn-combobox-table-fixture.test';

const unlisted = after(brnInitialComboboxState<string, string, string>(single(null), null, CONTEXT), [BESIDE]);

describe('combobox forced mount', () => {
	it('stays on demand until something forces the list to mount', () => {
		expect(describeState(unlisted)).not.toContain('forced');
	});

	it('forces the mount once and keeps it forced', () => {
		const first = step(unlisted, { type: 'hidden-input-autofilled', value: 'x', cause: 'input' });
		expect(first.commands.map(describeCommand)).toEqual(['keep mounted true']);
		const second = step(first.state, { type: 'hidden-input-autofilled', value: 'y', cause: 'input' });
		expect(second.commands.map(describeCommand)).toEqual([]);
		expect(describeState(second.state)).toContain('forced');
	});

	it('does not force the mount for autofill in multiple mode', () => {
		const multi = after(
			brnInitialComboboxState<string, string, string>({ kind: 'multiple', values: [] }, null, CONTEXT),
			[BESIDE],
		);
		const filled = step(multi, { type: 'hidden-input-autofilled', value: 'x', cause: 'input' });
		expect(filled.commands.map(describeCommand)).toEqual([]);
		expect(describeState(filled.state)).not.toContain('forced');
	});

	it('holds a single-mode autofill that arrives before the items and picks the item once it registers', () => {
		const filled = step(unlisted, { type: 'hidden-input-autofilled', value: 'canada', cause: 'input' });
		expect(filled.commands.map(describeCommand)).toEqual(['keep mounted true']);
		expect(describeState(filled.state)).toContain('autofill="canada"');
		const other = step(filled.state, added(entry('us', 'United States')));
		expect(other.commands.map(describeCommand)).not.toContain('propose Canada none by none');
		const matched = step(other.state, added(entry('ca', 'Canada')));
		expect(matched.commands.map(describeCommand)).toContain('propose Canada none by none');
		expect(describeState(matched.state)).not.toContain('autofill=');
	});

	it('drops a held autofill once a value is written', () => {
		const filled = after(unlisted, [{ type: 'hidden-input-autofilled', value: 'canada', cause: 'input' }]);
		const written = step(filled, { type: 'value-changed', value: single('United States') });
		expect(describeState(written.state)).not.toContain('autofill=');
		const later = step(written.state, added(entry('ca', 'Canada')));
		expect(later.commands.map(describeCommand)).not.toContain('propose Canada none by none');
	});
});

describe('combobox autofill while the list renders', () => {
	const labels: Readonly<Record<string, string>> = { a: 'b', b: 'Bob' };
	const context = { itemToStringLabel: (value: string) => labels[value] ?? value };
	const first = added({ ...entry('a', 'b'), value: 'a' });
	const second = added({ ...entry('b', 'Bob'), value: 'b' });
	const autofilled = (value: string): State =>
		step(
			brnInitialComboboxState<string, string, string>(single(null), null, CONTEXT),
			{ type: 'hidden-input-autofilled', value, cause: 'input' },
			context,
		).state;

	it('leaves a label match waiting until the list has rendered', () => {
		const waiting = step(autofilled('b'), first, context);
		expect(waiting.commands).toEqual([]);
		expect(step(waiting.state, second, context).commands.map(describeCommand)).toEqual(['propose b none by none']);
	});

	it('tries the labels once the list has rendered', () => {
		const registered = after(autofilled('bob'), [first, second], context);
		expect(step(registered, { type: 'list-rendered' }, context).commands.map(describeCommand)).toEqual([
			'propose b none by none',
		]);
	});

	it('waits for the items added to a rendered list to render before it tries their labels', () => {
		const adding = step(after(autofilled('bob'), [{ type: 'list-rendered' }], context), first, context);
		expect(adding.commands.map(describeCommand)).toEqual(['await list render']);
		const added = step(adding.state, second, context);
		expect(added.commands).toEqual([]);
		expect(step(added.state, { type: 'list-changes-rendered' }, context).commands.map(describeCommand)).toEqual([
			'propose b none by none',
		]);
	});

	it('takes a later value over an earlier label in a rendered list', () => {
		const adding = after(autofilled('b'), [{ type: 'list-rendered' }, first], context);
		expect(step(adding, second, context).commands.map(describeCommand)).toEqual(['propose b none by none']);
	});

	it('waits for the render after the labels changed in a rendered list', () => {
		const plain = after(
			autofilled('bob'),
			[{ type: 'list-rendered' }, first, { type: 'list-changes-rendered' }],
			context,
		);
		const relabelled = { itemToStringLabel: (value: string) => (value === 'a' ? 'Bob' : value) };
		const changed = step(plain, { type: 'labels-changed', entries: [] }, relabelled);
		expect(changed.commands.map(describeCommand)).toEqual(['await list render']);
		const better = added({ ...entry('bob', 'Bob'), value: 'bob' });
		expect(step(changed.state, better, relabelled).commands.map(describeCommand)).toEqual(['propose bob none by none']);
	});

	it('ignores the render of added items once the list was removed', () => {
		const events = [{ type: 'list-rendered' }, first, second, { type: 'list-removed' }] as const;
		const removed = after(autofilled('bob'), events, context);
		expect(step(removed, { type: 'list-changes-rendered' }, context).commands).toEqual([]);
	});

	it('waits for the next render once the list was removed', () => {
		const removed = after(autofilled('bob'), [{ type: 'list-rendered' }, { type: 'list-removed' }], context);
		expect(step(removed, second, context).commands).toEqual([]);
	});
});
