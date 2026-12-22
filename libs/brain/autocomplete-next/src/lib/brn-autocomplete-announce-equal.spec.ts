import { ChangeDetectionStrategy, Component, Directive, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnAutocompleteImports, provideBrnAutocompleteConfig } from '../index';
import { input, listbox, option, settle, until } from './brn-autocomplete-testing.test';

type App = 'default' | 'silent';

@Directive({
	selector: '[brnTestSilent]',
	providers: [provideBrnAutocompleteConfig({ announceEqualValue: false })],
})
class SilentConfig {}

@Component({
	selector: 'brn-test-equal',
	imports: [BrnAutocompleteImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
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
	`,
})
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
	imports: [EqualHost, SilentConfig],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (app() === 'silent') {
			<brn-test-equal brnTestSilent />
		} @else {
			<brn-test-equal />
		}
	`,
})
class AppHost {
	public readonly app = signal<App>('default');
	public readonly host = viewChild.required(EqualHost);
}

describe('BrnAutocomplete prop: announceEqualValue', () => {
	let fixture: ComponentFixture<AppHost>;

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

	async function create(app: App, announces: boolean | undefined) {
		fixture = TestBed.createComponent(AppHost);
		fixture.componentInstance.app.set(app);
		fixture.detectChanges();
		const host = fixture.componentInstance.host();
		host.announceEqualValue.set(announces);
		await settle(fixture);
		const reported: (string | null)[] = [];
		host.control.valueChanges.subscribe((value) => reported.push(value));
		return { host, reported };
	}

	afterEach(() => {
		fixture.destroy();
	});

	it.each<{ app: App; prop: boolean | undefined; emitted: readonly string[] }>([
		{ app: 'default', prop: undefined, emitted: ['alpha'] },
		{ app: 'default', prop: false, emitted: [] },
		{ app: 'silent', prop: undefined, emitted: [] },
		{ app: 'silent', prop: true, emitted: ['alpha'] },
	])(
		'tells the form, closes and submits for a pick of the current value (app $app, prop $prop)',
		async ({ app, prop, emitted }) => {
			const { host, reported } = await create(app, prop);
			await pick('alpha');

			expect(host.changes).toEqual(emitted);
			expect(host.details).toEqual(emitted);
			expect(reported).toEqual(['alpha']);
			expect(host.submissions).toBe(1);
		},
	);

	it('announces another value also when equal ones are silent', async () => {
		const { host, reported } = await create('default', false);
		await userEvent.clear(input());
		await pick('beta');

		expect(host.changes).toEqual(['', 'beta']);
		expect(host.details).toEqual(['', 'beta']);
		expect(reported).toEqual(['', 'beta']);
	});

	it('follows the input when it changes', async () => {
		const { host } = await create('default', false);
		await pick('alpha');
		expect(host.changes).toEqual([]);

		host.announceEqualValue.set(true);
		await settle(fixture);
		await pick('alpha');
		expect(host.changes).toEqual(['alpha']);
	});
});
