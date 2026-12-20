import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { type BrnSelectItems, type BrnSelectItemsMounted, BrnSelectImports, provideBrnSelectConfig } from '../index';
import { get, settle } from './brn-select-testing.test';

interface Option {
	readonly value: string;
	readonly text: string;
	readonly disabled: boolean;
}

function option(value: string, text = value, disabled = false): Option {
	return { value, text, disabled };
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="reset" (click)="value.set(null)">Reset</button>
		<button data-testid="set-car" (click)="value.set('car')">Set car</button>
		<div
			brnSelect
			[value]="value()"
			[items]="items()"
			[readOnly]="readOnly()"
			[itemsMounted]="itemsMounted()"
			(valueChange)="changed($event)"
		>
			<button brnSelectTrigger data-testid="trigger"><brn-select-value data-testid="value" /></button>
			<div brnSelectPopup *brnSelectPortal>
				@for (item of options(); track item.value) {
					<div brnSelectItem [value]="item.value" [disabled]="item.disabled">{{ item.text }}</div>
				}
			</div>
		</div>
		<button data-testid="outside">outside</button>
	`,
})
class TypeaheadHost {
	public readonly value = signal<string | null>(null);
	public readonly items = signal<BrnSelectItems | undefined>(undefined);
	public readonly readOnly = signal(false);
	public readonly itemsMounted = signal<BrnSelectItemsMounted | undefined>(undefined);
	public readonly options = signal<readonly Option[]>([]);
	public readonly changes: unknown[] = [];

	public changed(value: unknown): void {
		this.changes.push(value);
		this.value.set(typeof value === 'string' ? value : null);
	}
}

type Fixture = ComponentFixture<TypeaheadHost>;

async function render(setup: (host: TypeaheadHost) => void): Promise<Fixture> {
	const fixture = TestBed.createComponent(TypeaheadHost);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

function shown(): string {
	return (get('value').textContent ?? '').trim();
}

async function type(fixture: Fixture, keys: string): Promise<void> {
	await userEvent.keyboard(keys);
	await settle(fixture);
}

async function focusTrigger(fixture: Fixture): Promise<void> {
	get('trigger').focus();
	await settle(fixture);
}

function mountedOptions(): HTMLElement[] {
	return Array.from(document.querySelectorAll<HTMLElement>('[role="option"]'));
}

describe('<Select.Root /> typeahead on the closed trigger', () => {
	it('does not commit a value with typeahead on a closed trigger [sel-248]', async () => {
		const fixture = await render((host) => {
			host.readOnly.set(true);
			host.options.set([option('apple'), option('banana')]);
		});

		await focusTrigger(fixture);
		await type(fixture, 'b');

		expect(fixture.componentInstance.changes.length).toBe(0);
		expect(shown()).toBe('');
	});

	it('starts a new search after focus leaves the select [sel-304]', async () => {
		const fixture = await render((host) => host.options.set([option('apple'), option('banana'), option('avocado')]));

		await focusTrigger(fixture);
		await type(fixture, 'b');
		expect(shown()).toBe('banana');

		get('outside').focus();
		get('trigger').focus();
		await settle(fixture);
		await type(fixture, 'a');
		expect(shown()).toBe('avocado');
	});

	it('skips disabled items and commits the next match via typeahead on a closed trigger [sel-306]', async () => {
		const fixture = await render((host) => host.options.set([option('apricot', 'apricot', true), option('avocado')]));

		await focusTrigger(fixture);
		await type(fixture, 'a');
		expect(shown()).toBe('avocado');
	});

	it('commits typeahead on a closed trigger when items are provided [sel-307]', async () => {
		const fixture = await render((host) => {
			host.items.set({ apple: 'Apple', cherry: 'Cherry' });
			host.options.set([option('apple', 'Apple'), option('cherry', 'Cherry')]);
		});

		await focusTrigger(fixture);
		await type(fixture, 'c');
		expect(shown()).toBe('Cherry');
		expect(get('trigger').getAttribute('aria-expanded')).toBe('false');
	});

	it('commits nothing when the only typeahead match is disabled (closed trigger) [sel-308]', async () => {
		const fixture = await render((host) => host.options.set([option('cherry'), option('banana', 'banana', true)]));

		await focusTrigger(fixture);
		await type(fixture, 'b');
		expect(shown()).toBe('');
	});

	it('does not let a disabled double-letter item block rapid cycling among enabled matches [sel-309]', async () => {
		const fixture = await render((host) =>
			host.options.set([option('aaron', 'aaron', true), option('apple'), option('avocado')]),
		);

		await focusTrigger(fixture);
		await type(fixture, 'a');
		expect(shown()).toBe('apple');
		await type(fixture, 'a');
		expect(shown()).toBe('avocado');
	});

	it('starts from the first match after value reset (closed) [sel-311]', async () => {
		const fixture = await render((host) => host.options.set([option('a1', 'A1'), option('a2', 'A2')]));

		await focusTrigger(fixture);
		await type(fixture, 'a');
		expect(shown()).toBe('a1');

		await userEvent.click(get('reset'));
		await settle(fixture);

		await focusTrigger(fixture);
		await type(fixture, 'a');
		expect(shown()).toBe('a1');
	});

	it('does not jump matches after a closed-state value reset [sel-312]', async () => {
		const fixture = await render((host) => {
			host.value.set('dog');
			host.options.set([option('car'), option('cat'), option('dog')]);
		});
		expect(shown()).toBe('dog');

		await userEvent.click(get('set-car'));
		await settle(fixture);
		expect(shown()).toBe('car');

		await focusTrigger(fixture);
		await type(fixture, 'c');
		expect(shown()).toBe('cat');

		await type(fixture, 'a');
		expect(shown()).toBe('cat');
	});
});

describe('<Select.Root /> prop: itemsMounted', () => {
	const fruit = [option('apple'), option('banana')];

	it('defaults to on-focus: the items mount hidden when the trigger is first focused, and stay', async () => {
		const fixture = await render((host) => host.options.set(fruit));
		expect(mountedOptions().length).toBe(0);

		await focusTrigger(fixture);
		expect(mountedOptions().length).toBe(2);
		expect(mountedOptions().some((item) => item.checkVisibility())).toBe(false);

		get('outside').focus();
		await settle(fixture);
		expect(mountedOptions().length).toBe(2);
	});

	it('on-open: the items are not mounted by focus, so typing on the closed trigger commits nothing', async () => {
		const fixture = await render((host) => {
			host.itemsMounted.set('on-open');
			host.options.set(fruit);
		});

		await focusTrigger(fixture);
		await type(fixture, 'b');

		expect(mountedOptions().length).toBe(0);
		expect(fixture.componentInstance.changes).toEqual([]);
	});

	it('on-open: the items leave the page again when the popup has closed', async () => {
		const fixture = await render((host) => {
			host.itemsMounted.set('on-open');
			host.options.set(fruit);
		});

		await userEvent.click(get('trigger'));
		await settle(fixture);
		expect(mountedOptions().length).toBe(2);
		await userEvent.keyboard('{Escape}');
		await settle(fixture, 50);

		expect(mountedOptions().length).toBe(0);
	});

	it('always: the items are mounted hidden before the trigger was ever focused', async () => {
		await render((host) => {
			host.itemsMounted.set('always');
			host.options.set(fruit);
		});

		expect(mountedOptions().length).toBe(2);
		expect(mountedOptions().some((item) => item.checkVisibility())).toBe(false);
	});

	it('follows a change of the input: on-open after on-focus unmounts the kept items', async () => {
		const fixture = await render((host) => host.options.set(fruit));
		await focusTrigger(fixture);
		expect(mountedOptions().length).toBe(2);

		fixture.componentInstance.itemsMounted.set('on-open');
		await settle(fixture);

		expect(mountedOptions().length).toBe(0);
	});

	describe('config', () => {
		beforeEach(() => {
			TestBed.configureTestingModule({ providers: [provideBrnSelectConfig({ itemsMounted: 'on-open' })] });
		});

		it('takes the default from the provided config', async () => {
			const fixture = await render((host) => host.options.set(fruit));

			await focusTrigger(fixture);

			expect(mountedOptions().length).toBe(0);
		});

		it('lets the input win over the provided config', async () => {
			const fixture = await render((host) => {
				host.itemsMounted.set('on-focus');
				host.options.set(fruit);
			});

			await focusTrigger(fixture);

			expect(mountedOptions().length).toBe(2);
		});
	});
});
