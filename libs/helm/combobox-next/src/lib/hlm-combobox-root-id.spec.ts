import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { HlmComboboxImports } from '../index';

@Component({
	imports: [HlmComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmCombobox [id]="id()"><input hlmComboboxInput data-testid="bound" /></div>
		<div hlmCombobox id="plain"><input hlmComboboxInput data-testid="plain" /></div>
	`,
})
class RootIdHost {
	public readonly id = signal('first');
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

	it('gives the id to the input only', () => {
		expect(ownersOf('plain')).toEqual(['plain']);
		expect(ownersOf('first')).toEqual(['bound']);
	});

	it('moves the id of the input with the binding on the root', async () => {
		fixture.componentInstance.id.set('second');
		await fixture.whenStable();
		expect(ownersOf('second')).toEqual(['bound']);
		expect(ownersOf('first')).toEqual([]);
	});
});
