import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HlmComboboxImports as HlmComboboxImports1x } from '@spartan-ng/helm/combobox';
import { beforeAll, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { HlmComboboxImports } from '../index';

@Component({
	imports: [HlmComboboxImports1x],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div id="old-single">
			<hlm-combobox [value]="'Apple'">
				<hlm-combobox-input placeholder="Fruit" showClear />
				<hlm-combobox-content *hlmComboboxPortal>
					<hlm-combobox-empty>None</hlm-combobox-empty>
					<div hlmComboboxList>
						<div hlmComboboxGroup>
							<div hlmComboboxLabel>Fruits</div>
							<hlm-combobox-item value="Apple">Apple</hlm-combobox-item>
						</div>
					</div>
				</hlm-combobox-content>
			</hlm-combobox>
		</div>
		<div id="old-multiple">
			<hlm-combobox-multiple [value]="['Apple']">
				<hlm-combobox-chips>
					<ng-template hlmComboboxValues let-values>
						@for (value of values; track $index) {
							<hlm-combobox-chip [value]="value">{{ value }}</hlm-combobox-chip>
						}
					</ng-template>
					<input hlmComboboxChipInput />
				</hlm-combobox-chips>
				<hlm-combobox-content *hlmComboboxPortal>
					<div hlmComboboxList>
						<hlm-combobox-item value="Apple">Apple</hlm-combobox-item>
					</div>
				</hlm-combobox-content>
			</hlm-combobox-multiple>
		</div>
	`,
})
class Combobox1xHost {}

@Component({
	imports: [HlmComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div id="next-single">
			<div hlmCombobox>
				<input hlmComboboxInput aria-label="Fruit" />
				<button hlmComboboxTrigger aria-label="Open">v</button>
				<button hlmComboboxClear aria-label="Clear">x</button>
				<div hlmComboboxContent *hlmComboboxPortal>
					<div hlmComboboxEmpty>None</div>
					<div hlmComboboxList>
						<div hlmComboboxGroup>
							<div hlmComboboxLabel>Fruits</div>
							<div hlmComboboxItem value="Apple">
								Apple
								<span hlmComboboxItemIndicator>v</span>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
		<div id="next-multiple">
			<div hlmCombobox multiple>
				<div hlmComboboxChips>
					<div hlmComboboxChip>
						Apple
						<button hlmComboboxChipRemove aria-label="Remove">x</button>
					</div>
					<input hlmComboboxInput aria-label="Fruits" />
				</div>
			</div>
		</div>
	`,
})
class ComboboxNextHost {}

type Slots = Record<string, readonly string[]>;

function classesOf(element: Element): readonly string[] {
	return (element.getAttribute('class') ?? '').split(/\s+/).filter((name) => name !== '');
}

function slotsIn(scope: Element | Document, attribute: 'data-slot' | 'slot'): Slots {
	const found: Record<string, readonly string[]> = {};
	for (const element of Array.from(scope.querySelectorAll(`[${attribute}]`))) {
		const slot = element.getAttribute(attribute) ?? '';
		if (!(slot in found)) found[slot] = classesOf(element);
	}
	return found;
}

function byId(id: string): HTMLElement {
	const element = document.getElementById(id);
	if (element === null) throw new Error(`no element with id "${id}"`);
	return element;
}

async function stable(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
	}
}

async function render(host: typeof Combobox1xHost | typeof ComboboxNextHost, open: string): Promise<Slots> {
	const fixture: ComponentFixture<unknown> = TestBed.createComponent(host);
	await stable(fixture);
	const closed = { ...slotsIn(document, 'data-slot') };
	const indicator = document.querySelector('.spartan-combobox-item-indicator');
	await userEvent.click(byId(open).querySelector('input') ?? byId(open));
	await stable(fixture);
	const opened = { ...closed, ...slotsIn(document, 'data-slot'), ...slotsIn(document, 'slot') };
	const icon = indicator ?? document.querySelector('.spartan-combobox-item-indicator');
	fixture.destroy();
	return icon === null ? opened : { ...opened, 'item-indicator': classesOf(icon) };
}

function without(list: readonly string[] | undefined, ...names: string[]): readonly string[] {
	return (list ?? []).filter((name) => !names.includes(name));
}

describe('HlmCombobox (next) classes against the 1.x helm combobox', () => {
	let old: Slots = {};
	let next: Slots = {};

	beforeAll(async () => {
		old = await render(Combobox1xHost, 'old-single');
		next = await render(ComboboxNextHost, 'next-single');
	});

	it('gives the parts both versions share the same classes, slot by slot', () => {
		for (const slot of ['combobox', 'combobox-empty', 'combobox-list', 'combobox-group', 'combobox-label']) {
			expect(old[slot]).toBeDefined();
			expect([slot, next[slot]]).toEqual([slot, old[slot]]);
		}
	});

	it('marks the item indicator with the same class, on a part of its own instead of an icon', () => {
		expect(next['combobox-item-indicator']).toEqual(old['item-indicator']);
	});

	it('sizes the content from the anchor width the popover engine sets, instead of the 1.x combobox width', () => {
		expect(old['combobox-content']).toContain('w-(--brn-combobox-width)');
		expect(next['combobox-content']).toEqual(
			old['combobox-content']?.map((name) => (name === 'w-(--brn-combobox-width)' ? 'w-(--anchor-width)' : name)),
		);
	});

	it('hides a filtered item with the hidden attribute, so it drops the data-hidden variant and keeps the rest', () => {
		expect(old['combobox-item']).toContain('data-hidden:hidden');
		expect(next['combobox-item']).toEqual(without(old['combobox-item'], 'data-hidden:hidden'));
	});

	it('keeps the input width class of the 1.x input component on the bare input, which no longer wraps an input group', () => {
		expect(old['input-group']).toContain('w-auto');
		expect(next['combobox-input']).toEqual(['w-auto']);
	});

	it('keeps the shadcn trigger class on a bare trigger, which no longer renders a 1.x button', () => {
		expect(next['combobox-trigger']).toEqual(['spartan-combobox-trigger']);
		expect(next['combobox-clear']).toEqual([]);
	});
});

describe('HlmCombobox (next) chip classes against the 1.x helm combobox', () => {
	it('gives the chips, a chip and its remove button the 1.x classes', async () => {
		const old = await render(Combobox1xHost, 'old-multiple');
		const next = await render(ComboboxNextHost, 'next-multiple');
		for (const slot of ['combobox-chips', 'combobox-chip', 'combobox-chip-remove']) {
			expect(old[slot]).toBeDefined();
			expect([slot, next[slot]]).toEqual([slot, old[slot]]);
		}
	});
});
