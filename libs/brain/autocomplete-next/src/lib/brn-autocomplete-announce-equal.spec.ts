import { ChangeDetectionStrategy, Component, Directive, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnAutocompleteImports, provideBrnAutocompleteConfig } from '../index';
import { input, listbox, option, settle, until } from './brn-autocomplete-testing.test';

@Directive({
	selector: '[brnTestSilent]',
	providers: [provideBrnAutocompleteConfig({ announceEqualValue: false })],
})
class SilentConfig {}

const AUTOCOMPLETE = `
	<form (submit)="submitted($event)">
		<div
			brnAutocomplete
			submitOnItemClick
			[announceEqualValue]="announceEqualValue()"
			[formControl]="control"
			(valueChange)="changes.push($event)"
			(valueChangeDetails)="details.push($event.value)"
		>
			<input brnAutocompleteInput data-testid="input" />
			<div brnAutocompletePopup *brnAutocompletePortal>
				<div brnAutocompleteList>
					<div brnAutocompleteItem value="alpha">alpha</div>
					<div brnAutocompleteItem value="beta">beta</div>
				</div>
			</div>
		</div>
	</form>
`;

const imports = [BrnAutocompleteImports, ReactiveFormsModule, SilentConfig];

@Component({ imports, changeDetection: ChangeDetectionStrategy.OnPush, template: AUTOCOMPLETE })
class EqualHost {
	public readonly announceEqualValue = signal<boolean | undefined>(undefined);
	public readonly control = new FormControl('alpha');
	public readonly changes: string[] = [];
	public readonly details: string[] = [];
	public submissions = 0;

	public submitted(event: SubmitEvent): void {
		event.preventDefault();
		this.submissions++;
	}
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTestSilent>${AUTOCOMPLETE}</div>
	`,
})
class SilentHost extends EqualHost {}

describe('BrnAutocomplete prop: announceEqualValue', () => {
	let fixture: ComponentFixture<EqualHost>;

	async function pick(name: string): Promise<void> {
		await userEvent.click(input());
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(option(name)).toBeVisible();
		});
		await userEvent.click(option(name));
		await until(fixture, () => {
			expect(listbox()).toBeNull();
		});
	}

	async function create(host: typeof EqualHost, announces: boolean | undefined) {
		fixture = TestBed.createComponent(host);
		const { componentInstance } = fixture;
		componentInstance.announceEqualValue.set(announces);
		await settle(fixture);
		const reported: (string | null)[] = [];
		componentInstance.control.valueChanges.subscribe((value) => reported.push(value));
		return { host: componentInstance, reported };
	}

	afterEach(() => {
		fixture.destroy();
	});

	it.each([
		{ app: 'default', component: EqualHost, prop: undefined, emitted: ['alpha'] },
		{ app: 'default', component: EqualHost, prop: false, emitted: [] },
		{ app: 'silent', component: SilentHost, prop: undefined, emitted: [] },
		{ app: 'silent', component: SilentHost, prop: true, emitted: ['alpha'] },
	])(
		'tells the form, closes and submits for a pick of the current value (app $app, prop $prop)',
		async ({ component, prop, emitted }) => {
			const { host, reported } = await create(component, prop);
			await pick('alpha');

			expect(host.changes).toEqual(emitted);
			expect(host.details).toEqual(emitted);
			expect(reported).toEqual(['alpha']);
			expect(host.submissions).toBe(1);
		},
	);

	it('announces another value also when equal ones are silent', async () => {
		const { host, reported } = await create(EqualHost, false);
		await userEvent.clear(input());
		await pick('beta');

		expect(host.changes).toEqual(['', 'beta']);
		expect(host.details).toEqual(['', 'beta']);
		expect(reported).toEqual(['', 'beta']);
	});

	it('follows the input when it changes', async () => {
		const { host } = await create(EqualHost, false);
		await pick('alpha');
		expect(host.changes).toEqual([]);

		host.announceEqualValue.set(true);
		await settle(fixture);
		await pick('alpha');
		expect(host.changes).toEqual(['alpha']);
	});
});
