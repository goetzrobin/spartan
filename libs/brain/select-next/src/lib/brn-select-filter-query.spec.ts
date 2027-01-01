import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnFilterValueChangeReason } from '@spartan-ng/brain/core';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { clickMouse } from './brn-select-dismiss-testing.test';
import type { BrnSelectFilterChangeDetails } from './brn-select-filter-provider';
import { find, focused, get, settle, until } from './brn-select-testing.test';

const COUNTRIES = [
	{ value: 'au', label: 'Australia' },
	{ value: 'fr', label: 'France' },
	{ value: 'de', label: 'Germany' },
	{ value: 'jp', label: 'Japan' },
];

type Proposal = readonly [string, BrnFilterValueChangeReason];

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelectFilterProvider (valueChangeDetails)="proposed($event)">
			<div
				brnSelect
				[items]="labels"
				[multiple]="multiple()"
				[defaultOpen]="defaultOpen()"
				[defaultValue]="initial()"
				(valueChange)="values.push($event)"
			>
				<button brnSelectTrigger data-testid="trigger"><span brnSelectValue data-testid="value"></span></button>
				<div brnSelectPopup *brnSelectPortal data-testid="popup">
					<input brnSelectInput aria-label="Filter countries" data-testid="input" />
					<div brnSelectList>
						@for (country of countries; track country.value) {
							<div brnSelectItem [value]="country.value" [attr.data-testid]="country.value">{{ country.label }}</div>
						}
					</div>
				</div>
			</div>
		</div>
	`,
})
class UncontrolledHost {
	public readonly multiple = signal(false);
	public readonly defaultOpen = signal(false);
	public readonly initial = signal<unknown>(null);
	public readonly values: unknown[] = [];
	public readonly proposals: Proposal[] = [];
	public readonly countries = COUNTRIES;
	public readonly labels = Object.fromEntries(COUNTRIES.map((country) => [country.value, country.label]));

	protected proposed(details: BrnSelectFilterChangeDetails): void {
		this.proposals.push([details.value, details.reason]);
	}
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelectFilterProvider [value]="query()" (valueChangeDetails)="proposed($event)">
			<div brnSelect>
				<button brnSelectTrigger data-testid="trigger"><span brnSelectValue></span></button>
				<div brnSelectPopup *brnSelectPortal data-testid="popup">
					<input brnSelectInput aria-label="Filter countries" data-testid="input" />
					<div brnSelectList>
						@for (country of countries; track country.value) {
							<div brnSelectItem [value]="country.value">{{ country.label }}</div>
						}
					</div>
				</div>
			</div>
		</div>
	`,
})
class KeepingHost {
	public readonly query = signal('jap');
	public readonly countries = COUNTRIES;

	protected proposed(details: BrnSelectFilterChangeDetails): void {
		if (details.reason !== 'popup-close') this.query.set(details.value);
	}
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<style>
			@keyframes brn-test-filter-exit {
				to {
					opacity: 0;
				}
			}
			[data-testid='popup'][data-ending-style] {
				animation: brn-test-filter-exit 10s linear !important;
			}
		</style>
		<div brnSelectFilterProvider [filter]="null" [value]="query()" (valueChangeDetails)="proposed($event)">
			<div brnSelect>
				<button brnSelectTrigger data-testid="trigger"><span brnSelectValue></span></button>
				<div brnSelectPopup *brnSelectPortal data-testid="popup">
					<input brnSelectInput aria-label="Filter countries" data-testid="input" />
					<div brnSelectList>
						@for (country of results(); track country.value) {
							<div brnSelectItem [value]="country.value">{{ country.label }}</div>
						}
					</div>
				</div>
			</div>
		</div>
	`,
})
class ExternalHost {
	public readonly query = signal('');
	public readonly results = computed(() => COUNTRIES.filter((country) => country.value.includes(this.query())));
	public readonly proposals: Proposal[] = [];

	protected proposed(details: BrnSelectFilterChangeDetails): void {
		this.proposals.push([details.value, details.reason]);
		this.query.set(details.value);
	}
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelectFilterProvider [(value)]="search">
			<div brnSelect>
				<button brnSelectTrigger data-testid="trigger"><span brnSelectValue></span></button>
				<div brnSelectPopup *brnSelectPortal data-testid="popup">
					<input brnSelectInput aria-label="Search" data-testid="input" />
					<div brnSelectList>
						<div brnSelectItem value="apple">Apple</div>
						<div brnSelectItem value="banana">Banana</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class SearchHost {
	public readonly search = signal('');
}

function field(): HTMLInputElement {
	return get('input') as HTMLInputElement;
}

function shown(): string[] {
	return Array.from(document.querySelectorAll<HTMLElement>('[role="option"]'))
		.filter((option) => option.checkVisibility())
		.map((option) => (option.textContent ?? '').trim());
}

function isOpen(): boolean {
	return get('trigger').getAttribute('aria-expanded') === 'true' && (find('popup')?.checkVisibility() ?? false);
}

function hidden(): boolean {
	return !(find('popup')?.checkVisibility() ?? false);
}

async function inputFocused<T>(fixture: ComponentFixture<T>): Promise<void> {
	await until(fixture, () => expect(focused()).toBe('input'));
}

async function render<T>(host: new () => T, setup: (host: T) => void = () => undefined): Promise<ComponentFixture<T>> {
	const fixture = TestBed.createComponent(host);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

async function openWithClick<T>(fixture: ComponentFixture<T>): Promise<void> {
	await userEvent.click(get('trigger'));
	await inputFocused(fixture);
}

describe('the query of a filterable select', () => {
	describe('value retention', () => {
		it('keeps the selected label while the selected option is filtered out [sel-20]', async () => {
			const fixture = await render(UncontrolledHost, (host) => {
				host.defaultOpen.set(true);
				host.initial.set('fr');
			});
			await inputFocused(fixture);

			await userEvent.keyboard('jap');
			await until(fixture, () => expect(shown()).toEqual(['Japan']));
			expect(get('value').textContent?.trim()).toBe('France');
			expect(fixture.componentInstance.values).toEqual([]);

			await userEvent.keyboard('{Backspace}{Backspace}{Backspace}');
			await until(fixture, () => expect(get('fr').getAttribute('aria-selected')).toBe('true'));
			expect(get('value').textContent?.trim()).toBe('France');
			expect(fixture.componentInstance.values).toEqual([]);
		});

		it('keeps every selected value while selected options are filtered out in multiple mode [sel-21]', async () => {
			const fixture = await render(UncontrolledHost, (host) => {
				host.multiple.set(true);
				host.defaultOpen.set(true);
				host.initial.set(['au', 'fr']);
			});
			await inputFocused(fixture);

			await userEvent.keyboard('jap');
			await until(fixture, () => expect(shown()).toEqual(['Japan']));
			expect(fixture.componentInstance.values).toEqual([]);

			await userEvent.click(get('jp'));
			await settle(fixture);
			expect(fixture.componentInstance.values).toEqual([['au', 'fr', 'jp']]);
			expect(isOpen()).toBe(true);
			expect(focused()).toBe('input');
		});
	});

	describe('focus', () => {
		it('keeps focus on the input when an option is pressed in multiple mode [sel-54]', async () => {
			const fixture = await render(UncontrolledHost, (host) => {
				host.multiple.set(true);
				host.defaultOpen.set(true);
			});
			await inputFocused(fixture);

			await userEvent.click(get('fr'));
			await until(fixture, () => expect(get('fr').getAttribute('aria-selected')).toBe('true'));
			expect(focused()).toBe('input');
		});
	});

	describe('query lifecycle', () => {
		it('keeps externally filtered options while the popup animates out [sel-70]', async () => {
			const fixture = await render(ExternalHost);
			await openWithClick(fixture);
			await userEvent.keyboard('jp');
			await until(fixture, () => expect(shown()).toEqual(['Japan']));

			await userEvent.keyboard('{Escape}');
			await until(fixture, () => expect(get('popup').hasAttribute('data-ending-style')).toBe(true));
			expect(shown()).toEqual(['Japan']);
			expect(fixture.componentInstance.proposals).not.toContainEqual(['', 'popup-close']);

			for (const animation of get('popup').getAnimations()) animation.finish();
			await until(fixture, () => expect(hidden()).toBe(true));
			expect(fixture.componentInstance.proposals.at(-1)).toEqual(['', 'popup-close']);
		});

		it('clears the query when the popup closes [sel-71]', async () => {
			const fixture = await render(UncontrolledHost);
			await openWithClick(fixture);
			await userEvent.keyboard('jap');
			await until(fixture, () => expect(shown()).toEqual(['Japan']));
			fixture.componentInstance.proposals.length = 0;

			await userEvent.keyboard('{Escape}');
			await until(fixture, () => expect(hidden()).toBe(true));
			expect(fixture.componentInstance.proposals).toEqual([['', 'popup-close']]);

			await openWithClick(fixture);
			expect(field().value).toBe('');
			expect(shown()).toEqual(['Australia', 'France', 'Germany', 'Japan']);
		});

		it('clears the query after the highlight is reported when an option was highlighted at the close', async () => {
			const fixture = await render(UncontrolledHost);
			await openWithClick(fixture);
			await userEvent.keyboard('jap');
			await userEvent.keyboard('{ArrowDown}');
			await until(fixture, () => expect(field().getAttribute('aria-activedescendant')).toBe(get('jp').id));
			fixture.componentInstance.proposals.length = 0;

			await userEvent.keyboard('{Escape}');
			await until(fixture, () => expect(hidden()).toBe(true));
			expect(fixture.componentInstance.proposals).toEqual([['', 'popup-close']]);

			await openWithClick(fixture);
			expect(field().value).toBe('');
		});

		it('keeps a controlled query across a close [sel-72]', async () => {
			const fixture = await render(KeepingHost);
			await openWithClick(fixture);
			expect(shown()).toEqual(['Japan']);

			await userEvent.keyboard('{Escape}');
			await until(fixture, () => expect(hidden()).toBe(true));

			await openWithClick(fixture);
			expect(field().value).toBe('jap');
			expect(shown()).toEqual(['Japan']);
		});

		it('should reset search when dropdown closes [ngsel-139]', async () => {
			const fixture = await render(SearchHost);
			await openWithClick(fixture);
			await userEvent.keyboard('test');
			await until(fixture, () => expect(fixture.componentInstance.search()).toBe('test'));

			clickMouse(document.body);

			await until(fixture, () => expect(fixture.componentInstance.search()).toBe(''));
		});
	});
});
