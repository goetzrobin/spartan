import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import {
	type BrnSelectHighlightDetails,
	BrnSelectImports,
	type BrnSelectItemEquality,
	type BrnSelectItemToString,
} from '../index';
import { accessible, get, settle, until } from './brn-select-testing.test';

interface Option {
	readonly key: string;
	readonly value: unknown;
	readonly text: string;
	readonly label: string | undefined;
	readonly disabled: boolean;
}

function option(value: string, text = value, extra: { label?: string; disabled?: boolean } = {}): Option {
	return { key: value, value, text, label: extra.label, disabled: extra.disabled ?? false };
}

function objectOption(key: string, value: unknown, text: string): Option {
	return { key, value, text, label: undefined, disabled: false };
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="toggle" (click)="disabled.set(!disabled())">toggle</button>
		<button data-testid="clear" (click)="value.set(null)">Clear</button>
		<button data-testid="reorder" (click)="reorder()">Reorder</button>
		<div
			brnSelect
			[id]="id()"
			[value]="value()"
			[defaultValue]="initial()"
			[defaultOpen]="defaultOpen()"
			[alignItemWithTrigger]="alignItemWithTrigger()"
			[disabled]="disabled()"
			[readOnly]="readOnly()"
			[highlightItemOnHover]="highlightItemOnHover()"
			[isItemEqualToValue]="isItemEqualToValue()"
			[itemToStringLabel]="itemToStringLabel()"
			[itemToStringValue]="itemToStringValue()"
			(valueChange)="onValueChange($event)"
			(valueChangeDetails)="changeEvents.push($event.event)"
			(openChange)="openChanges.push($event)"
			(itemHighlighted)="highlights.push($event)"
		>
			<button brnSelectTrigger data-testid="trigger"><brn-select-value data-testid="value" /></button>
			<div brnSelectPopup *brnSelectPortal>
				@for (item of options(); track item.key) {
					<div
						brnSelectItem
						[value]="item.value"
						[label]="item.label"
						[disabled]="item.disabled"
						(click)="clicks.push(item.key)"
					>
						<span brnSelectItemText>{{ item.text }}</span>
					</div>
				}
			</div>
		</div>
		<button data-testid="outside">outside</button>
	`,
})
class RootHost {
	public readonly id = signal<string | undefined>(undefined);
	public readonly value = signal<unknown>(undefined);
	public readonly follows = signal(false);
	public readonly initial = signal<unknown>(null);
	public readonly defaultOpen = signal(false);
	public readonly disabled = signal(false);
	public readonly readOnly = signal(false);
	public readonly highlightItemOnHover = signal(true);
	public readonly alignItemWithTrigger = signal(true);
	public readonly isItemEqualToValue = signal<BrnSelectItemEquality | undefined>(undefined);
	public readonly itemToStringLabel = signal<BrnSelectItemToString | undefined>(undefined);
	public readonly itemToStringValue = signal<BrnSelectItemToString | undefined>(undefined);
	public readonly options = signal<readonly Option[]>([option('a'), option('b')]);
	public readonly changes: unknown[] = [];
	public readonly changeEvents: Event[] = [];
	public readonly openChanges: boolean[] = [];
	public readonly highlights: BrnSelectHighlightDetails[] = [];
	public readonly clicks: string[] = [];

	public list(options: readonly Option[]): void {
		this.options.set(options);
	}

	public onValueChange(value: unknown): void {
		this.changes.push(value);
		if (this.follows()) this.value.set(value);
	}

	public reorder(): void {
		this.options.update((options) => [...options.slice(-1), ...options.slice(0, -1)]);
	}
}

type Fixture = ComponentFixture<RootHost>;

const COUNTRIES = [
	{ country: 'United States', code: 'US' },
	{ country: 'Canada', code: 'CA' },
];

async function render(setup: (host: RootHost) => void = () => undefined): Promise<Fixture> {
	const fixture = TestBed.createComponent(RootHost);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

function queryItem(name: string): HTMLElement | null {
	return (
		Array.from(document.querySelectorAll<HTMLElement>('[role="option"]')).find(
			(candidate) => (candidate.textContent ?? '').trim() === name,
		) ?? null
	);
}

function item(name: string): HTMLElement {
	const found = queryItem(name);
	if (found === null) throw new Error(`no option named "${name}"`);
	return found;
}

function listbox(): HTMLElement | null {
	return accessible('listbox');
}

function mouse(type: string, target: Element, detail = 0): void {
	target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, detail }));
}

async function fireClick(fixture: Fixture, target: Element): Promise<void> {
	mouse('click', target);
	await settle(fixture);
}

async function waitForListbox(fixture: Fixture): Promise<void> {
	await until(fixture, () => {
		expect(listbox()).not.toBeNull();
	});
}

async function waitForNoListbox(fixture: Fixture): Promise<void> {
	await until(fixture, () => {
		expect(listbox()).toBeNull();
	});
}

function triggerText(): string {
	return (get('trigger').textContent ?? '').trim();
}

function valueText(): string {
	return (get('value').textContent ?? '').trim();
}

describe('<Select.Root />', () => {
	describe('prop: defaultValue', () => {
		it('should select the item by default [sel-184]', async () => {
			const fixture = await render((host) => {
				host.initial.set('b');
			});

			await fireClick(fixture, get('trigger'));
			await waitForListbox(fixture);

			expect(item('b').getAttribute('data-selected')).toBe('');
		});
	});

	describe('prop: value', () => {
		it('should select the item specified by the value prop [sel-185]', async () => {
			const fixture = await render((host) => {
				host.value.set('b');
			});

			await fireClick(fixture, get('trigger'));
			await waitForListbox(fixture);

			expect(item('b').getAttribute('data-selected')).toBe('');
		});

		it('should update the selected item when the value prop changes [sel-187]', async () => {
			const fixture = await render((host) => {
				host.value.set('a');
			});

			await fireClick(fixture, get('trigger'));
			await waitForListbox(fixture);

			expect(item('a').getAttribute('data-selected')).toBe('');

			fixture.componentInstance.value.set('b');
			await settle(fixture);

			expect(item('b').getAttribute('data-selected')).toBe('');
			expect(item('a').hasAttribute('data-selected')).toBe(false);
		});

		it('should not update the internal value if the controlled value prop does not change [sel-191]', async () => {
			const fixture = await render((host) => {
				host.value.set('a');
			});
			const trigger = get('trigger');

			expect(triggerText()).toBe('a');

			await userEvent.click(trigger);
			await waitForListbox(fixture);
			await userEvent.click(item('b'));
			await settle(fixture);

			expect(fixture.componentInstance.changes).toEqual(['b']);
			expect(triggerText()).toBe('a');

			await waitForNoListbox(fixture);

			await userEvent.click(trigger);
			await waitForListbox(fixture);

			expect(item('a').hasAttribute('data-selected')).toBe(true);
			expect(item('b').hasAttribute('data-selected')).toBe(false);
		});

		it('updates <Select.Value /> label when the value prop changes before the popup opens [sel-192]', async () => {
			const fixture = await render((host) => {
				host.value.set('b');
			});

			expect(triggerText()).toBe('b');

			fixture.componentInstance.value.set('a');
			await settle(fixture);

			expect(triggerText()).toBe('a');
		});
	});

	describe('prop: itemToStringLabel', () => {
		it('uses itemToStringLabel for trigger text when value is object [sel-196]', async () => {
			await render((host) => {
				host.initial.set(COUNTRIES[1]);
				host.itemToStringLabel.set((entry: { country: string }) => entry.country);
				host.itemToStringValue.set((entry: { code: string }) => entry.code);
				host.list(COUNTRIES.map((entry) => objectOption(entry.code, entry, entry.country)));
			});

			expect(triggerText()).toBe('Canada');
		});

		it('updates trigger text with itemToStringLabel after selecting object item [sel-197]', async () => {
			const fixture = await render((host) => {
				host.defaultOpen.set(true);
				host.itemToStringLabel.set((entry: { country: string }) => entry.country);
				host.itemToStringValue.set((entry: { code: string }) => entry.code);
				host.list(COUNTRIES.map((entry) => objectOption(entry.code, entry, entry.country)));
			});
			await waitForListbox(fixture);

			await userEvent.click(item('Canada'));
			await settle(fixture);

			expect(triggerText()).toBe('Canada');
		});
	});

	describe('prop: onValueChange', () => {
		it('should call onValueChange when an item is selected [sel-198]', async () => {
			const fixture = await render((host) => {
				host.value.set('');
				host.follows.set(true);
			});

			await userEvent.click(get('trigger'));
			await waitForListbox(fixture);
			const b = item('b');
			await settle(fixture, 200);

			await userEvent.click(b);
			await settle(fixture);

			expect(fixture.componentInstance.changes[0]).toBe('b');
		});

		it('is not called twice on select [sel-199]', async () => {
			const fixture = await render();

			await userEvent.click(get('trigger'));
			await waitForListbox(fixture);
			const b = item('b');
			await settle(fixture, 200);

			await userEvent.click(b);
			await settle(fixture);

			expect(fixture.componentInstance.changes.length).toBe(1);
		});
	});

	describe('prop: defaultOpen', () => {
		it('should open the select by default [sel-200]', async () => {
			const fixture = await render((host) => {
				host.defaultOpen.set(true);
			});
			await waitForListbox(fixture);

			const popup = get('trigger').ownerDocument.querySelector<HTMLElement>('[role="listbox"]');
			expect(popup?.checkVisibility()).toBe(true);
			expect(popup?.hasAttribute('aria-orientation')).toBe(false);
		});

		it('should select an item and close when clicked while opened by default [sel-201]', async () => {
			const fixture = await render((host) => {
				host.defaultOpen.set(true);
			});
			await waitForListbox(fixture);

			expect(listbox()?.checkVisibility()).toBe(true);

			const b = item('b');
			mouse('mousemove', b);
			await userEvent.click(b);
			await settle(fixture);

			expect(fixture.componentInstance.changes).toEqual(['b']);
			await waitForNoListbox(fixture);
		});
	});

	describe('prop: disabled', () => {
		it('sets the disabled state [sel-240]', async () => {
			const fixture = await render((host) => {
				host.initial.set('b');
				host.disabled.set(true);
			});
			const trigger = get('trigger');

			expect(trigger.hasAttribute('disabled')).toBe(true);
			expect(trigger.hasAttribute('data-disabled')).toBe(true);

			await userEvent.keyboard('{Tab}');
			expect(document.activeElement).not.toBe(trigger);

			await userEvent.click(trigger, { force: true });
			await settle(fixture);

			expect(fixture.componentInstance.openChanges.length).toBe(0);
		});

		it('updates the disabled state when the disabled prop changes [sel-241]', async () => {
			const fixture = await render((host) => {
				host.initial.set('b');
				host.disabled.set(true);
			});
			const trigger = get('trigger');

			expect(trigger.hasAttribute('disabled')).toBe(true);
			expect(trigger.hasAttribute('data-disabled')).toBe(true);

			await userEvent.keyboard('{Tab}');
			expect(document.activeElement).not.toBe(trigger);

			await userEvent.click(trigger, { force: true });
			await settle(fixture);
			expect(fixture.componentInstance.openChanges.length).toBe(0);

			await userEvent.click(get('toggle'));
			await settle(fixture);

			expect(trigger.hasAttribute('disabled')).toBe(false);
			expect(trigger.hasAttribute('data-disabled')).toBe(false);

			get('reorder').focus();
			await userEvent.keyboard('{Tab}');
			expect(document.activeElement).toBe(trigger);

			await userEvent.click(trigger);
			await until(fixture, () => {
				expect(fixture.componentInstance.openChanges.length).toBe(1);
			});
		});
	});

	describe('prop: readOnly', () => {
		it('sets the readOnly state [sel-242]', async () => {
			await render((host) => {
				host.initial.set('b');
				host.readOnly.set(true);
			});
			const trigger = get('trigger');

			expect(trigger.getAttribute('aria-readonly')).toBe('true');
			expect(trigger.hasAttribute('data-readonly')).toBe(true);

			get('reorder').focus();
			await userEvent.keyboard('{Tab}');
			expect(document.activeElement).toBe(trigger);
		});

		it('opens the popup when clicked [sel-243]', async () => {
			const fixture = await render((host) => {
				host.readOnly.set(true);
			});

			await userEvent.click(get('trigger'));
			await waitForListbox(fixture);

			expect(listbox()?.getAttribute('aria-readonly')).toBe('true');
			expect(fixture.componentInstance.openChanges.length).toBe(1);
		});

		it('does not commit a value when an item is clicked in a popup the user opened [sel-246]', async () => {
			const fixture = await render((host) => {
				host.readOnly.set(true);
			});

			await userEvent.click(get('trigger'));
			await waitForListbox(fixture);
			const b = item('b');
			await userEvent.click(b);
			await settle(fixture);

			expect(fixture.componentInstance.changes.length).toBe(0);
			expect(b.hasAttribute('data-selected')).toBe(false);
			expect(valueText()).toBe('');
		});

		it('does not commit a value with Enter on a highlighted item [sel-247]', async () => {
			const fixture = await render((host) => {
				host.readOnly.set(true);
			});

			get('trigger').focus();
			await userEvent.keyboard('{ArrowDown}');
			await waitForListbox(fixture);
			await userEvent.keyboard('{Enter}');
			await settle(fixture);

			expect(fixture.componentInstance.changes.length).toBe(0);
			expect(valueText()).toBe('');
		});

		it('moves the highlight with typeahead while the popup is open [sel-249]', async () => {
			const fixture = await render((host) => {
				host.defaultOpen.set(true);
				host.readOnly.set(true);
				host.list([option('apple'), option('banana')]);
			});
			await waitForListbox(fixture);
			const apple = item('apple');
			const banana = item('banana');

			apple.focus();
			await userEvent.keyboard('b');

			await until(fixture, () => {
				expect(banana.hasAttribute('data-highlighted')).toBe(true);
			});
			expect(fixture.componentInstance.changes.length).toBe(0);
			expect(valueText()).toBe('');
		});
	});

	describe('prop: id', () => {
		it('sets the id on the trigger [sel-250]', async () => {
			await render((host) => {
				host.id.set('test-id');
			});

			expect(get('trigger').getAttribute('id')).toBe('test-id');
		});
	});

	describe('typeahead', () => {
		it('matches an item by its label when the rendered text differs [sel-303]', async () => {
			const fixture = await render((host) => {
				host.list([
					option('us', 'Option 1', { label: 'United States' }),
					option('fr', 'Option 2', { label: 'France' }),
					option('ca', 'Option 3', { label: 'Canada' }),
				]);
			});

			get('trigger').focus();
			await userEvent.keyboard('{ArrowDown}');
			await until(fixture, () => {
				expect(document.activeElement).toBe(item('Option 1'));
			});

			await userEvent.keyboard('fr');

			await until(fixture, () => {
				expect(document.activeElement).toBe(item('Option 2'));
			});
		});

		it('does not trigger selection when Space is pressed during text navigation [sel-305]', async () => {
			const fixture = await render((host) => {
				host.defaultOpen.set(true);
				host.list([option('one', 'Item One'), option('two', 'Item Two')]);
			});
			await waitForListbox(fixture);
			const options = Array.from(document.querySelectorAll<HTMLElement>('[role="option"]'));

			options[0]?.focus();
			await userEvent.keyboard('Item T');

			expect(fixture.componentInstance.clicks.length > 0).toBe(false);
			expect(fixture.componentInstance.changes.length > 0).toBe(false);
			await until(fixture, () => {
				expect(document.activeElement).toBe(options[1]);
			});
		});

		it('skips disabled items when highlighting via typeahead on an open popup [sel-310]', async () => {
			const fixture = await render((host) => {
				host.defaultOpen.set(true);
				host.list([option('apricot', 'apricot', { disabled: true }), option('avocado')]);
			});
			await waitForListbox(fixture);
			const apricot = item('apricot');
			const avocado = item('avocado');

			avocado.focus();
			await userEvent.keyboard('a');

			await until(fixture, () => {
				expect(avocado.hasAttribute('data-highlighted')).toBe(true);
			});
			expect(apricot.hasAttribute('data-highlighted')).toBe(false);
		});
	});

	describe('opening', () => {
		it('does not carry an ArrowUp opening over to a later pointer opening [sel-351]', async () => {
			const fixture = await render((host) => {
				host.value.set('b');
				host.follows.set(true);
				host.alignItemWithTrigger.set(false);
				host.list([option('a'), option('b'), option('c')]);
			});
			const trigger = get('trigger');

			trigger.focus();
			await userEvent.keyboard('{ArrowUp}');
			await until(fixture, () => {
				expect(document.activeElement).toBe(item('b'));
			});

			await userEvent.keyboard('{Escape}');
			await until(fixture, () => {
				expect(trigger.getAttribute('aria-expanded')).toBe('false');
			});

			await userEvent.click(get('clear'));
			await userEvent.click(trigger);
			await until(fixture, () => {
				expect(document.activeElement).toBe(listbox());
				expect(listbox()).not.toBeNull();
			});
			await settle(fixture, 50);

			expect(item('c').hasAttribute('data-highlighted')).toBe(false);
		});
	});

	describe('prop: multiple', () => {
		it('should close popup in single select mode [sel-337]', async () => {
			const fixture = await render((host) => {
				host.list([option('a'), option('b'), option('c')]);
			});

			await userEvent.click(get('trigger'));
			await waitForListbox(fixture);

			await userEvent.click(item('a'));

			await waitForNoListbox(fixture);
		});
	});

	describe('prop: isItemEqualToValue', () => {
		it('matches object values using the provided comparator [sel-339]', async () => {
			const users = [
				{ id: 1, name: 'Alice' },
				{ id: 2, name: 'Bob' },
			];
			const fixture = await render((host) => {
				host.value.set({ id: 2, name: 'Bob' });
				host.itemToStringLabel.set((entry: { name: string }) => entry.name);
				host.itemToStringValue.set((entry: { id: number }) => String(entry.id));
				host.isItemEqualToValue.set((entry: { id: number }, value: { id: number }) => entry.id === value.id);
				host.list(users.map((user) => objectOption(String(user.id), user, user.name)));
			});

			expect(triggerText()).toBe('Bob');

			await fireClick(fixture, get('trigger'));

			await until(fixture, () => {
				expect(item('Bob').getAttribute('data-selected')).toBe('');
			});
		});
	});

	describe('prop: onItemHighlighted', () => {
		it('reports a typeahead match as a keyboard highlight [sel-343]', async () => {
			const fixture = await render((host) => {
				host.list([option('apple', 'Apple'), option('banana', 'Banana')]);
			});

			get('trigger').focus();
			await userEvent.keyboard('{ArrowDown}');
			await until(fixture, () => {
				expect(document.activeElement).toBe(item('Apple'));
			});

			fixture.componentInstance.highlights.length = 0;
			await userEvent.keyboard('b');

			await until(fixture, () => {
				expect(fixture.componentInstance.highlights.length).toBe(1);
			});
			expect(fixture.componentInstance.highlights[0]?.value).toBe('banana');
			expect(fixture.componentInstance.highlights[0]?.reason).toBe('keyboard');
		});
	});

	describe('prop: highlightItemOnHover', () => {
		it('highlights an item on mouse move by default [sel-344]', async () => {
			const fixture = await render((host) => {
				host.defaultOpen.set(true);
				host.list([option('a'), option('b'), option('c')]);
			});
			await waitForListbox(fixture);
			const b = item('b');

			await userEvent.hover(b);

			await until(fixture, () => {
				expect(b.hasAttribute('data-highlighted')).toBe(true);
			});
		});

		it('does not highlight items from mouse movement when disabled [sel-346]', async () => {
			const fixture = await render((host) => {
				host.defaultOpen.set(true);
				host.highlightItemOnHover.set(false);
				host.list([option('a'), option('b'), option('c')]);
			});
			await waitForListbox(fixture);
			const b = item('b');

			await userEvent.hover(b);
			await settle(fixture);

			expect(b.hasAttribute('data-highlighted')).toBe(false);
		});

		it('does not remove highlight when mousing out of popup when disabled [sel-347]', async () => {
			const fixture = await render((host) => {
				host.defaultOpen.set(true);
				host.highlightItemOnHover.set(false);
				host.list([option('a'), option('b'), option('c')]);
			});
			await waitForListbox(fixture);
			const a = item('a');

			await userEvent.hover(a);
			const popup = listbox();
			await until(fixture, () => {
				expect(document.activeElement).toBe(popup);
			});

			await userEvent.keyboard('{ArrowDown}');
			await until(fixture, () => {
				expect(a.hasAttribute('data-highlighted')).toBe(true);
			});

			if (popup !== null) await userEvent.unhover(popup);
			await settle(fixture);

			expect(a.hasAttribute('data-highlighted')).toBe(true);
		});
	});

	describe('change event', () => {
		it('reports the click that chose the item as the event of the change', async () => {
			const fixture = await render();
			await userEvent.click(get('trigger'));
			await waitForListbox(fixture);

			const chosen = item('b');
			await userEvent.click(chosen);
			await settle(fixture);

			const [event] = fixture.componentInstance.changeEvents;
			expect(event?.type).toBe('click');
			expect(event?.target instanceof Node && chosen.contains(event.target)).toBe(true);
			expect(event?.isTrusted).toBe(true);
		});
	});
});
