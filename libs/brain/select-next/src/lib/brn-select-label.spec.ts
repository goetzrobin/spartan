import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { accessible, find, get, settle } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect>
			@if (withLabel()) {
				<div brnSelectLabel data-testid="label">Font</div>
			}
			<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal>
				<div brnSelectItem value="sans">Sans-serif</div>
				<div brnSelectItem value="serif">Serif</div>
			</div>
		</div>
	`,
})
class LabelHost {
	public readonly withLabel = signal(true);
}

@Component({
	imports: [BrnSelectImports, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField [disabled]="disabled()">
			<label brnFieldLabel data-testid="label">Font</label>
			<div brnSelect [id]="rootId()">
				<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
				<div brnSelectPopup *brnSelectPortal>
					<div brnSelectItem value="sans">Sans-serif</div>
					<div brnSelectItem value="serif">Serif</div>
				</div>
			</div>
		</div>
	`,
})
class FieldLabelHost {
	public readonly rootId = signal<string | undefined>(undefined);
	public readonly disabled = signal(false);
}

async function render<Host>(host: new () => Host, setup: (host: Host) => void = () => undefined) {
	const fixture = TestBed.createComponent(host);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

describe('SelectRoot.test.tsx › Field › Select.Label on the rewrite', () => {
	it('Select.Label [sel-284]', async () => {
		const fixture = await render(LabelHost);

		expect(get('label').id).not.toBe('');
		expect(get('trigger').getAttribute('aria-labelledby')).toBe(get('label').id);

		fixture.componentInstance.withLabel.set(false);
		await settle(fixture);
		expect(get('trigger').hasAttribute('aria-labelledby')).toBe(false);
	});

	it('Select.Label focuses trigger without opening [sel-287]', async () => {
		const fixture = await render(LabelHost);

		await userEvent.click(get('label'));
		await settle(fixture);

		expect(document.activeElement).toBe(get('trigger'));
		expect(accessible('listbox')).toBe(null);
		expect(get('trigger').getAttribute('aria-expanded')).toBe('false');
	});

	it('applies the root id to the trigger [sel-253]', async () => {
		await render(FieldLabelHost, (host) => host.rootId.set('test-id'));

		expect(get('trigger').id).toBe('test-id');
		expect((get('label') as HTMLLabelElement).htmlFor).toBe('test-id');
	});

	it('should receive disabled prop from Field.Root [sel-254]', async () => {
		await render(FieldLabelHost, (host) => host.disabled.set(true));

		expect(get('trigger').hasAttribute('disabled')).toBe(true);
		expect(find('label')).not.toBe(null);
	});
});
