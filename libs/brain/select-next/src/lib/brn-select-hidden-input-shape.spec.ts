import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { afterEach, describe, expect, it } from 'vitest';
import { BrnSelectImports } from '../index';
import { settle } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField>
			<div brnSelect>
				<button brnSelectTrigger>Open</button>
			</div>
		</div>
	`,
})
class InFieldHost {}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect required>
			<button brnSelectTrigger>Open</button>
		</div>
	`,
})
class RequiredHost {}

function hiddenInput(): HTMLInputElement {
	const input = document.querySelector<HTMLInputElement>('input[aria-hidden]');
	if (input === null) throw new Error('no hidden input');
	return input;
}

function rect(element: HTMLElement): { top: number; width: number; height: number } {
	const { top, width, height } = element.getBoundingClientRect();
	return { top, width, height };
}

describe('hiddenInputTypeTests and hiddenInputSizeTests on the rewrite', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	it('is a text input inside Field.Root [sel-508]', async () => {
		fixture = TestBed.createComponent(InFieldHost);
		await settle(fixture);
		expect(hiddenInput().hasAttribute('type')).toBe(false);
	});

	it('grows from zero size to an on-screen 1px box when reported invalid [sel-510]', async () => {
		fixture = TestBed.createComponent(RequiredHost);
		await settle(fixture);
		const input = hiddenInput();
		input.setCustomValidity('Invalid');
		expect(input.validity.valid).toBe(false);
		expect(rect(input)).toEqual({ top: 0, width: 0, height: 0 });
		input.reportValidity();
		await settle(fixture);
		expect(rect(input)).toEqual({ top: 0, width: 1, height: 1 });
	});
});
