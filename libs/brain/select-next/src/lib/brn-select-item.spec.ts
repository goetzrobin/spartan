import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { get, settle, until } from './brn-select-testing.test';

interface Option {
	readonly value: string;
	readonly label: string;
	readonly disabled: boolean;
}

function option(value: string, label = value, disabled = false): Option {
	return { value, label, disabled };
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnSelect
			[open]="open()"
			[defaultOpen]="defaultOpen()"
			[defaultValue]="initial()"
			[disabled]="disabled()"
			[highlightItemOnHover]="highlightItemOnHover()"
			(valueChange)="changes.push($event)"
		>
			<button brnSelectTrigger data-testid="trigger"><brn-select-value data-testid="value" /></button>
			<div brnSelectPopup *brnSelectPortal>
				@for (item of options(); track item.value) {
					<div brnSelectItem [value]="item.value" [disabled]="item.disabled" (click)="clicks.push(item.value)">
						{{ item.label }}
					</div>
				}
			</div>
		</div>
	`,
})
class ItemHost {
	public readonly open = signal<boolean | undefined>(undefined);
	public readonly defaultOpen = signal(false);
	public readonly initial = signal<string | null>(null);
	public readonly disabled = signal(false);
	public readonly highlightItemOnHover = signal(true);
	public readonly options = signal<readonly Option[]>([option('one'), option('two')]);
	public readonly changes: unknown[] = [];
	public readonly clicks: string[] = [];
}

type Fixture = ComponentFixture<ItemHost>;

async function render(setup: (host: ItemHost) => void = () => undefined): Promise<Fixture> {
	const fixture = TestBed.createComponent(ItemHost);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

function item(name: string): HTMLElement {
	const found = Array.from(document.querySelectorAll<HTMLElement>('[role="option"]')).find(
		(candidate) => (candidate.textContent ?? '').trim() === name,
	);
	if (found === undefined) throw new Error(`no option named "${name}"`);
	return found;
}

function listbox(): HTMLElement | null {
	return document.querySelector<HTMLElement>('[role="listbox"]');
}

function mouse(type: string, target: Element, detail = 0): void {
	target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, detail }));
}

function pointerEvent(type: string, target: Element): void {
	target.dispatchEvent(
		new PointerEvent(type, { bubbles: type !== 'pointerenter', cancelable: true, pointerType: 'mouse', button: 0 }),
	);
}

async function clickTrigger(fixture: Fixture): Promise<void> {
	mouse('click', get('trigger'));
	await settle(fixture);
}

async function waitForListbox(fixture: Fixture): Promise<void> {
	await until(fixture, () => {
		expect(listbox()).not.toBeNull();
	});
}

function value(): string {
	return (get('value').textContent ?? '').trim();
}

describe('<Select.Item />', () => {
	it('should select the item and close popup when clicked [sel-93]', async () => {
		const fixture = await render((host) => {
			host.options.set([option('one')]);
		});

		expect(value()).toBe('');

		await clickTrigger(fixture);
		await waitForListbox(fixture);

		mouse('click', item('one'));
		await settle(fixture);

		expect(value()).toBe('one');
		await until(fixture, () => {
			expect(listbox()).toBeNull();
		});
	});

	it('navigating with keyboard should focus item [sel-94]', async () => {
		const fixture = await render((host) => {
			host.options.set([option('one'), option('two'), option('three')]);
		});

		await clickTrigger(fixture);
		await waitForListbox(fixture);

		await until(fixture, () => {
			expect(document.activeElement).toBe(item('one'));
		});

		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(document.activeElement).toBe(item('two'));
		});

		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(document.activeElement).toBe(item('three'));
		});
	});

	it('should select item when Enter key is pressed [sel-95]', async () => {
		const fixture = await render();

		await clickTrigger(fixture);
		await waitForListbox(fixture);
		await until(fixture, () => {
			expect(document.activeElement).toBe(item('one'));
		});

		await userEvent.keyboard('{ArrowDown}');
		await userEvent.keyboard('{ArrowDown}');
		await userEvent.keyboard('{Enter}');

		await until(fixture, () => {
			expect(value()).toBe('two');
		});
	});

	it('should focus disabled items [sel-96]', async () => {
		const fixture = await render((host) => {
			host.options.set([option('one'), option('two', 'two', true)]);
		});

		get('trigger').focus();
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(document.activeElement).toBe(item('one'));
		});

		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(document.activeElement).toBe(item('two'));
		});
	});

	it('should not select disabled item [sel-97]', async () => {
		const fixture = await render((host) => {
			host.options.set([option('one'), option('two', 'two', true)]);
		});

		await userEvent.click(get('trigger'));
		await waitForListbox(fixture);
		await userEvent.click(item('two'), { force: true });
		await settle(fixture);

		expect(fixture.componentInstance.changes).toEqual([]);
		expect(value()).toBe('');
		expect(listbox()).not.toBeNull();
	});

	it('should not select disabled item when Enter is pressed [sel-98]', async () => {
		const fixture = await render((host) => {
			host.options.set([option('one'), option('two', 'two', true)]);
		});

		get('trigger').focus();
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(document.activeElement).toBe(item('one'));
		});

		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(document.activeElement).toBe(item('two'));
		});

		await userEvent.keyboard('{Enter}');
		await settle(fixture);

		expect(fixture.componentInstance.changes).toEqual([]);
		expect(value()).toBe('');
	});

	it('should call onClick exactly once for a regular click [sel-100]', async () => {
		const fixture = await render();

		await clickTrigger(fixture);
		await waitForListbox(fixture);

		mouse('click', item('one'));
		await settle(fixture);

		expect(value()).toBe('one');
		expect(fixture.componentInstance.clicks).toEqual(['one']);
	});

	it('should select an unhighlighted item with the mouse [sel-101]', async () => {
		const fixture = await render((host) => {
			host.defaultOpen.set(true);
			host.highlightItemOnHover.set(false);
		});
		await waitForListbox(fixture);

		const two = item('two');
		expect(two.hasAttribute('data-highlighted')).toBe(false);

		pointerEvent('pointerdown', two);
		mouse('mousedown', two);
		mouse('mouseup', two);
		mouse('click', two, 1);

		await until(fixture, () => {
			expect(value()).toBe('two');
		});
	});

	it('should highlight a hovered item and commit it with a mouse click [sel-102]', async () => {
		const fixture = await render((host) => {
			host.options.set([option('one'), option('two'), option('three')]);
		});
		const trigger = get('trigger');

		pointerEvent('pointerdown', trigger);
		mouse('mousedown', trigger);
		pointerEvent('pointerup', trigger);
		mouse('mouseup', trigger);
		mouse('click', trigger, 1);
		await settle(fixture);
		await waitForListbox(fixture);

		const two = item('two');
		pointerEvent('pointerenter', two);
		two.dispatchEvent(
			new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', movementX: 1, movementY: 1 }),
		);
		mouse('mousemove', two);
		await until(fixture, () => {
			expect(two.hasAttribute('data-highlighted')).toBe(true);
		});

		pointerEvent('pointerdown', two);
		mouse('mousedown', two);
		pointerEvent('pointerup', two);
		mouse('mouseup', two);
		mouse('click', two);
		await settle(fixture);

		expect(fixture.componentInstance.changes).toEqual(['two']);
		await until(fixture, () => {
			expect(value()).toBe('two');
		});
	});

	it('should ignore an unhighlighted item with a generic virtual click [sel-103]', async () => {
		const fixture = await render((host) => {
			host.defaultOpen.set(true);
			host.highlightItemOnHover.set(false);
		});
		await waitForListbox(fixture);

		const two = item('two');
		expect(two.hasAttribute('data-highlighted')).toBe(false);

		mouse('click', two, 0);
		await settle(fixture);

		expect(value()).toBe('');
	});

	it('should focus the selected item upon opening the popup [sel-104]', async () => {
		const fixture = await render((host) => {
			host.options.set([option('one'), option('two'), option('three')]);
		});

		await clickTrigger(fixture);
		await waitForListbox(fixture);
		await userEvent.click(item('three'));
		await until(fixture, () => {
			expect(listbox()).toBeNull();
		});

		await clickTrigger(fixture);

		await until(fixture, () => {
			expect(document.activeElement).toBe(item('three'));
		});
	});

	it('should allow pointer click after a typeahead sequence that ends with Space [sel-105]', async () => {
		const fixture = await render((host) => {
			host.defaultOpen.set(true);
			host.options.set([option('one', 'Item One'), option('two', 'Item Two')]);
		});
		await waitForListbox(fixture);

		item('Item One').focus();
		await userEvent.keyboard('item t ');

		await until(fixture, () => {
			expect(document.activeElement).toBe(item('Item Two'));
		});

		await userEvent.click(item('Item Two'));

		await until(fixture, () => {
			expect(value()).toBe('two');
		});
	});

	describe('style hooks', () => {
		it('should apply data-highlighted attribute when item is highlighted [sel-120]', async () => {
			const fixture = await render((host) => {
				host.initial.set('a');
				host.options.set([option('a'), option('b')]);
			});

			await clickTrigger(fixture);
			await waitForListbox(fixture);

			await until(fixture, () => {
				expect(item('a').getAttribute('data-highlighted')).toBe('');
			});
			expect(item('b').hasAttribute('data-highlighted')).toBe(false);

			await userEvent.keyboard('{ArrowDown}');
			await settle(fixture);

			expect(item('a').hasAttribute('data-highlighted')).toBe(false);
			expect(item('b').getAttribute('data-highlighted')).toBe('');
		});

		it('should apply data-selected attribute when item is selected [sel-121]', async () => {
			const fixture = await render((host) => {
				host.options.set([option('a'), option('b')]);
			});

			await clickTrigger(fixture);
			await waitForListbox(fixture);

			mouse('click', item('a'));
			await settle(fixture);
			await until(fixture, () => {
				expect(listbox()).toBeNull();
			});

			await clickTrigger(fixture);

			await until(fixture, () => {
				expect(item('a').getAttribute('data-selected')).toBe('');
			});
			expect(item('b').hasAttribute('data-selected')).toBe(false);
		});
	});
});
