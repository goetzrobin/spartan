import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports, type BrnComboboxInputValueChangeDetails } from '../index';
import { get, input, settle, until, visibleOptions } from './brn-combobox-testing.test';

const CLOSE_STYLE = `
	@keyframes combobox-close-test { to { opacity: 0; } }
	.combobox-reopen-test[data-ending-style] { animation: combobox-close-test 10s linear !important; }
`;

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			[items]="items()"
			[multiple]="multiple()"
			[defaultValue]="initial()"
			[defaultInputValue]="text()"
			[defaultOpen]="startsOpen()"
			(inputValueChangeDetails)="inputChanges.push($event)"
		>
			<button brnComboboxTrigger data-testid="trigger">Open</button>
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup" class="combobox-reopen-test">
				<input brnComboboxInput data-testid="input" />
				<div brnComboboxEmpty data-testid="empty">No matches</div>
				<div brnComboboxList>
					@for (item of items(); track item) {
						<div brnComboboxItem [value]="item" [attr.data-testid]="item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class OwnStateHost {
	public readonly items = signal<readonly string[]>(['apple', 'apricot', 'banana']);
	public readonly multiple = signal(false);
	public readonly initial = signal<unknown>(null);
	public readonly text = signal<string | undefined>(undefined);
	public readonly startsOpen = signal(false);
	public readonly inputChanges: BrnComboboxInputValueChangeDetails[] = [];
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button type="button" data-testid="open" (click)="open.set(true)">Open</button>
		<button type="button" data-testid="preset" (click)="preset()">preset</button>
		<div
			brnCombobox
			[items]="items"
			[multiple]="multiple()"
			[open]="open()"
			[inputValue]="inputValue()"
			[defaultValue]="initial()"
			(openChange)="openChanged($event)"
			(valueChange)="valueChanged($event)"
			(inputValueChangeDetails)="inputChanged($event)"
		>
			<button brnComboboxTrigger data-testid="trigger">Trigger</button>
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup" class="combobox-reopen-test">
				<input brnComboboxInput data-testid="input" />
				<div brnComboboxList>
					@for (item of items; track item) {
						<div brnComboboxItem [value]="item" [attr.data-testid]="item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class ParentStateHost {
	public readonly items = ['apple', 'apricot', 'banana'];
	public readonly multiple = signal(false);
	public readonly open = signal<boolean | undefined>(undefined);
	public readonly inputValue = signal('');
	public readonly initial = signal<unknown>(null);
	public readonly refusesClears = signal(false);
	public readonly emptiesOnClose = signal(false);
	public readonly mirrorsValue = signal(false);
	public readonly inputChanges: BrnComboboxInputValueChangeDetails[] = [];

	public preset(): void {
		this.inputValue.set('banana');
		this.open.set(true);
	}

	public openChanged(open: boolean): void {
		if (this.open() !== undefined) this.open.set(open);
		if (!open && this.emptiesOnClose()) this.inputValue.set('');
	}

	public valueChanged(value: unknown): void {
		if (this.mirrorsValue()) this.inputValue.set(typeof value === 'string' ? value : '');
	}

	public inputChanged(details: BrnComboboxInputValueChangeDetails): void {
		this.inputChanges.push(details);
		if (details.reason === 'input-clear' && this.refusesClears()) return;
		this.inputValue.set(details.value);
	}
}

describe('ComboboxRoot.test.tsx reopening a closing popup that holds the input', () => {
	const style = document.createElement('style');
	style.textContent = CLOSE_STYLE;

	beforeEach(() => {
		document.head.append(style);
	});

	afterEach(() => {
		TestBed.resetTestingModule();
		style.remove();
	});

	async function own(setup: (host: OwnStateHost) => void = () => undefined) {
		const fixture = TestBed.createComponent(OwnStateHost);
		setup(fixture.componentInstance);
		await settle(fixture);
		return fixture;
	}

	async function parent(setup: (host: ParentStateHost) => void) {
		const fixture = TestBed.createComponent(ParentStateHost);
		setup(fixture.componentInstance);
		await settle(fixture);
		return fixture;
	}

	type Fixture = Awaited<ReturnType<typeof own>> | Awaited<ReturnType<typeof parent>>;

	async function opened(fixture: Fixture, by = 'trigger'): Promise<void> {
		await userEvent.click(get(by));
		await until(fixture, () => {
			expect(document.activeElement).toBe(input());
		});
	}

	async function closing(fixture: Fixture): Promise<void> {
		await until(fixture, () => {
			expect(get('popup').hasAttribute('data-ending-style')).toBe(true);
		});
	}

	async function reopened(fixture: Fixture, by = 'trigger'): Promise<void> {
		await userEvent.click(get(by));
		await until(fixture, () => {
			expect(get('popup').hasAttribute('data-ending-style')).toBe(false);
		});
		await settle(fixture);
	}

	it('clears a single-select query and restores the selection when reopening during the close animation [cbx-296]', async () => {
		const fixture = await own((host) => {
			host.items.set(['Apple', 'Banana']);
			host.initial.set('Banana');
		});
		await opened(fixture);
		await userEvent.clear(input());
		await userEvent.type(input(), 'banana');
		await userEvent.keyboard('{Escape}');
		await closing(fixture);
		await reopened(fixture);
		expect(input().value).toBe('');
		expect(visibleOptions()).toHaveLength(2);
		expect(get('Banana').getAttribute('aria-selected')).toBe('true');
		await until(fixture, () => {
			expect(get('Banana').hasAttribute('data-highlighted')).toBe(true);
			expect(input().getAttribute('aria-activedescendant')).toBe(get('Banana').id);
		});
	});

	it('preserves a typed query when input reopens single-select during the close animation [cbx-297]', async () => {
		const fixture = await own((host) => {
			host.items.set(['Apple', 'Banana']);
		});
		await opened(fixture);
		await userEvent.type(input(), 'ap');
		await userEvent.keyboard('{Escape}');
		await closing(fixture);
		input().focus();
		await userEvent.keyboard('b');
		await until(fixture, () => {
			expect(get('popup').hasAttribute('data-ending-style')).toBe(false);
		});
		await settle(fixture);
		expect(input().value).toBe('apb');
		expect(get('empty').textContent).toContain('No matches');
		expect(visibleOptions()).toHaveLength(0);
	});

	it('keeps text typed while closing even when it spells the selected label', async () => {
		const fixture = await own((host) => {
			host.initial.set('apple');
		});
		await opened(fixture);
		await userEvent.type(input(), 'appl');
		await userEvent.keyboard('{Escape}');
		await closing(fixture);
		input().focus();
		await userEvent.keyboard('e');
		await until(fixture, () => {
			expect(get('popup').hasAttribute('data-ending-style')).toBe(false);
		});
		await settle(fixture);
		expect(input().value).toBe('apple');
	});

	it('clears the pending filter with the "input-clear" reason when reopening interrupts the close animation [cbx-480]', async () => {
		const fixture = await own((host) => {
			host.multiple.set(true);
			host.initial.set([]);
		});
		const changes = fixture.componentInstance.inputChanges;
		await opened(fixture);
		await userEvent.type(input(), 'app');
		await userEvent.keyboard('{Escape}');
		await closing(fixture);
		changes.length = 0;
		await reopened(fixture);
		expect(input().value).toBe('');
		expect(changes).toEqual([{ value: '', reason: 'input-clear', event: null }]);
	});

	it('clears the deferred popup input when reopening during close animation [cbx-486]', async () => {
		const fixture = await own((host) => {
			host.multiple.set(true);
			host.initial.set([]);
		});
		await opened(fixture);
		await userEvent.type(input(), 'zz');
		await until(fixture, () => {
			expect(get('empty').textContent).toContain('No matches');
		});
		await userEvent.keyboard('{Escape}');
		await closing(fixture);
		await reopened(fixture);
		expect(input().value).toBe('');
		expect(visibleOptions()).toHaveLength(3);
	});

	it('does not emit another clear when controlled input is already empty on interrupted close [cbx-487]', async () => {
		const fixture = await parent((host) => {
			host.multiple.set(true);
			host.emptiesOnClose.set(true);
		});
		await opened(fixture);
		await userEvent.type(input(), 'zz');
		await userEvent.keyboard('{Escape}');
		await closing(fixture);
		expect(input().value).toBe('');
		const before = fixture.componentInstance.inputChanges.length;
		await reopened(fixture);
		expect(fixture.componentInstance.inputChanges).toHaveLength(before);
	});

	it('shows every item when a controlled reopen interrupts a canceled mirrored-selection clear [cbx-446]', async () => {
		const fixture = await parent((host) => {
			host.open.set(false);
			host.mirrorsValue.set(true);
			host.refusesClears.set(true);
		});
		await opened(fixture, 'open');
		await userEvent.type(input(), 'ap');
		await userEvent.click(get('apple'));
		await closing(fixture);
		await reopened(fixture, 'open');
		expect(input().value).toBe('apple');
		expect(visibleOptions()).toHaveLength(3);
	});

	it('opens blank when the input only mirrors the selection (single, input inside popup) [cbx-453]', async () => {
		const fixture = await parent((host) => {
			host.mirrorsValue.set(true);
		});
		await opened(fixture);
		await userEvent.type(input(), 'ap');
		await until(fixture, () => {
			expect(visibleOptions()).toHaveLength(2);
		});
		await userEvent.click(get('apple'));
		await closing(fixture);
		await reopened(fixture);
		expect(input().value).toBe('');
		expect(visibleOptions()).toHaveLength(3);
	});

	it('keeps an input value set in the same batch as a controlled reopen (input inside popup) [cbx-454]', async () => {
		const fixture = await parent((host) => {
			host.open.set(false);
		});
		await opened(fixture);
		await userEvent.type(input(), 'ap');
		await until(fixture, () => {
			expect(visibleOptions()).toHaveLength(2);
		});
		await userEvent.keyboard('{Escape}');
		await closing(fixture);
		const changes = fixture.componentInstance.inputChanges;
		changes.length = 0;
		await reopened(fixture, 'preset');
		expect(input().value).toBe('banana');
		expect(changes.map((change) => change.reason)).not.toContain('input-clear');
	});

	it('clears a parent-owned query that spells the selected label in another case', async () => {
		const fixture = await parent((host) => {
			host.initial.set('banana');
		});
		await opened(fixture);
		await userEvent.type(input(), 'BANANA');
		await userEvent.keyboard('{Escape}');
		await closing(fixture);
		await reopened(fixture);
		expect(input().value).toBe('');
	});

	it('keeps an initial text the user never changed', async () => {
		const fixture = await own((host) => {
			host.multiple.set(true);
			host.initial.set([]);
			host.text.set('ap');
		});
		await opened(fixture);
		await userEvent.keyboard('{Escape}');
		await closing(fixture);
		const before = fixture.componentInstance.inputChanges.length;
		await reopened(fixture);
		expect(input().value).toBe('ap');
		expect(fixture.componentInstance.inputChanges).toHaveLength(before);
	});

	it('highlights the first item when an arrow key opens it and the parent owns the input value', async () => {
		const fixture = await parent(() => undefined);
		get('trigger').focus();
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(get('apple').hasAttribute('data-highlighted')).toBe(true);
		});
	});

	for (const owner of ['combobox', 'parent'] as const) {
		it(`highlights the first item when an arrow key reopens it and the ${owner} owns the input value`, async () => {
			const fixture = owner === 'combobox' ? await own() : await parent(() => undefined);
			await opened(fixture);
			await userEvent.type(input(), 'an');
			await userEvent.keyboard('{Escape}');
			await closing(fixture);
			get('trigger').focus();
			await userEvent.keyboard('{ArrowDown}');
			await until(fixture, () => {
				expect(input().value).toBe('');
				expect(visibleOptions()).toHaveLength(3);
				expect(get('apple').hasAttribute('data-highlighted')).toBe(true);
			});
		});
	}

	it('keeps an initial text the user never changed when it starts open', async () => {
		const fixture = await own((host) => {
			host.text.set('ap');
			host.startsOpen.set(true);
		});
		await until(fixture, () => {
			expect(get('popup').checkVisibility()).toBe(true);
		});
		input().focus();
		await userEvent.keyboard('{Escape}');
		await closing(fixture);
		await reopened(fixture);
		expect(input().value).toBe('ap');
	});

	it('keeps text typed while closing when the parent owns the input value', async () => {
		const fixture = await parent(() => undefined);
		await opened(fixture);
		await userEvent.type(input(), 'an');
		await userEvent.keyboard('{Escape}');
		await closing(fixture);
		input().focus();
		await userEvent.keyboard('a');
		await until(fixture, () => {
			expect(get('popup').hasAttribute('data-ending-style')).toBe(false);
		});
		await settle(fixture);
		expect(input().value).toBe('ana');
		expect(fixture.componentInstance.inputValue()).toBe('ana');
	});
});
