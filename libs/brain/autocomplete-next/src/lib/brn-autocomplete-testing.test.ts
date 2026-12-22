import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import type { BrnFormControlChangeDetails } from '@spartan-ng/brain/form-control-next';
import { BrnAutocompleteImports } from '../index';
import type { BrnAutocompleteHighlightDetails } from './brn-autocomplete';
import type { BrnAutocompleteMode } from './model/brn-autocomplete-model';

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnAutocomplete
			[mode]="mode()"
			[autoHighlight]="autoHighlight()"
			[keepHighlight]="keepHighlight()"
			[announceEqualValue]="announceEqualValue()"
			[openOnInputClick]="openOnInputClick()"
			[filter]="filter()"
			[value]="value()"
			[defaultValue]="defaultValue()"
			[readOnly]="readOnly()"
			[disabled]="disabled()"
			[open]="open()"
			[defaultOpen]="defaultOpen()"
			[keepMounted]="keepMounted()"
			[itemToStringValue]="itemToStringValue()"
			[name]="name()"
			[locale]="locale()"
			(valueChange)="changed($event)"
			(valueChangeDetails)="details.push($event)"
			(itemHighlighted)="highlights.push($event)"
			(openChange)="opens.push($event)"
		>
			<div brnAutocompleteInputGroup data-testid="group">
				<input brnAutocompleteInput data-testid="input" [autocomplete]="autocomplete()" />
				<button brnAutocompleteTrigger data-testid="trigger">open</button>
				<button brnAutocompleteClear data-testid="clear">clear</button>
			</div>
			<div brnAutocompletePopup *brnAutocompletePortal data-testid="popup">
				<div brnAutocompleteList data-testid="list" [style.max-height.px]="listHeight()" style="overflow-y: auto">
					@for (item of items(); track item) {
						<div
							brnAutocompleteItem
							[value]="item"
							[disabled]="disabledItems().includes(item)"
							(click)="clicks.push(item)"
						>
							{{ label(item) }}
						</div>
					}
				</div>
			</div>
		</div>
		<button data-testid="outside">outside</button>
	`,
})
export class AutocompleteHost {
	public readonly items = signal<readonly unknown[]>(['alpha', 'beta']);
	public readonly mode = signal<BrnAutocompleteMode | undefined>(undefined);
	public readonly autoHighlight = signal<boolean | 'always' | undefined>(undefined);
	public readonly keepHighlight = signal(false);
	public readonly announceEqualValue = signal<boolean | undefined>(undefined);
	public readonly openOnInputClick = signal(false);
	public readonly filter = signal<((item: never, query: string) => boolean) | null | undefined>(undefined);
	public readonly value = signal<string | null | undefined>(undefined);
	public readonly defaultValue = signal<string | undefined>(undefined);
	public readonly readOnly = signal(false);
	public readonly disabled = signal(false);
	public readonly open = signal<boolean | undefined>(undefined);
	public readonly defaultOpen = signal(false);
	public readonly keepMounted = signal(false);
	public readonly itemToStringValue = signal<((item: never) => string) | undefined>(undefined);
	public readonly disabledItems = signal<readonly unknown[]>([]);
	public readonly name = signal<string | undefined>(undefined);
	public readonly locale = signal<string | undefined>(undefined);
	public readonly text = signal<(item: unknown) => string>(String);
	public readonly autocomplete = signal('off');
	public readonly listHeight = signal<number | null>(null);
	public readonly controlled = signal(false);
	public readonly values: string[] = [];
	public readonly details: BrnFormControlChangeDetails<string>[] = [];
	public readonly highlights: BrnAutocompleteHighlightDetails[] = [];
	public readonly opens: boolean[] = [];
	public readonly clicks: unknown[] = [];

	public label(item: unknown): string {
		const itemToStringValue = this.itemToStringValue() as ((item: unknown) => string) | undefined;
		return itemToStringValue?.(item) ?? this.text()(item);
	}

	public changed(value: string): void {
		this.values.push(value);
		if (this.controlled()) this.value.set(value);
	}
}

export function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

export function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

export function input(id = 'input'): HTMLInputElement {
	const element = get(id);
	if (!(element instanceof HTMLInputElement)) throw new Error(`data-testid="${id}" is not an input`);
	return element;
}

export function hiddenInput(): HTMLInputElement {
	const element = document.querySelector<HTMLInputElement>('input[aria-hidden="true"]');
	if (element === null) throw new Error('no hidden input');
	return element;
}

export function listbox(): HTMLElement | null {
	return document.querySelector<HTMLElement>('[role="listbox"]');
}

export function visibleOptions(): readonly HTMLElement[] {
	return Array.from(document.querySelectorAll<HTMLElement>('[role="option"]')).filter((option) => !option.hidden);
}

export function option(name: string): HTMLElement {
	const found = visibleOptions().find((candidate) => candidate.textContent.trim() === name);
	if (found === undefined) throw new Error(`no visible option named "${name}"`);
	return found;
}

export const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const UNTIL_TIMEOUT_MS = 3000;
const UNTIL_INTERVAL_MS = 10;

export async function until(fixture: ComponentFixture<unknown>, check: () => void): Promise<void> {
	const deadline = Date.now() + UNTIL_TIMEOUT_MS;
	for (;;) {
		fixture.detectChanges();
		await fixture.whenStable();
		try {
			check();
			return;
		} catch (error) {
			if (Date.now() >= deadline) throw error;
		}
		await wait(UNTIL_INTERVAL_MS);
	}
}

export async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => {
			requestAnimationFrame(() => {
				resolve();
			});
		});
	}
}
