import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnSelectImports } from '../index';
import { settle } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [name]="name()" [autoComplete]="autoComplete()" [required]="required()">
			<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
		</div>
	`,
})
class HiddenInputHost {
	public readonly name = signal<string | undefined>(undefined);
	public readonly autoComplete = signal<string | undefined>(undefined);
	public readonly required = signal(false);
}

function hiddenInput(): HTMLInputElement {
	const input = document.querySelector<HTMLInputElement>('input[aria-hidden]');
	if (input === null) throw new Error('no hidden input');
	return input;
}

describe('SelectRoot.test.tsx › hiddenInputTypeTests, on the rewrite', () => {
	let fixture: ComponentFixture<HiddenInputHost>;

	beforeEach(() => {
		fixture = TestBed.createComponent(HiddenInputHost);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('is hidden when the control takes no part in a form [sel-506]', async () => {
		await settle(fixture);

		expect(hiddenInput().getAttribute('type')).toBe('hidden');
	});

	it.each([
		{ name: 'name', set: (host: HiddenInputHost) => host.name.set('field') },
		{ name: 'autoComplete', set: (host: HiddenInputHost) => host.autoComplete.set('country') },
		{ name: 'required', set: (host: HiddenInputHost) => host.required.set(true) },
	])('is a text input when $name is set [sel-507]', async ({ set }) => {
		set(fixture.componentInstance);
		await settle(fixture);

		expect(hiddenInput().hasAttribute('type')).toBe(false);
		expect(hiddenInput().type).toBe('text');
	});
});
