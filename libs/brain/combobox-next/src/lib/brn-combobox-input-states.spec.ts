import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, input, settle, until } from './brn-combobox-testing.test';

interface InputOptions {
	readonly rootDisabled?: boolean;
	readonly inputDisabled?: boolean;
	readonly readOnly?: boolean;
	readonly required?: boolean;
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			[disabled]="options().rootDisabled ?? false"
			[readOnly]="options().readOnly ?? false"
			[required]="options().required ?? false"
			(inputValueChange)="inputValues.push($event)"
			(openChangeDetails)="details.push($event)"
		>
			<input brnComboboxInput data-testid="input" [disabled]="options().inputDisabled ?? false" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList data-testid="list">
					<div brnComboboxItem value="a" data-testid="a">a</div>
					<div brnComboboxItem value="b">b</div>
				</div>
			</div>
		</div>
	`,
})
class InputStatesHost {
	public readonly options = signal<InputOptions>({});
	public readonly inputValues: string[] = [];
	public readonly details: BrnPopoverChangeDetails[] = [];
}

describe('BrnComboboxInput states', () => {
	let fixture: ComponentFixture<InputStatesHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function mount(options: InputOptions = {}) {
		fixture = TestBed.createComponent(InputStatesHost);
		fixture.componentInstance.options.set(options);
		await settle(fixture);
	}

	it('should render aria-disabled attribute when disabled [cbx-94]', async () => {
		await mount({ inputDisabled: true });
		expect(input().hasAttribute('disabled')).toBe(true);
	});

	it('should inherit disabled state from ComboboxRoot [cbx-95]', async () => {
		await mount({ rootDisabled: true });
		expect(input().hasAttribute('disabled')).toBe(true);
	});

	it('should not open popup when disabled [cbx-97]', async () => {
		await mount({ inputDisabled: true });
		input().click();
		await settle(fixture);
		expect(find('list')).toBeNull();
	});

	it('should prioritize local disabled over root disabled [cbx-98]', async () => {
		await mount({ rootDisabled: false, inputDisabled: true });
		expect(input().hasAttribute('disabled')).toBe(true);
	});

	it('should render aria-readonly and readonly attributes when readOnly [cbx-102]', async () => {
		await mount({ readOnly: true });
		expect(input().getAttribute('aria-readonly')).toBe('true');
		expect(input().hasAttribute('readonly')).toBe(true);
	});

	it('should open popup when readOnly [cbx-103]', async () => {
		await mount({ readOnly: true });
		await userEvent.click(input());
		await until(fixture, () => {
			expect(get('list').getAttribute('aria-readonly')).toBe('true');
		});
	});

	it('should not change the input value when typing while readOnly [cbx-104]', async () => {
		await mount({ readOnly: true });
		await userEvent.type(input(), 'a');
		await settle(fixture);
		expect(input().value).toBe('');
		expect(fixture.componentInstance.inputValues).toEqual([]);
	});

	it('allows interactions when readOnly={false} [cbx-105]', async () => {
		await mount({ readOnly: false });
		await userEvent.click(input());
		await until(fixture, () => {
			expect(find('a')).not.toBeNull();
		});
		await userEvent.click(get('a'));
		await until(fixture, () => {
			expect(input().value).toBe('a');
		});
	});

	it('sets aria-required attribute when required [cbx-106]', async () => {
		await mount({ required: true });
		expect(input().getAttribute('aria-required')).toBe('true');
	});

	it('fires with reason input-press when Input is clicked [cbx-107]', async () => {
		await mount();
		await userEvent.click(input());
		await until(fixture, () => {
			const last = fixture.componentInstance.details.at(-1);
			expect(last?.open).toBe(true);
			expect(last?.reason).toBe('input-press');
		});
	});
});
