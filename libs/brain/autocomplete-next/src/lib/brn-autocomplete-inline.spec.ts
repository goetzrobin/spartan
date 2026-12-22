import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnComboboxAutoHighlightInput } from '@spartan-ng/brain/combobox-next';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnAutocompleteImports } from '../index';
import { get, input, option, settle, until } from './brn-autocomplete-testing.test';

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div data-testid="outer" (keydown)="outerKeys.push($any($event).key)">
			<div
				brnAutocomplete
				inline
				[autoHighlight]="autoHighlight()"
				[keepHighlight]="keepHighlight()"
				(openChangeDetails)="openChanges.push($event)"
			>
				<input brnAutocompleteInput data-testid="input" />
				<button brnAutocompleteTrigger type="button" data-testid="trigger">open</button>
				<div brnAutocompleteList data-testid="list">
					@for (item of items(); track item) {
						<div brnAutocompleteItem [value]="item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
		<button type="button" data-testid="outside">Blur target</button>
	`,
})
class InlineHost {
	public readonly items = signal<readonly string[]>([]);
	public readonly autoHighlight = signal<BrnComboboxAutoHighlightInput>(true);
	public readonly keepHighlight = signal(false);
	public readonly outerKeys: string[] = [];
	public readonly openChanges: BrnPopoverChangeDetails[] = [];
}

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete [inline]="inline()" autoHighlight (openChangeDetails)="openChanges.push($event)">
			<input brnAutocompleteInput data-testid="input" />
			@if (inline()) {
				<div brnAutocompleteList data-testid="list">
					@for (item of items(); track item) {
						<div brnAutocompleteItem [value]="item">{{ item }}</div>
					}
				</div>
			} @else {
				<div brnAutocompletePopup *brnAutocompletePortal>
					<div brnAutocompleteList data-testid="list">
						@for (item of items(); track item) {
							<div brnAutocompleteItem [value]="item">{{ item }}</div>
						}
					</div>
				</div>
			}
		</div>
	`,
})
class ToggleHost {
	public readonly inline = signal(false);
	public readonly items = signal<readonly string[]>(['apple', 'banana']);
	public readonly openChanges: BrnPopoverChangeDetails[] = [];
}

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete [inline]="inline()" (openChangeDetails)="openChanges.push($event)">
			<input brnAutocompleteInput data-testid="input" />
			<div brnAutocompletePopup *brnAutocompletePortal>
				<div brnAutocompleteList>
					<div brnAutocompleteItem value="apple">apple</div>
				</div>
			</div>
		</div>
	`,
})
class PopupHost {
	public readonly inline = signal(false);
	public readonly openChanges: BrnPopoverChangeDetails[] = [];
}

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete inline autoHighlight>
			@if (showInput()) {
				<input brnAutocompleteInput data-testid="input" />
			}
			<div brnAutocompleteList>
				@for (item of items(); track item) {
					<div brnAutocompleteItem [value]="item">{{ item }}</div>
				}
			</div>
		</div>
	`,
})
class RemovableInputHost {
	public readonly showInput = signal(true);
	public readonly items = signal<readonly string[]>([]);
}

describe('BrnAutocomplete inline', () => {
	let fixture: ComponentFixture<InlineHost>;

	async function create(setup: (host: InlineHost) => void = () => undefined): Promise<InlineHost> {
		fixture = TestBed.createComponent(InlineHost);
		setup(fixture.componentInstance);
		await settle(fixture);
		return fixture.componentInstance;
	}

	function highlighted(name: string): boolean {
		return option(name).hasAttribute('data-highlighted');
	}

	afterEach(() => {
		fixture.destroy();
	});

	it('highlights asynchronous results while an inline input stays focused [ac-41]', async () => {
		const host = await create();
		await userEvent.type(input(), '32');
		host.items.set(['32']);
		await until(fixture, () => {
			expect(highlighted('32')).toBe(true);
		});
		expect(input().getAttribute('aria-activedescendant')).toBe(option('32').id);
	});

	it.each([true, 'always'] as const)(
		'handles asynchronous results after an inline input blurs with autoHighlight=%s [ac-42]',
		async (autoHighlight) => {
			const host = await create((component) => {
				component.autoHighlight.set(autoHighlight);
			});
			await userEvent.type(input(), '32');
			await userEvent.click(get('outside'));
			host.items.set(['32']);
			await settle(fixture);

			expect(highlighted('32')).toBe(autoHighlight === 'always');
			expect(input().getAttribute('aria-activedescendant')).toBe(autoHighlight === 'always' ? option('32').id : null);
		},
	);

	it('keeps the latest pointer highlight on outside blur when behavior is "always" [ac-39]', async () => {
		await create((component) => {
			component.items.set(['apple', 'banana', 'cherry']);
			component.autoHighlight.set('always');
			component.keepHighlight.set(true);
		});
		input().focus();
		await settle(fixture);
		await userEvent.hover(option('banana'));
		await until(fixture, () => {
			expect(highlighted('banana')).toBe(true);
		});
		expect(input().getAttribute('aria-activedescendant')).toBe(option('banana').id);

		get('outside').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
		input().blur();
		get('outside').focus();
		await settle(fixture);

		expect(highlighted('banana')).toBe(true);
		expect(input().getAttribute('aria-activedescendant')).toBe(option('banana').id);
		expect(highlighted('apple')).toBe(false);
	});

	it('bubbles Escape key when rendered inline without Positioner/Popup', async () => {
		const host = await create((component) => {
			component.items.set(['a', 'b']);
		});
		await userEvent.click(input());
		await userEvent.keyboard('{Escape}');

		expect(host.outerKeys.filter((key) => key === 'Escape')).toHaveLength(1);
	});

	it('does not open the popup from the trigger while the list is inline', async () => {
		const host = await create((component) => {
			component.items.set(['apple']);
		});
		await userEvent.click(get('trigger'));
		await settle(fixture);

		expect(host.openChanges).toEqual([]);
	});

	it('keeps the input expanded when rendered inline without the `open` prop', async () => {
		const host = await create((component) => {
			component.items.set(['apple', 'banana']);
		});
		const listbox = get('list');

		expect(input().getAttribute('aria-expanded')).toBe('true');
		expect(input().getAttribute('aria-controls')).toBe(listbox.id);

		await userEvent.click(input());
		await settle(fixture);

		expect(input().getAttribute('aria-expanded')).toBe('true');
		expect(input().getAttribute('aria-controls')).toBe(listbox.id);
		expect(host.openChanges).toEqual([]);
	});
});

describe('BrnAutocomplete switching inline on at runtime', () => {
	let fixture: ComponentFixture<ToggleHost>;

	afterEach(() => {
		fixture.destroy();
	});

	it('keeps the focus it saw before the list became inline', async () => {
		fixture = TestBed.createComponent(ToggleHost);
		fixture.componentInstance.items.set([]);
		await settle(fixture);
		input().focus();
		await settle(fixture);

		fixture.componentInstance.inline.set(true);
		await settle(fixture);
		await userEvent.keyboard('32');
		fixture.componentInstance.items.set(['32']);

		await until(fixture, () => {
			expect(option('32').hasAttribute('data-highlighted')).toBe(true);
		});
	});
});

describe('BrnAutocomplete entering inline from an open popup', () => {
	let popup: ComponentFixture<PopupHost>;

	afterEach(() => {
		popup.destroy();
	});

	it('closes an open popup when the list becomes inline', async () => {
		popup = TestBed.createComponent(PopupHost);
		await settle(popup);
		await userEvent.click(input());
		await userEvent.keyboard('{ArrowDown}');
		await until(popup, () => {
			expect(popup.componentInstance.openChanges.at(-1)?.open).toBe(true);
		});

		popup.componentInstance.inline.set(true);
		await settle(popup);

		expect(popup.componentInstance.openChanges.at(-1)?.open).toBe(false);
		expect(popup.componentInstance.openChanges.at(-1)?.reason).toBe('disabled');
		expect(document.activeElement).toBe(input());
		expect(input().getAttribute('aria-expanded')).toBe('true');
	});
});

describe('BrnAutocomplete inline input removed while focused', () => {
	let removable: ComponentFixture<RemovableInputHost>;

	afterEach(() => {
		removable.destroy();
	});

	it('stops highlighting late results once the focused input is removed, even when the browser sends no blur', async () => {
		removable = TestBed.createComponent(RemovableInputHost);
		await settle(removable);
		await userEvent.type(input(), '32');
		const swallowBlur = (event: FocusEvent): void => {
			event.stopPropagation();
		};
		document.addEventListener('blur', swallowBlur, { capture: true });
		removable.componentInstance.showInput.set(false);
		await settle(removable);
		document.removeEventListener('blur', swallowBlur, { capture: true });
		removable.componentInstance.items.set(['32']);
		await settle(removable);

		expect(option('32').hasAttribute('data-highlighted')).toBe(false);
	});
});
