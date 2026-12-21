import { describe, expect, it } from 'vitest';
import { brnInitialComboboxState } from './brn-combobox-steps';
import {
	BESIDE,
	CONTEXT,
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
