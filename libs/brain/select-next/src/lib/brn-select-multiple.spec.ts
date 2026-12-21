import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { accessible, get, settle, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form data-testid="form" (submit)="submitted($event)">
			<div
				brnSelect
				[multiple]="multiple()"
				[name]="name()"
				[required]="required()"
				[disabled]="disabled()"
				[value]="value()"
				[defaultValue]="initial()"
				(valueChange)="changed($event)"
			>
				<button brnSelectTrigger data-testid="trigger"><brn-select-value data-testid="value" /></button>
				<div brnSelectPopup *brnSelectPortal>
					@for (item of items(); track item) {
						<div brnSelectItem [value]="item">{{ item }}</div>
					}
				</div>
			</div>
			<button type="submit" data-testid="submit">Submit</button>
		</form>
	`,
})
class MultipleHost {
	public readonly multiple = signal(true);
	public readonly name = signal<string | undefined>(undefined);
	public readonly required = signal(false);
	public readonly disabled = signal(false);
	public readonly value = signal<unknown>(undefined);
	public readonly initial = signal<unknown>(null);
	public readonly follows = signal(false);
	public readonly items = signal<readonly string[]>(['a', 'b', 'c']);
	public readonly changes: unknown[] = [];
	public readonly submissions: FormDataEntryValue[][] = [];

	public changed(value: unknown): void {
		this.changes.push(value);
		if (this.follows()) this.value.set(value);
	}

	public submitted(event: SubmitEvent): void {
		event.preventDefault();
		if (event.target instanceof HTMLFormElement) this.submissions.push(new FormData(event.target).getAll('select'));
	}
}

type Fixture = ComponentFixture<MultipleHost>;

async function render(setup: (host: MultipleHost) => void = () => undefined): Promise<Fixture> {
	const fixture = TestBed.createComponent(MultipleHost);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

function option(name: string): HTMLElement {
	const found = Array.from(document.querySelectorAll<HTMLElement>('[role="option"]')).find(
		(candidate) => (candidate.textContent ?? '').trim() === name,
	);
	if (found === undefined) throw new Error(`Select multiple spec: no option named "${name}".`);
	return found;
}

function listbox(): HTMLElement | null {
	return accessible('listbox');
}

function hiddenInput(): HTMLInputElement {
	const input = document.querySelector('brn-select-inputs input');
	if (!(input instanceof HTMLInputElement))
		throw new Error('Select multiple spec: the select rendered no hidden input.');
	return input;
}

function named(name: string): HTMLInputElement[] {
	return Array.from(document.querySelectorAll<HTMLInputElement>(`input[name="${name}"]`));
}

async function open(fixture: Fixture): Promise<void> {
	await userEvent.click(get('trigger'));
	await until(fixture, () => {
		expect(listbox()).not.toBe(null);
		expect(document.querySelectorAll('[role="option"]').length).toBeGreaterThan(0);
	});
}

async function expectHighlighted(fixture: Fixture, name: string): Promise<void> {
	await until(fixture, () => {
		expect(option(name).hasAttribute('data-highlighted')).toBe(true);
	});
}

describe('<Select.Root /> prop: multiple', () => {
	it('should allow multiple selections when multiple is true [sel-315]', async () => {
		const fixture = await render((host) => {
			host.value.set([]);
			host.follows.set(true);
		});
		await open(fixture);

		await userEvent.click(option('a'));
		await settle(fixture);
		expect(fixture.componentInstance.changes[0]).toEqual(['a']);
		expect(option('a').getAttribute('data-selected')).toBe('');

		await userEvent.click(option('b'));
		await settle(fixture);
		expect(fixture.componentInstance.changes[1]).toEqual(['a', 'b']);
		expect(option('a').getAttribute('data-selected')).toBe('');
		expect(option('b').getAttribute('data-selected')).toBe('');
		expect(listbox()).not.toBe(null);
	});

	it('should deselect items when clicked again in multiple mode [sel-317]', async () => {
		const fixture = await render((host) => {
			host.value.set(['a', 'b']);
			host.follows.set(true);
		});
		await open(fixture);
		expect(option('a').getAttribute('data-selected')).toBe('');
		expect(option('b').getAttribute('data-selected')).toBe('');

		await userEvent.click(option('a'));
		await settle(fixture);

		expect(fixture.componentInstance.changes[0]).toEqual(['b']);
		expect(option('a').hasAttribute('data-selected')).toBe(false);
		expect(option('b').getAttribute('data-selected')).toBe('');
	});

	it('should update selected items when the controlled value prop changes while open [sel-318]', async () => {
		const fixture = await render((host) => host.value.set(['a', 'b']));
		await open(fixture);
		expect(option('a').getAttribute('data-selected')).toBe('');
		expect(option('b').getAttribute('data-selected')).toBe('');

		fixture.componentInstance.value.set(['b']);
		await settle(fixture);

		expect(option('b').getAttribute('data-selected')).toBe('');
		expect(option('a').hasAttribute('data-selected')).toBe(false);
	});

	it('keeps the active index on a deselected item in multiple mode [sel-319]', async () => {
		const fixture = await render((host) => host.value.set(['a']));
		await open(fixture);

		await userEvent.click(option('b'));
		await expectHighlighted(fixture, 'b');

		await userEvent.click(option('b'));
		await expectHighlighted(fixture, 'b');
	});

	it('highlights the first selected item in rendered order regardless of value order [sel-320]', async () => {
		const fixture = await render((host) => host.initial.set(['b', 'a', 'c']));
		await open(fixture);

		await expectHighlighted(fixture, 'a');
		expect(option('b').hasAttribute('data-highlighted')).toBe(false);
		expect(option('c').hasAttribute('data-highlighted')).toBe(false);
	});

	it('anchors to the first selected item when opened with the keyboard [sel-325]', async () => {
		const fixture = await render((host) => host.initial.set(['b', 'c']));
		get('trigger').focus();

		await userEvent.keyboard('{ArrowDown}');

		await expectHighlighted(fixture, 'b');
		expect(option('c').hasAttribute('data-highlighted')).toBe(false);
	});

	it('continues arrow navigation from the anchor rather than the top of the list [sel-326]', async () => {
		const fixture = await render((host) => {
			host.initial.set(['b', 'c']);
			host.items.set(['a', 'b', 'c', 'd']);
		});
		await open(fixture);
		await expectHighlighted(fixture, 'b');
		await until(fixture, () => {
			expect(document.activeElement).toBe(option('b'));
		});

		await userEvent.keyboard('{ArrowDown}');
		await expectHighlighted(fixture, 'c');

		await userEvent.keyboard('{ArrowUp}');
		await expectHighlighted(fixture, 'b');
	});

	it('keeps the highlight on an item deselected with the keyboard [sel-327]', async () => {
		const fixture = await render((host) => host.initial.set(['b', 'c']));
		await open(fixture);
		await expectHighlighted(fixture, 'b');
		await until(fixture, () => {
			expect(document.activeElement).toBe(option('b'));
		});

		await userEvent.keyboard('{Enter}');

		await until(fixture, () => {
			expect(option('b').getAttribute('aria-selected')).toBe('false');
		});
		expect(option('b').hasAttribute('data-highlighted')).toBe(true);
	});

	it('should handle defaultValue as array in multiple mode [sel-330]', async () => {
		const fixture = await render((host) => host.initial.set(['a', 'c']));
		await open(fixture);

		expect(option('a').getAttribute('data-selected')).toBe('');
		expect(option('b').hasAttribute('data-selected')).toBe(false);
		expect(option('c').getAttribute('data-selected')).toBe('');
	});

	it('should serialize multiple values correctly for form submission [sel-331]', async () => {
		await render((host) => {
			host.name.set('select');
			host.value.set(['a', 'c']);
		});

		const inputs = named('select');
		expect(inputs).toHaveLength(2);
		expect(inputs.map((input) => input.value)).toEqual(['a', 'c']);
	});

	it('does not submit multiple values when disabled [sel-332]', async () => {
		const fixture = await render((host) => {
			host.name.set('select');
			host.disabled.set(true);
			host.value.set(['a', 'c']);
		});

		get('submit').click();
		await settle(fixture);

		expect(fixture.componentInstance.submissions).toEqual([[]]);
	});

	it('should serialize empty array as empty string in multiple mode [sel-333]', async () => {
		await render((host) => host.name.set('select'));

		expect(named('select')).toHaveLength(0);
		expect(hiddenInput().getAttribute('aria-hidden')).toBe('true');
		expect(hiddenInput().value).toBe('');
	});

	it('does not mark the hidden input as required when selection exists [sel-334]', async () => {
		await render((host) => {
			host.name.set('select');
			host.required.set(true);
			host.value.set(['a']);
		});

		expect(hiddenInput().hasAttribute('required')).toBe(false);
	});

	it('keeps the hidden input required when no selection exists [sel-335]', async () => {
		await render((host) => {
			host.name.set('select');
			host.required.set(true);
			host.value.set([]);
		});

		expect(hiddenInput().hasAttribute('required')).toBe(true);
	});

	it('should not close popup when selecting items in multiple mode [sel-336]', async () => {
		const fixture = await render();
		await open(fixture);

		await userEvent.click(option('a'));
		await settle(fixture);
		expect(listbox()).not.toBe(null);

		await userEvent.click(option('b'));
		await settle(fixture);
		expect(listbox()).not.toBe(null);
	});

	it('should close popup in single select mode [sel-337]', async () => {
		const fixture = await render((host) => host.multiple.set(false));
		await open(fixture);

		await userEvent.click(option('a'));

		await until(fixture, () => {
			expect(listbox()).toBe(null);
		});
	});

	it('should update selected items when value prop changes [sel-338]', async () => {
		const fixture = await render((host) => host.value.set(['a']));
		await open(fixture);
		expect(option('a').getAttribute('data-selected')).toBe('');
		expect(option('b').hasAttribute('data-selected')).toBe(false);

		fixture.componentInstance.value.set(['a', 'b', 'c']);
		await settle(fixture);

		expect(option('a').getAttribute('data-selected')).toBe('');
		expect(option('b').getAttribute('data-selected')).toBe('');
		expect(option('c').getAttribute('data-selected')).toBe('');
	});

	it('shows the labels of every selected value, joined with commas', async () => {
		await render((host) => host.initial.set(['a', 'c']));

		expect((get('value').textContent ?? '').trim()).toBe('a, c');
	});
});

describe('keyboard activation of an item', () => {
	function key(type: 'keydown' | 'keyup', name: string, repeat = false): void {
		const target = document.activeElement;
		if (target === null) throw new Error('Select multiple spec: nothing has focus to receive a key.');
		target.dispatchEvent(new KeyboardEvent(type, { key: name, repeat, bubbles: true, cancelable: true }));
	}

	async function onFirstItem(): Promise<Fixture> {
		const fixture = await render();
		await open(fixture);
		await until(fixture, () => {
			expect(listbox()?.contains(document.activeElement)).toBe(true);
		});
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(document.activeElement).toBe(option('a'));
		});
		return fixture;
	}

	it.each(['Enter', ' '])('toggles the item once while "%s" is held down', async (name) => {
		const fixture = await onFirstItem();

		key('keydown', name);
		key('keydown', name, true);
		key('keydown', name, true);
		await settle(fixture);

		expect(fixture.componentInstance.changes).toEqual([['a']]);
		expect(option('a').getAttribute('aria-selected')).toBe('true');
	});

	it('toggles the item again once the key was released', async () => {
		const fixture = await onFirstItem();

		key('keydown', 'Enter');
		key('keyup', 'Enter');
		key('keydown', 'Enter');
		await settle(fixture);

		expect(fixture.componentInstance.changes).toEqual([['a'], []]);
		expect(option('a').getAttribute('aria-selected')).toBe('false');
	});

	it('toggles the item again after focus left the popup with the key still down', async () => {
		const fixture = await onFirstItem();

		key('keydown', 'Enter');
		option('a').dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: get('submit') }));
		key('keydown', 'Enter');
		await settle(fixture);

		expect(fixture.componentInstance.changes).toEqual([['a'], []]);
	});

	it('lets a virtual click of assistive technology toggle the item while the key is still held down', async () => {
		const fixture = await onFirstItem();

		key('keydown', 'Enter');
		await settle(fixture);
		expect(fixture.componentInstance.changes).toEqual([['a']]);

		option('a').click();
		await settle(fixture);

		expect(fixture.componentInstance.changes).toEqual([['a'], []]);
		expect(option('a').getAttribute('aria-selected')).toBe('false');
	});
});
