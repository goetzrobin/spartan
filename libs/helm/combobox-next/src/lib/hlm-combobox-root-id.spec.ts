import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { HlmComboboxImports } from '../index';

@Component({
	imports: [HlmComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmCombobox [id]="bound"><input hlmComboboxInput data-testid="bound" /></div>
		<div hlmCombobox id="plain"><input hlmComboboxInput data-testid="plain" /></div>
	`,
})
class RootIdHost {
	public readonly bound = 'first';
}

function ownersOf(id: string): (string | null)[] {
	return Array.from(document.querySelectorAll(`[id="${id}"]`), (element) => element.getAttribute('data-testid'));
}

describe('HlmCombobox root id', () => {
	let fixture: ComponentFixture<RootIdHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(RootIdHost);
		await fixture.whenStable();
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('gives a plain id to the input only', () => {
		expect(ownersOf('plain')).toEqual(['plain']);
	});

	it('passes a bound id through the helm root to the input', () => {
		expect(ownersOf('first')).toEqual(['bound']);
	});
});
