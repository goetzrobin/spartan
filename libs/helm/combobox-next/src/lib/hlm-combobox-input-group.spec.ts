import { ChangeDetectionStrategy, Component, signal, type Type } from '@angular/core';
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
		<hlm-combobox [value]="'Apple'"><hlm-combobox-input placeholder="Fruit" showClear /></hlm-combobox>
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
					<button hlmComboboxTrigger aria-label="Open" data-testid="trigger">v</button>
					<button hlmComboboxClear aria-label="Clear" data-testid="clear">x</button>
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

@Component({
	imports: [HlmComboboxImports, HlmInputGroupImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmCombobox [disabled]="disabled()" defaultValue="Apple">
			<div hlmComboboxInputGroup>
				<input hlmComboboxInput aria-label="Fruit" />
				<button hlmComboboxTrigger aria-label="Open" data-testid="trigger">v</button>
				<button hlmComboboxClear aria-label="Clear" data-testid="clear">x</button>
			</div>
		</div>
	`,
})
class DisabledHost {
	public readonly disabled = signal(true);
}

@Component({
	imports: [HlmComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmCombobox multiple>
			<div hlmComboboxInputGroup>
				<div hlmComboboxChips><input hlmComboboxInput aria-label="Fruits" data-testid="in-chips" /></div>
			</div>
		</div>
		<div hlmCombobox>
			<div hlmComboboxInputGroup>
				<button hlmComboboxTrigger aria-label="Open" data-testid="trigger">v</button>
				<div hlmComboboxContent *hlmComboboxPortal>
					<input hlmComboboxInput aria-label="Search" data-testid="in-popup" />
				</div>
			</div>
		</div>
		<div hlmCombobox>
			<button hlmComboboxTrigger aria-label="Open" data-testid="boxed-trigger">v</button>
			<div hlmComboboxContent *hlmComboboxPortal>
				<div hlmComboboxInputGroup>
					<input hlmComboboxInput aria-label="Search" data-testid="boxed-in-popup" />
				</div>
			</div>
		</div>
	`,
})
class NearestBoxHost {}

@Component({
	imports: [HlmComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmCombobox defaultValue="Apple">
			<div hlmComboboxInputGroup>
				<button hlmComboboxTrigger data-testid="opener">Apple</button>
				<button hlmComboboxClear aria-label="Clear" data-testid="opener-clear">x</button>
			</div>
			<div hlmComboboxContent *hlmComboboxPortal>
				<input hlmComboboxInput aria-label="Search" data-testid="search" />
			</div>
		</div>
		<div hlmCombobox>
			<div hlmComboboxInputGroup>
				<input hlmComboboxInput aria-label="Outer" />
				<div hlmCombobox>
					<input hlmComboboxInput aria-label="Inner" data-testid="inner-input" />
					<button hlmComboboxTrigger aria-label="Open" data-testid="inner-trigger">v</button>
					<button hlmComboboxClear aria-label="Clear" data-testid="inner-clear">x</button>
				</div>
			</div>
		</div>
		<div hlmCombobox multiple>
			<div hlmComboboxChips>
				<div hlmComboboxInputGroup>
					<input hlmComboboxInput aria-label="Box in chips" data-testid="box-in-chips" />
				</div>
			</div>
		</div>
	`,
})
class OpenerHost {}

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

	async function mount<T>(host: Type<T>): Promise<void> {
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

	it('gives the trigger and the clear button in the box the look and slots of the 1.x buttons', async () => {
		const clearSelector = '[data-slot="combobox-clear"]';
		await mount(Combobox1xHost);
		await expect.poll(() => document.querySelector(clearSelector)).not.toBeNull();
		const open = classesOf(find('[data-slot="input-group-button"]'));
		const clear = classesOf(find(clearSelector));
		fixture.destroy();

		await mount(InputGroupHost);
		const hides = 'group-has-data-[slot=combobox-clear]/input-group:hidden';
		const hidesShown = 'group-has-[[data-slot=combobox-clear]:not([hidden])]/input-group:hidden';
		expect(open).toContain(hides);
		expect(classesOf(get('trigger'))).toEqual([...open.filter((name) => name !== hides), hidesShown].sort());
		expect(classesOf(get('clear'))).toEqual(clear);
		expect([get('trigger').dataset['slot'], get('clear').dataset['slot']]).toEqual([
			'input-group-button',
			'combobox-clear',
		]);
	});

	it('keeps the buttons in the box disabled and out of the tab order from the first render', async () => {
		await mount(DisabledHost);
		for (const id of ['trigger', 'clear']) {
			expect([id, get(id).hasAttribute('disabled'), get(id).hasAttribute('data-disabled')]).toEqual([id, true, true]);
			expect(get(id).getAttribute('tabindex')).toBe('-1');
		}
		(fixture as ComponentFixture<DisabledHost>).componentInstance.disabled.set(false);
		await fixture.whenStable();
		for (const id of ['trigger', 'clear']) {
			expect([id, get(id).hasAttribute('disabled')]).toEqual([id, false]);
			expect(get(id).getAttribute('tabindex')).toBe('-1');
		}
	});

	it('styles an input for the box right around it, not for a box around its chips or its popup', async () => {
		await mount(NearestBoxHost);
		expect(get('in-chips').dataset['slot']).toBe('combobox-input');
		await userEvent.click(get('trigger'));
		await expect.poll(() => document.querySelector('[data-testid="in-popup"]')).not.toBeNull();
		expect(get('in-popup').dataset['slot']).toBe('combobox-input');
		await userEvent.keyboard('{Escape}');
		await userEvent.click(get('boxed-trigger'));
		await expect.poll(() => document.querySelector('[data-testid="boxed-in-popup"]')).not.toBeNull();
		expect(get('boxed-in-popup').dataset['slot']).toBe('input-group-control');
	});

	it('keeps a trigger that is the only way to open, although the clear button shows', async () => {
		await mount(OpenerHost);
		expect(get('opener-clear').hasAttribute('hidden')).toBe(false);
		expect(classesOf(get('opener'))).toEqual(['spartan-combobox-trigger']);
		expect(get('opener').dataset['slot']).toBe('combobox-trigger');
		await userEvent.click(get('opener'));
		await expect.poll(() => document.querySelector('[data-testid="search"]')).not.toBeNull();
		expect(classesOf(get('opener'))).toEqual(['spartan-combobox-trigger']);
	});

	it('gives its look to the parts of its own combobox, also when it sits in chips', async () => {
		await mount(OpenerHost);
		expect(get('inner-input').dataset['slot']).toBe('combobox-input');
		expect(get('inner-trigger').dataset['slot']).toBe('combobox-trigger');
		expect(classesOf(get('inner-clear'))).toEqual([]);
		expect(get('box-in-chips').dataset['slot']).toBe('input-group-control');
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
