import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { AutocompleteHost, option, settle } from './brn-autocomplete-testing.test';

describe('BrnAutocomplete prop: onItemHighlighted', () => {
	let fixture: ComponentFixture<AutocompleteHost>;

	afterEach(() => {
		fixture.destroy();
	});

	it('passes native mouse and pointer events for pointer highlights [ac-30]', async () => {
		fixture = TestBed.createComponent(AutocompleteHost);
		const host = fixture.componentInstance;
		host.items.set(['apple']);
		host.open.set(true);
		await settle(fixture);

		const apple = option('apple');
		const hoverEvent = new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', movementX: 1 });
		apple.dispatchEvent(hoverEvent);
		await settle(fixture);
		expect(host.highlights.at(-1)).toEqual({ value: 'apple', index: 0, reason: 'pointer', event: hoverEvent });

		const outside = document.createElement('div');
		document.body.append(outside);
		const leaveEvent = new PointerEvent('pointerleave', { pointerType: 'mouse', relatedTarget: outside });
		apple.dispatchEvent(leaveEvent);
		await settle(fixture);
		outside.remove();
		expect(host.highlights.at(-1)).toEqual({ value: undefined, index: -1, reason: 'pointer', event: leaveEvent });
	});
});
