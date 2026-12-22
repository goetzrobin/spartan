import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import type { BrnFormControlChangeDetails } from '@spartan-ng/brain/form-control-next';
import { BrnSelectImports } from '../index';
import { find, get, settle, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField validationMode="onChange" [validate]="validate">
			<div brnSelect name="country">
				<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
				<div brnSelectPopup *brnSelectPortal>
					<div brnSelectItem value="US">United States</div>
					<div brnSelectItem value="CA">Canada</div>
				</div>
			</div>
		</div>
	`,
})
class ValidatedHost {
	public readonly validate = vi.fn((value: unknown) => (value === 'CA' ? null : 'error'));
}

@Component({
	imports: [BrnSelectImports, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnForm [errors]="{ country: 'server error' }">
			<div brnField name="country">
				<div
					brnSelect
					[disabled]="disabled()"
					[readOnly]="readOnly()"
					(valueChange)="changes.push($event)"
					(valueChangeDetails)="changed($event)"
				>
					<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
					<div brnSelectPopup *brnSelectPortal>
						<div brnSelectItem value="US">United States</div>
						<div brnSelectItem value="CA">Canada</div>
					</div>
				</div>
				<div brnFieldError data-testid="error"></div>
			</div>
		</form>
	`,
})
class ServerErrorHost {
	public readonly disabled = signal(false);
	public readonly readOnly = signal(false);
	public readonly cancels = signal(false);
	public readonly changes: unknown[] = [];

	public changed(details: BrnFormControlChangeDetails<unknown>): void {
		if (this.cancels()) details.cancel();
	}
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect name="country" [disabled]="disabled()" [readOnly]="readOnly()" (valueChange)="changes.push($event)">
			<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal>
				<div brnSelectItem value="US">United States</div>
				<div brnSelectItem value="CA">Canada</div>
			</div>
		</div>
	`,
})
class LockedHost {
	public readonly disabled = signal(false);
	public readonly readOnly = signal(false);
	public readonly changes: unknown[] = [];
}

async function render<Host>(host: new () => Host, setup: (host: Host) => void = () => undefined) {
	const fixture = TestBed.createComponent(host);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

function hiddenInput(): HTMLInputElement {
	const element = document.querySelector<HTMLInputElement>('input[name="country"]');
	if (element === null) throw new Error('no hidden input named country');
	return element;
}

function autofill(value: string): void {
	const element = hiddenInput();
	element.value = value;
	element.dispatchEvent(new Event('change', { bubbles: true }));
}

const LOCKS = [
	{ lock: 'disabled', disabled: true, readOnly: false },
	{ lock: 'readOnly', disabled: false, readOnly: true },
];

describe('SelectRoot.test.tsx › autofill and the field', () => {
	it('marks the field dirty and validates after successful autofill [sel-213]', async () => {
		const fixture = await render(ValidatedHost);
		const validate = fixture.componentInstance.validate;
		expect(get('trigger').hasAttribute('data-dirty')).toBe(false);

		autofill('CA');
		await until(fixture, () => expect(validate).toHaveBeenCalled());

		expect(validate.mock.lastCall?.[0]).toBe('CA');
		expect(get('trigger').getAttribute('data-dirty')).toBe('');
	});

	it('does not update field state when autofill is canceled [sel-214]', async () => {
		const fixture = await render(ServerErrorHost, (host) => host.cancels.set(true));
		expect(get('trigger').hasAttribute('data-dirty')).toBe(false);
		expect(get('error').textContent).toContain('server error');

		autofill('CA');
		await settle(fixture);

		expect(get('trigger').hasAttribute('data-dirty')).toBe(false);
		expect(get('error').textContent).toContain('server error');
	});

	it('clears the server error when the autofill is taken', async () => {
		const fixture = await render(ServerErrorHost);
		expect(get('error').textContent).toContain('server error');

		autofill('CA');
		await settle(fixture);

		expect(fixture.componentInstance.changes).toEqual(['CA']);
		expect(find('error')?.textContent ?? '').not.toContain('server error');
	});

	it.each(LOCKS)('ignores hidden-input autofill when $lock with a field [sel-219]', async ({ disabled, readOnly }) => {
		const fixture = await render(ServerErrorHost, (host) => {
			host.disabled.set(disabled);
			host.readOnly.set(readOnly);
		});
		expect(get('error').textContent).toContain('server error');

		autofill('CA');
		await settle(fixture);

		expect(fixture.componentInstance.changes).toEqual([]);
		expect(hiddenInput().value).toBe('');
		expect(get('error').textContent).toContain('server error');
	});

	it.each(LOCKS)(
		'ignores hidden-input autofill when $lock without a field [sel-219]',
		async ({ disabled, readOnly }) => {
			const fixture = await render(LockedHost, (host) => {
				host.disabled.set(disabled);
				host.readOnly.set(readOnly);
			});

			autofill('CA');
			await settle(fixture);

			expect(fixture.componentInstance.changes).toEqual([]);
			expect(hiddenInput().value).toBe('');
			expect(find('error')).toBe(null);
		},
	);
});
