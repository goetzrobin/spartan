import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { accessible, get, settle, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [id]="id()">
			<div brnSelectLabel data-testid="label">Theme</div>
			<button brnSelectTrigger data-testid="trigger"></button>
			<div brnSelectPopup *brnSelectPortal></div>
		</div>
	`,
})
class RootIdHost {
	public readonly id = signal('first');
}

@Component({
	imports: [BrnSelectImports, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField style="display: flex">
			<label brnFieldLabel data-testid="label" style="margin-right: 150px">Font</label>
			<div brnSelect>
				<button brnSelectTrigger data-testid="trigger" [id]="triggerId()"><brn-select-value /></button>
				<div brnSelectPopup *brnSelectPortal>
					<div brnSelectItem value="sans">Sans-serif</div>
					<div brnSelectItem value="serif">Serif</div>
				</div>
			</div>
		</div>
	`,
})
class FieldLabelHost {
	public readonly triggerId = signal<string | undefined>(undefined);
}

function label(): HTMLLabelElement {
	const element = get('label');
	if (!(element instanceof HTMLLabelElement)) throw new Error('the label is not a <label>');
	return element;
}

async function clickLabel(fixture: ComponentFixture<unknown>): Promise<void> {
	await userEvent.click(label());
	await until(fixture, () => {
		const listbox = accessible('listbox');
		expect(listbox).not.toBe(null);
		expect(document.activeElement).toBe(listbox);
	});
}

describe('SelectRoot.test.tsx › Field › label links', () => {
	it('updates Select.Label linkage when root id changes [sel-286]', async () => {
		const fixture = TestBed.createComponent(RootIdHost);
		await settle(fixture);
		expect(get('trigger').id).toBe('first');

		fixture.componentInstance.id.set('second');
		await settle(fixture);

		expect(get('trigger').getAttribute('aria-labelledby')).toBe('second-label');
		expect(get('trigger').id).toBe('second');
		expect(get('label').id).toBe('second-label');
	});

	it('Field.Label links to trigger and focuses it [sel-288]', async () => {
		const fixture = TestBed.createComponent(FieldLabelHost);
		await settle(fixture);
		expect(get('trigger').id).not.toBe('');
		expect(label().htmlFor).toBe(get('trigger').id);
		expect(get('trigger').getBoundingClientRect().top).toBeLessThan(20);

		await clickLabel(fixture);
	});

	it('Field.Label links to trigger when trigger has an explicit id [sel-289]', async () => {
		const fixture = TestBed.createComponent(FieldLabelHost);
		fixture.componentInstance.triggerId.set('x-id');
		await settle(fixture);
		expect(get('trigger').id).toBe('x-id');
		expect(label().htmlFor).toBe('x-id');

		await clickLabel(fixture);
	});

	it('follows an id of the trigger that changes', async () => {
		const fixture = TestBed.createComponent(FieldLabelHost);
		fixture.componentInstance.triggerId.set('x-id');
		await settle(fixture);

		fixture.componentInstance.triggerId.set('y-id');
		await settle(fixture);

		expect(get('trigger').id).toBe('y-id');
		expect(label().htmlFor).toBe('y-id');
	});

	it('closes on a second click on the label', async () => {
		const fixture = TestBed.createComponent(FieldLabelHost);
		await settle(fixture);
		await clickLabel(fixture);

		label().click();
		await until(fixture, () => expect(get('trigger').getAttribute('aria-expanded')).toBe('false'));
	});

	it('opens once for a press on the trigger, whose own click changes nothing', async () => {
		const fixture = TestBed.createComponent(FieldLabelHost);
		await settle(fixture);

		await userEvent.click(get('trigger'));
		await settle(fixture);
		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
	});
});
