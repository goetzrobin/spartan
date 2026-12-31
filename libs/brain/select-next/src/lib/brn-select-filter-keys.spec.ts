import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { find, focused, get, settle, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="before">Before</button>
		<div brnSelectFilterProvider>
			<div brnSelect [items]="countries" [defaultValue]="initial()" [open]="open()" (valueChange)="values.push($event)">
				<button brnSelectTrigger data-testid="trigger"><span brnSelectValue></span></button>
				<div brnSelectPopup *brnSelectPortal data-testid="popup">
					<input brnSelectInput aria-label="Filter countries" data-testid="input" />
					<div brnSelectList data-testid="list">
						<div brnSelectItem value="au" data-testid="au">Australia</div>
						<div brnSelectItem value="fr" data-testid="fr">France</div>
						<div brnSelectItem value="de" data-testid="de">Germany</div>
						<div brnSelectItem value="jp" data-testid="jp">Japan</div>
					</div>
				</div>
			</div>
		</div>
		<button data-testid="after">After</button>
	`,
})
class CountriesHost {
	public readonly initial = input<string | null>(null);
	public readonly open = input<boolean | undefined>(undefined);
	public readonly values: unknown[] = [];
	public readonly countries = { au: 'Australia', fr: 'France', de: 'Germany', jp: 'Japan' };
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form (submit)="submitted.set(true); $event.preventDefault()">
			<div brnSelectFilterProvider>
				<div brnSelect>
					<button brnSelectTrigger type="button" data-testid="trigger"><span brnSelectValue></span></button>
					<div brnSelectPopup *brnSelectPortal data-testid="popup">
						<input brnSelectInput aria-label="Filter" data-testid="input" />
						<div brnSelectList>
							<div brnSelectItem value="alpha" data-testid="alpha" (click)="alphaClicks.set(alphaClicks() + 1)">
								Alpha
							</div>
							<div brnSelectItem value="beta" data-testid="beta">Beta</div>
							<div brnSelectItem value="gamma" data-testid="gamma">Gamma</div>
						</div>
					</div>
				</div>
			</div>
			<button type="submit">Submit</button>
		</form>
	`,
})
class AlphaHost {
	public readonly alphaClicks = signal(0);
	public readonly submitted = signal(false);
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelectFilterProvider>
			<div brnSelect [defaultValue]="'c50'">
				<button brnSelectTrigger data-testid="trigger"><span brnSelectValue></span></button>
				<div brnSelectPopup *brnSelectPortal data-testid="popup">
					<input brnSelectInput aria-label="Filter countries" data-testid="input" />
					<div brnSelectList data-testid="list" style="max-height: 100px; overflow: auto">
						@for (index of indexes; track index) {
							<div brnSelectItem [value]="'c' + index" [attr.data-testid]="'c' + index" style="height: 20px">
								Country {{ index }}
							</div>
						}
					</div>
				</div>
			</div>
		</div>
	`,
})
class ManyHost {
	public readonly indexes = Array.from({ length: 60 }, (_, index) => index);
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelectFilterProvider>
			<div #select brnSelect [open]="open()">
				<button brnSelectTrigger data-testid="trigger"><span brnSelectValue></span></button>
				<div brnSelectPopup *brnSelectPortal="let ctx; container: inside() ? select : null" data-testid="popup">
					<input brnSelectInput aria-label="Filter" data-testid="input" />
					<div brnSelectList>
						<div brnSelectItem value="alpha">Alpha</div>
						<div brnSelectItem data-testid="create" (click)="created.set(true)">Create</div>
					</div>
				</div>
			</div>
		</div>
		<input data-testid="next" aria-label="Next" />
	`,
})
class ControlledHost {
	public readonly open = signal<boolean | undefined>(undefined);
	public readonly inside = signal(false);
	public readonly created = signal(false);
}

function field(): HTMLInputElement {
	return get('input') as HTMLInputElement;
}

function active(): string | null {
	const id = field().getAttribute('aria-activedescendant');
	return id === null ? null : (document.getElementById(id)?.textContent?.trim() ?? `missing #${id}`);
}

function shown(): string[] {
	return Array.from(document.querySelectorAll<HTMLElement>('[role="option"]'))
		.filter((option) => option.checkVisibility())
		.map((option) => (option.textContent ?? '').trim());
}

function isOpen(): boolean {
	return get('trigger').getAttribute('aria-expanded') === 'true' && (find('popup')?.checkVisibility() ?? false);
}

async function closed<T>(fixture: ComponentFixture<T>): Promise<void> {
	await until(fixture, () => expect(isOpen()).toBe(false));
}

async function inputFocused<T>(fixture: ComponentFixture<T>): Promise<void> {
	await until(fixture, () => expect(focused()).toBe('input'));
}

async function press<T>(fixture: ComponentFixture<T>, keys: string): Promise<void> {
	await userEvent.keyboard(keys);
	await settle(fixture);
}

async function openFromTrigger<T>(fixture: ComponentFixture<T>, key: string): Promise<void> {
	await settle(fixture);
	get('trigger').focus();
	await press(fixture, key);
	await inputFocused(fixture);
}

async function openWithClick<T>(fixture: ComponentFixture<T>): Promise<void> {
	await settle(fixture);
	await userEvent.click(get('trigger'));
	await inputFocused(fixture);
}

function countries(initial: string | null = null, open: boolean | undefined = undefined) {
	const fixture = TestBed.createComponent(CountriesHost);
	fixture.componentRef.setInput('initial', initial);
	fixture.componentRef.setInput('open', open);
	return fixture;
}

describe('the keys of a filterable select', () => {
	describe('opening', () => {
		it.each([
			{ key: '{ArrowDown}', position: 'first', name: 'Australia' },
			{ key: '{ArrowUp}', position: 'last', name: 'Japan' },
		])('highlights the $position option when $key opens the popup [sel-33]', async ({ key, name }) => {
			const fixture = countries();
			await openFromTrigger(fixture, key);

			expect(active()).toBe(name);
		});

		it('highlights the first visible option when opened with the keyboard [sel-34]', async () => {
			const fixture = countries();
			await openFromTrigger(fixture, '{Enter}');

			expect(active()).toBe('Australia');
			expect(get('au')).toHaveAttribute('data-highlighted');
		});

		it('highlights the selected option when opened with the keyboard [sel-35]', async () => {
			const fixture = countries('de');
			await openFromTrigger(fixture, '{ArrowDown}');
			await until(fixture, () => expect(active()).toBe('Germany'));

			await press(fixture, '{ArrowDown}');
			expect(active()).toBe('Japan');
		});

		it('highlights the selected option when opened with a pointer [sel-36]', async () => {
			const fixture = countries('de');
			await openWithClick(fixture);

			await until(fixture, () => expect(get('de')).toHaveAttribute('data-highlighted'));
			expect(active()).toBe('Germany');
		});

		it('keeps the input highlighted on a pointer open after keyboard interaction [sel-37]', async () => {
			const fixture = countries('de');
			await openWithClick(fixture);
			await until(fixture, () => expect(active()).toBe('Germany'));
			expect(field()).toHaveAttribute('data-highlighted');

			await press(fixture, '{ArrowDown}');
			expect(field()).not.toHaveAttribute('data-highlighted');

			await press(fixture, '{Escape}');
			await closed(fixture);

			await openWithClick(fixture);
			await until(fixture, () => expect(active()).toBe('Germany'));
			expect(field()).toHaveAttribute('data-highlighted');
		});

		it('scrolls the selected option into view on open [sel-38]', async () => {
			const fixture = TestBed.createComponent(ManyHost);
			await openWithClick(fixture);

			const list = get('list');
			await until(fixture, () => expect(list.scrollTop).toBeGreaterThan(0));
			const listRect = list.getBoundingClientRect();
			const selectedRect = get('c50').getBoundingClientRect();
			expect(selectedRect.top).toBeGreaterThanOrEqual(listRect.top);
			expect(selectedRect.bottom).toBeLessThanOrEqual(listRect.bottom);
		});
	});

	describe('navigation from the input', () => {
		it('navigates from the first visible option after typing when a value is selected [sel-39]', async () => {
			const fixture = countries('de');
			await openWithClick(fixture);

			await press(fixture, 'j');
			expect(shown()).toEqual(['Japan']);
			await press(fixture, '{ArrowDown}');
			expect(active()).toBe('Japan');

			await press(fixture, '{Backspace}a');
			expect(shown()).toHaveLength(4);
			await press(fixture, '{ArrowDown}');
			expect(active()).toBe('Australia');
			await press(fixture, '{ArrowUp}{ArrowUp}');
			expect(active()).toBe('Japan');
		});

		it('returns to the input from the first option on ArrowUp [sel-40]', async () => {
			const fixture = countries();
			await openFromTrigger(fixture, '{Enter}');

			await press(fixture, '{ArrowDown}');
			expect(active()).toBe('France');
			expect(field()).not.toHaveAttribute('data-highlighted');

			await press(fixture, '{ArrowUp}{ArrowUp}');
			expect(active()).toBeNull();
			expect(focused()).toBe('input');
			expect(field()).toHaveAttribute('data-highlighted');
		});

		it('navigates through options with arrow keys [ngsel-148]', async () => {
			const fixture = countries();
			await openWithClick(fixture);

			await press(fixture, '{ArrowDown}');
			expect(active()).toBe('Australia');
			await press(fixture, '{ArrowDown}');
			expect(active()).toBe('France');
			expect(get('fr')).toHaveAttribute('data-highlighted');
			await press(fixture, '{ArrowUp}');
			expect(active()).toBe('Australia');
		});

		it('keeps aria-activedescendant in sync with the active option [ngsel-149]', async () => {
			const fixture = countries();
			await openWithClick(fixture);

			await press(fixture, '{ArrowDown}{ArrowDown}');

			expect(field().getAttribute('aria-activedescendant')).toBe(get('fr').id);
			expect(get('fr')).toHaveAttribute('data-highlighted');
		});

		it('jumps to the ends of the list with Home and End only while the input is empty [ngsel-155]', async () => {
			const fixture = countries();
			await openWithClick(fixture);
			await press(fixture, '{ArrowDown}{ArrowDown}');

			await press(fixture, '{End}');
			expect(active()).toBe('Japan');
			await press(fixture, '{Home}');
			expect(active()).toBe('Australia');

			await press(fixture, 'a{ArrowDown}');
			const highlighted = active();
			await press(fixture, '{Home}');
			expect(active()).toBe(highlighted);
			expect(field().selectionStart).toBe(0);
		});

		it('never points aria-activedescendant at a removed option when filtering removes the active one [ngsel-157]', async () => {
			const fixture = countries();
			await openWithClick(fixture);
			await press(fixture, '{ArrowDown}');
			expect(active()).toBe('Australia');

			await press(fixture, 'an');

			expect(shown()).toEqual(['France', 'Germany', 'Japan']);
			expect(active()).toBeNull();
			await press(fixture, '{ArrowDown}');
			expect(active()).toBe('France');
		});
	});

	describe('activation', () => {
		it('selects the highlighted option with Enter, closes, and returns focus to the trigger [sel-41]', async () => {
			const fixture = countries();
			await openFromTrigger(fixture, '{Enter}');

			await press(fixture, 'ger{ArrowDown}{Enter}');

			expect(fixture.componentInstance.values).toEqual(['de']);
			await closed(fixture);
			await until(fixture, () => expect(focused()).toBe('trigger'));
			expect(get('trigger').textContent?.trim()).toBe('Germany');
		});

		it('selects the active option when Enter is pressed [ngsel-150]', async () => {
			const fixture = countries();
			await openWithClick(fixture);

			await press(fixture, '{ArrowDown}{ArrowDown}{Enter}');

			expect(fixture.componentInstance.values).toEqual(['fr']);
		});

		it('keeps focus in the input when Enter is pressed with no option to select [ngsel-151]', async () => {
			const fixture = countries();
			await openWithClick(fixture);

			await press(fixture, 'zzz{Enter}');

			expect(shown()).toEqual([]);
			expect(focused()).toBe('input');
			expect(isOpen()).toBe(true);
			expect(fixture.componentInstance.values).toEqual([]);
		});

		it('selects an option without a value and closes on Enter, where ng-primitives keeps it open [ngsel-152]', async () => {
			const fixture = TestBed.createComponent(ControlledHost);
			await openWithClick(fixture);
			await press(fixture, '{End}');
			expect(active()).toBe('Create');

			await press(fixture, '{Enter}');

			expect(fixture.componentInstance.created()).toBe(true);
			await closed(fixture);
		});

		it('does not submit a surrounding form with Enter while nothing is highlighted [sel-526]', async () => {
			const fixture = TestBed.createComponent(AlphaHost);
			await openWithClick(fixture);

			await press(fixture, 'zz{Enter}');

			expect(fixture.componentInstance.submitted()).toBe(false);
		});

		it('activates the highlighted item while the input is empty [sel-529]', async () => {
			const fixture = TestBed.createComponent(AlphaHost);
			await openWithClick(fixture);
			await press(fixture, '{ArrowDown}');
			expect(active()).toBe('Alpha');

			await press(fixture, ' ');

			expect(fixture.componentInstance.alphaClicks()).toBe(1);
			expect(field().value).toBe('');
			await closed(fixture);
		});

		it('does nothing while the input is empty and no item is highlighted [sel-530]', async () => {
			const fixture = TestBed.createComponent(AlphaHost);
			await openWithClick(fixture);
			expect(active()).toBeNull();

			await press(fixture, ' ');

			expect(field().value).toBe('');
			expect(fixture.componentInstance.alphaClicks()).toBe(0);
			expect(isOpen()).toBe(true);
		});

		it('types into a non-empty input with a highlighted item [sel-531]', async () => {
			const fixture = TestBed.createComponent(AlphaHost);
			await openWithClick(fixture);
			await press(fixture, 'al{ArrowDown}');
			expect(active()).toBe('Alpha');

			await press(fixture, ' ');

			expect(field().value).toBe('al ');
			expect(fixture.componentInstance.alphaClicks()).toBe(0);
		});
	});

	describe('leaving', () => {
		it('closes on Escape and returns focus to the trigger [sel-42]', async () => {
			const fixture = countries();
			await openWithClick(fixture);

			await press(fixture, '{Escape}');

			await closed(fixture);
			await until(fixture, () => expect(focused()).toBe('trigger'));
		});

		it('closes the dropdown and returns focus to the trigger when Escape is pressed [ngsel-156]', async () => {
			const fixture = countries();
			await openWithClick(fixture);

			await press(fixture, '{Escape}');

			await closed(fixture);
			expect(focused()).toBe('trigger');
		});

		it('moves focus to the element after the select when Tab is pressed [ngsel-153]', async () => {
			const fixture = countries();
			await openWithClick(fixture);

			await press(fixture, '{Tab}');

			await until(fixture, () => expect(focused()).toBe('after'));
			await closed(fixture);
		});

		it('closes and returns focus to the trigger on Shift+Tab [ngsel-154]', async () => {
			const fixture = countries();
			await openWithClick(fixture);

			await press(fixture, '{Shift>}{Tab}{/Shift}');

			await closed(fixture);
			await until(fixture, () => expect(focused()).toBe('trigger'));
		});

		it('moves on to the next field on Tab from the search input [ngsel-51]', async () => {
			const fixture = TestBed.createComponent(ControlledHost);
			await openWithClick(fixture);

			await press(fixture, '{Tab}');

			await closed(fixture);
			expect(focused()).toBe('next');
		});

		it('moves on to the next field on Tab from a search input rendered inside the select [ngsel-52]', async () => {
			const fixture = TestBed.createComponent(ControlledHost);
			fixture.componentInstance.inside.set(true);
			await openWithClick(fixture);
			expect(get('trigger').parentElement?.contains(field())).toBe(true);

			await press(fixture, '{Tab}');

			await closed(fixture);
			expect(focused()).toBe('next');
		});
	});

	describe('the trigger relay', () => {
		it('moves focus to the input and highlights once for an arrow key on the trigger [sel-539]', async () => {
			const fixture = TestBed.createComponent(AlphaHost);
			await openWithClick(fixture);
			get('trigger').focus();
			await settle(fixture);
			expect(active()).toBeNull();

			await press(fixture, '{ArrowDown}');

			expect(focused()).toBe('input');
			expect(active()).toBe('Alpha');
		});

		it('moves typing on the trigger into the input [sel-540]', async () => {
			const fixture = TestBed.createComponent(AlphaHost);
			await openWithClick(fixture);
			get('trigger').focus();
			await settle(fixture);

			await press(fixture, 'b');

			expect(focused()).toBe('input');
			expect(field().value).toBe('b');
			expect(shown()).toEqual(['Beta']);
		});

		it.each([
			{ name: 'uncontrolled', open: undefined },
			{ name: 'controlled', open: true },
		])('relays ArrowDown on the open trigger to the input when `open` is $name [sel-553]', async ({ open }) => {
			const fixture = countries(null, open);
			if (open === undefined) await openWithClick(fixture);
			await settle(fixture);
			get('trigger').focus();
			await settle(fixture);
			expect(active()).toBeNull();

			await press(fixture, '{ArrowDown}');

			expect(focused()).toBe('input');
			expect(active()).toBe('Australia');
		});
	});
});
