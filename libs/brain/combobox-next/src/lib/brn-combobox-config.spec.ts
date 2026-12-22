import { ChangeDetectionStrategy, Component, Directive, inject, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BRN_COMBOBOX_OPTIONS, BrnComboboxImports, provideBrnComboboxConfig } from '../index';
import { get, input, settle, until, visibleOptions } from './brn-combobox-testing.test';

@Directive({
	selector: '[brnTestConfig]',
	providers: [
		provideBrnComboboxConfig({
			autoHighlight: 'always',
			highlightItemOnHover: false,
			keepHighlight: true,
			loopFocus: false,
			openOnInputClick: false,
			limit: 2,
			hiddenInputFocusable: true,
		}),
	],
})
class AppConfig {}

@Directive({ selector: '[brnTestInner]', providers: [provideBrnComboboxConfig({ limit: 3 })] })
class InnerConfig {}

@Directive({ selector: '[brnTestRead]', host: { '[attr.data-settings]': '_text()' } })
class ReadSettings {
	private readonly _options = inject(BRN_COMBOBOX_OPTIONS);
	protected _text(): string {
		const options = this._options;
		return [
			options.autoHighlight(),
			options.highlightItemOnHover(),
			options.keepHighlight(),
			options.loopFocus(),
			options.openOnInputClick(),
			options.limit(),
			options.hiddenInputFocusable(),
		].join(' ');
	}
}

@Component({
	imports: [BrnComboboxImports, AppConfig, InnerConfig, ReadSettings],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox brnTestRead data-testid="default"></div>
		<div brnTestConfig>
			<div brnCombobox brnTestRead data-testid="config"></div>
			<div
				brnCombobox
				brnTestRead
				data-testid="unset"
				[autoHighlight]="unset()"
				[highlightItemOnHover]="unset()"
				[keepHighlight]="unset()"
				[loopFocus]="unset()"
				[openOnInputClick]="unset()"
				[limit]="unset()"
				[hiddenInputFocusable]="unset()"
			></div>
			<div
				brnCombobox
				brnTestRead
				highlightItemOnHover
				loopFocus
				openOnInputClick
				data-testid="input"
				[autoHighlight]="false"
				[keepHighlight]="false"
				[limit]="-1"
				[hiddenInputFocusable]="false"
			></div>
			<div brnTestInner><div brnCombobox brnTestRead data-testid="inner"></div></div>
		</div>
	`,
})
class ConfigHost {
	public readonly unset = signal<null | undefined>(undefined);
}

interface Person {
	readonly id: number;
	readonly name: string;
}

const startsWith = (item: Person, query: string): boolean => item.name.startsWith(query);
const sameId = (item: Person, value: Person): boolean => item.id === value.id;

@Directive({
	selector: '[brnTestFunctions]',
	providers: [provideBrnComboboxConfig({ filter: startsWith, isItemEqualToValue: sameId })],
})
class FunctionConfig {}

@Component({
	imports: [BrnComboboxImports, FunctionConfig],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTestFunctions>
			<div brnCombobox [defaultValue]="{ id: 2, name: 'Anna' }" [filter]="filter()" [itemToStringLabel]="nameOf">
				<input brnComboboxInput data-testid="input" />
				<div brnComboboxPopup *brnComboboxPortal>
					<div brnComboboxList>
						@for (person of people; track person.id) {
							<div brnComboboxItem [value]="person" [attr.data-testid]="person.name">{{ person.name }}</div>
						}
					</div>
				</div>
			</div>
		</div>
	`,
})
class FunctionHost {
	public readonly filter = signal<null | undefined>(undefined);
	public readonly people: readonly Person[] = [
		{ id: 1, name: 'Hannah' },
		{ id: 2, name: 'Anna' },
	];
	public readonly nameOf = (person: Person): string => person.name;
}

const CONFIGURED = 'always false true false false 2 true';

describe('BrnCombobox config', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	it.each([
		{ id: 'default', settings: 'off true false true true  false', rule: 'uses the brain defaults without a config' },
		{ id: 'config', settings: CONFIGURED, rule: 'puts the config over the defaults' },
		{ id: 'input', settings: 'off true false true true  false', rule: 'puts an input over the config' },
		{
			id: 'inner',
			settings: 'always false true false false 3 true',
			rule: 'inherits each key a nested config leaves out',
		},
	])('$rule', async ({ id, settings }) => {
		fixture = TestBed.createComponent(ConfigHost);
		await settle(fixture);
		expect(get(id).getAttribute('data-settings')).toBe(settings);
	});

	it.each([null, undefined])('falls through to the config when an input is %s', async (unset) => {
		const created = TestBed.createComponent(ConfigHost);
		fixture = created;
		created.componentInstance.unset.set(unset);
		await settle(fixture);
		expect(get('unset').getAttribute('data-settings')).toBe(CONFIGURED);
	});

	it('takes filter and isItemEqualToValue from the config', async () => {
		fixture = TestBed.createComponent(FunctionHost);
		await settle(fixture);
		await userEvent.click(input());
		await until(fixture, () => {
			expect(visibleOptions()).toHaveLength(2);
		});
		expect(get('Anna').getAttribute('aria-selected')).toBe('true');
		await userEvent.fill(input(), 'An');
		await until(fixture, () => {
			expect(visibleOptions().map((option) => option.textContent)).toEqual(['Anna']);
		});
	});

	it('keeps a null filter input off, whatever the config filters', async () => {
		const created = TestBed.createComponent(FunctionHost);
		fixture = created;
		created.componentInstance.filter.set(null);
		await settle(fixture);
		await userEvent.fill(input(), 'An');
		await until(fixture, () => {
			expect(visibleOptions()).toHaveLength(2);
		});
	});
});
