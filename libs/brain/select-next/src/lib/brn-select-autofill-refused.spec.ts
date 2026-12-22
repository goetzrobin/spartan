import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnFormControlChangeDetails } from '@spartan-ng/brain/form-control-next';
import { afterEach, describe, expect, it } from 'vitest';
import { BrnSelectImports } from '../index';
import { settle } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form>
			<div brnSelect name="country" defaultValue="US" [readOnly]="readOnly()" (valueChangeDetails)="changed($event)">
				<button brnSelectTrigger>Country</button>
				<div brnSelectPopup *brnSelectPortal>
					<div brnSelectList>
						<div brnSelectItem value="US" label="United States">United States</div>
						<div brnSelectItem value="CA" label="Canada">Canada</div>
					</div>
				</div>
			</div>
		</form>
	`,
})
class RefusingHost {
	public readonly readOnly = signal(false);
	public readonly cancels = signal(false);

	public changed(details: BrnFormControlChangeDetails<unknown>): void {
		if (this.cancels()) details.cancel();
	}
}

function submitted(): FormDataEntryValue | null {
	const form = document.querySelector('form');
	if (form === null) throw new Error('no form');
	return new FormData(form).get('country');
}

function autofill(value: string): void {
	const element = document.querySelector<HTMLInputElement>('input[name="country"]');
	if (element === null) throw new Error('no hidden input named country');
	element.value = value;
	element.dispatchEvent(new Event('change', { bubbles: true }));
}

describe('BrnSelect form value after an autofill', () => {
	let fixture: ComponentFixture<RefusingHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function mount(): Promise<RefusingHost> {
		fixture = TestBed.createComponent(RefusingHost);
		await settle(fixture);
		expect(submitted()).toBe('US');
		return fixture.componentInstance;
	}

	it('submits the autofilled value the control took', async () => {
		await mount();
		autofill('CA');
		await settle(fixture);
		expect(submitted()).toBe('CA');
	});

	it('submits the kept value when the change is canceled', async () => {
		const host = await mount();
		host.cancels.set(true);
		autofill('CA');
		await settle(fixture);
		expect(submitted()).toBe('US');
	});

	it('submits the kept value when no item matches the text', async () => {
		await mount();
		autofill('Atlantis');
		await settle(fixture);
		expect(submitted()).toBe('US');
	});

	it('submits the kept value while read-only', async () => {
		const host = await mount();
		host.readOnly.set(true);
		await settle(fixture);
		autofill('CA');
		await settle(fixture);
		expect(submitted()).toBe('US');
	});

	it('submits the value, not the label, when the text is the label of the current value', async () => {
		await mount();
		autofill('United States');
		await settle(fixture);
		expect(submitted()).toBe('US');
	});
});
