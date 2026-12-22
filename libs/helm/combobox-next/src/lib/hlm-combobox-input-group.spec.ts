import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HlmComboboxImports as HlmComboboxImports1x } from '@spartan-ng/helm/combobox';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { HlmComboboxImports } from '../index';

@Component({
	imports: [HlmComboboxImports1x],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-combobox><hlm-combobox-input placeholder="Fruit" /></hlm-combobox>
	`,
})
class Combobox1xHost {}

@Component({
	imports: [HlmComboboxImports, HlmInputGroupImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmCombobox forceInvalid style="width: 300px">
			<div hlmComboboxInputGroup data-testid="group" style="display: flex; padding: 10px">
				<input hlmComboboxInput aria-label="Fruit" data-testid="input" />
				<hlm-input-group-addon align="inline-end">
					<button hlmInputGroupButton hlmComboboxTrigger aria-label="Open" data-testid="trigger">v</button>
				</hlm-input-group-addon>
			</div>
			<div hlmComboboxContent *hlmComboboxPortal data-testid="content">
				<div hlmComboboxList><div hlmComboboxItem value="Apple">Apple</div></div>
			</div>
		</div>
		<div hlmCombobox><input hlmComboboxInput aria-label="Alone" data-testid="alone" /></div>
	`,
})
class InputGroupHost {}

function find(selector: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(selector);
	if (element === null) throw new Error(`no element matches "${selector}"`);
	return element;
}

function get(id: string): HTMLElement {
	return find(`[data-testid="${id}"]`);
}

function classesOf(element: HTMLElement): readonly string[] {
	return Array.from(element.classList).sort();
}

describe('HlmComboboxInputGroup', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	async function mount(host: typeof Combobox1xHost | typeof InputGroupHost): Promise<void> {
		fixture = TestBed.createComponent(host);
		await fixture.whenStable();
	}

	it('gives the box and the input in it the classes and slots of the 1.x input', async () => {
		await mount(Combobox1xHost);
		const box = classesOf(find('hlm-combobox-input'));
		const field = classesOf(find('hlm-combobox-input input'));
		const slots = ['hlm-combobox-input', 'hlm-combobox-input input'].map((part) => find(part).dataset['slot']);
		fixture.destroy();

		await mount(InputGroupHost);
		expect(classesOf(get('group'))).toEqual(box);
		expect(classesOf(get('input'))).toEqual(field);
		expect([get('group').dataset['slot'], get('input').dataset['slot']]).toEqual(slots);
	});

	it('leaves an input without a box as it was', async () => {
		await mount(InputGroupHost);
		expect(classesOf(get('alone'))).toEqual(['w-auto']);
		expect(get('alone').dataset['slot']).toBe('combobox-input');
	});

	it('marks one element in the box as invalid, so the theme draws one error border', async () => {
		await mount(InputGroupHost);
		const marked = Array.from(get('group').querySelectorAll('[data-matches-spartan-invalid]'));
		expect(marked).toEqual([get('input')]);
		expect(get('group').hasAttribute('data-matches-spartan-invalid')).toBe(false);
	});

	it('opens on a press in the free area of the box and places the popup at the box', async () => {
		await mount(InputGroupHost);
		await userEvent.click(get('group'), { position: { x: 4, y: 4 } });
		await expect.poll(() => document.querySelector('[data-testid="content"]')).not.toBeNull();
		const width = getComputedStyle(get('content')).getPropertyValue('--anchor-width');
		expect(Math.round(parseFloat(width))).toBe(Math.round(get('group').getBoundingClientRect().width));
	});
});
