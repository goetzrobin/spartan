import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { HlmAutocompleteImports } from '../index';

@Component({
	imports: [HlmAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmAutocomplete data-testid="root" [disabled]="disabled()" (valueChange)="values.push($event)">
			<div hlmAutocompleteInputGroup data-testid="group">
				<input hlmAutocompleteInput data-testid="input" autocomplete="postal-code" />
				<button hlmAutocompleteTrigger data-testid="trigger">open</button>
				<button hlmAutocompleteClear data-testid="clear">clear</button>
			</div>
			<div hlmAutocompleteContent *hlmAutocompletePortal data-testid="content">
				<div hlmAutocompleteEmpty data-testid="empty">None</div>
				<div hlmAutocompleteList data-testid="list" aria-labelledby="autocomplete-label">
					<div hlmAutocompleteGroup data-testid="group-part">
						<div hlmAutocompleteLabel id="autocomplete-label" data-testid="label">Postal codes</div>
						<div hlmAutocompleteItem value="locked" disabled data-testid="locked">Locked</div>
						<div hlmAutocompleteItem value="1000" data-testid="first">1000</div>
						<div hlmAutocompleteSeparator data-testid="separator"></div>
						<div hlmAutocompleteItem value="2000" data-testid="second">2000</div>
					</div>
				</div>
			</div>
		</div>
		<button data-testid="after">after</button>
	`,
})
class AutocompleteHost {
	public readonly disabled = signal(false);
	public readonly values: string[] = [];
}

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

function input(): HTMLInputElement {
	const element = get('input');
	if (!(element instanceof HTMLInputElement)) throw new Error('data-testid="input" is not an input');
	return element;
}

async function stable(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
	}
}

describe('HlmAutocomplete (next)', () => {
	let fixture: ComponentFixture<AutocompleteHost>;

	async function create(): Promise<AutocompleteHost> {
		fixture = TestBed.createComponent(AutocompleteHost);
		await stable(fixture);
		return fixture.componentInstance;
	}

	async function opened(): Promise<void> {
		await userEvent.click(input());
		await userEvent.keyboard('{ArrowDown}');
		await stable(fixture);
	}

	afterEach(() => {
		fixture.destroy();
	});

	it('marks each part with its data-slot and the shadcn classes', async () => {
		await create();
		expect(get('root').getAttribute('data-slot')).toBe('autocomplete');
		expect(get('root').classList).toContain('block');
		expect(get('group').getAttribute('data-slot')).toBe('input-group');
		expect(get('group').className).toBe(
			'group/input-group spartan-input-group relative flex w-full min-w-0 items-center outline-none has-[>textarea]:h-auto',
		);
		expect(input().getAttribute('data-slot')).toBe('input-group-control');
		expect(input().className).toBe(
			'spartan-input file:text-foreground placeholder:text-muted-foreground w-full min-w-0 outline-none file:inline-flex file:border-0 file:bg-transparent disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 spartan-input-group-input flex-1',
		);
		expect(get('trigger').getAttribute('data-slot')).toBe('autocomplete-trigger');
		expect(get('clear').getAttribute('data-slot')).toBe('autocomplete-clear');

		await opened();

		expect(get('content').className).toBe(
			'group/autocomplete-content spartan-autocomplete-content flex w-(--anchor-width) flex-col p-0',
		);
		expect(get('list').className).toBe('spartan-autocomplete-list overflow-y-auto overscroll-contain');
		expect(get('first').className).toBe(
			'spartan-autocomplete-item relative flex w-full cursor-default items-center outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 data-hidden:hidden [&_ng-icon]:pointer-events-none [&_ng-icon]:shrink-0',
		);
		expect(get('empty').className).toBe('spartan-autocomplete-empty');
		expect(get('label').className).toBe('spartan-autocomplete-label');
		expect(get('group-part').className).toBe('data-hidden:hidden');
		expect(get('separator').className).toBe('spartan-autocomplete-separator');
		expect(get('first').getAttribute('role')).toBe('option');
	});

	it('exposes the active option and names the listbox [old-ac-2]', async () => {
		await create();
		await opened();
		await userEvent.keyboard('{ArrowDown}');
		await stable(fixture);

		expect(input().autocomplete).toBe('postal-code');
		expect(input().getAttribute('aria-activedescendant')).toBe(get('locked').id);
		expect(get('list').getAttribute('aria-labelledby')).toBe('autocomplete-label');
	});

	it('closes the listbox without committing the active option on Tab [old-ac-3]', async () => {
		const host = await create();
		await opened();
		await userEvent.keyboard('{ArrowDown}{ArrowDown}');
		await stable(fixture);
		expect(get('first').hasAttribute('data-highlighted')).toBe(true);

		await userEvent.tab();
		await stable(fixture);

		expect(input().getAttribute('aria-expanded')).toBe('false');
		expect(input().value).toBe('');
		expect(host.values).toEqual([]);
	});

	it('does not commit a disabled active option on Enter [old-ac-5]', async () => {
		const host = await create();
		await opened();
		await userEvent.keyboard('{ArrowDown}');
		await stable(fixture);
		expect(get('locked').hasAttribute('data-highlighted')).toBe(true);

		await userEvent.keyboard('{Enter}');
		await stable(fixture);

		expect(input().value).toBe('');
		expect(host.values).toEqual([]);
	});

	it('ignores option clicks after disabling through its input [old-ac-1]', async () => {
		const host = await create();
		await opened();

		host.disabled.set(true);
		await stable(fixture);
		get('first').click();
		await stable(fixture);

		expect(input().value).toBe('');
		expect(host.values).toEqual([]);
	});

	it('filters while typing and fills the input with the picked item', async () => {
		const host = await create();
		await userEvent.type(input(), '20');
		await stable(fixture);
		expect(get('first').hidden).toBe(true);

		await userEvent.click(get('second'));
		await stable(fixture);

		expect(host.values.at(-1)).toBe('2000');
		expect(input().value).toBe('2000');
	});
});
