import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnHoverCardImports } from '../index';
import { get, pointer, settle } from './brn-hover-card-test-helpers';

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnHoverCard>
			<a brnHoverCardTrigger href="#a" [delay]="0" [closeDelay]="0" data-testid="trigger">Open</a>
			<div brnHoverCardBackdrop data-testid="backdrop" style="position: fixed; inset: 0"></div>
			<div brnHoverCardContent *brnHoverCardPortal data-testid="content">Content</div>
		</div>
		<button data-testid="after">After</button>
	`,
})
class BackdropHost {}

describe('BrnHoverCardBackdrop', () => {
	it('lets the pointer through, and shows only while the card is in the page [pc-47]', async () => {
		const fixture = TestBed.createComponent(BackdropHost);
		await settle(fixture);
		const backdrop = get('backdrop');
		expect(backdrop.getAttribute('role')).toBe('presentation');
		expect(backdrop.hidden).toBe(true);

		pointer('pointerenter', get('trigger'));
		await settle(fixture);
		expect(backdrop.hidden).toBe(false);
		expect(backdrop.style.pointerEvents).toBe('none');
		expect(backdrop.hasAttribute('data-open')).toBe(true);
		const box = get('after').getBoundingClientRect();
		expect(document.elementFromPoint(box.left + 2, box.top + 2)).toBe(get('after'));

		pointer('pointerleave', get('trigger'), get('after'));
		document.dispatchEvent(new PointerEvent('pointermove', { clientX: 0, clientY: 2000, bubbles: true }));
		await settle(fixture, 30);
		expect(backdrop.hidden).toBe(true);
		expect(backdrop.hasAttribute('data-closed')).toBe(true);
		fixture.destroy();
	});
});
