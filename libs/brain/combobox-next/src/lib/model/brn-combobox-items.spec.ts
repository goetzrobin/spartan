import { describe, expect, it } from 'vitest';
import { brnComboboxCollectionLabel, brnComboboxItems, brnComboboxLeafItems } from './brn-combobox-items';

interface User {
	readonly id: number;
	readonly name: string;
}

const users: readonly User[] = [
	{ id: 1, name: 'Alice' },
	{ id: 2, name: 'Bob' },
	{ id: 3, name: 'Carol' },
];

function counting(): {
	readonly accessors: { getValue(user: User): number; getLabel(user: User): string };
	readonly values: User[];
	readonly labels: User[];
} {
	const values: User[] = [];
	const labels: User[] = [];
	return {
		values,
		labels,
		accessors: {
			getValue: (user) => {
				values.push(user);
				return user.id;
			},
			getLabel: (user) => {
				labels.push(user);
				return user.name;
			},
		},
	};
}

describe('brnComboboxItems, ported from createItems.test.tsx', () => {
	it('does not call the accessors when creating a flat collection [cbx-223]', () => {
		const spy = counting();
		brnComboboxItems(users, spy.accessors);
		expect(spy.values).toEqual([]);
		expect(spy.labels).toEqual([]);
	});

	it('does not call the accessors when creating a grouped collection [cbx-224]', () => {
		const spy = counting();
		brnComboboxItems([{ value: 'Team', items: users }], spy.accessors);
		expect(spy.values).toEqual([]);
		expect(spy.labels).toEqual([]);
	});

	it('resolves labels only for the values that need them [cbx-226]', () => {
		const spy = counting();
		const items = brnComboboxItems(users, spy.accessors);
		expect(brnComboboxCollectionLabel(items, 3, Object.is, () => 'fallback')).toBe('Carol');
		expect(spy.labels).toEqual([users[2]]);
	});

	it('only applies the accessors to the leaf items of groups [cbx-235]', () => {
		const spy = counting();
		const teams = [
			{ value: 'Engineering', items: [users[0], users[1]] },
			{ value: 'Design', items: [users[2]] },
		];
		const items = brnComboboxItems(teams, spy.accessors);
		expect(brnComboboxLeafItems(items)).toEqual(users);
		expect(brnComboboxCollectionLabel(items, 99, Object.is, () => 'fallback')).toBe('fallback');
		expect(new Set(spy.values)).toEqual(new Set(users));
	});

	it('does not look up a label for an empty selection', () => {
		const spy = counting();
		const items = brnComboboxItems(users, spy.accessors);
		expect(brnComboboxCollectionLabel(items, null, Object.is, () => '')).toBe('');
		expect(spy.values).toEqual([]);
	});
});
