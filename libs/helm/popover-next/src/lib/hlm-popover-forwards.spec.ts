import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnPopover } from '@spartan-ng/brain/popover-next';
import { HlmPopoverImports } from '../index';

@Component({
	imports: [HlmPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div #target data-testid="target"></div>
		<ng-container
			hlmPopover
			#root="hlmPopover"
			defaultOpen
			sideCollision="shift"
			alignCollision="none"
			fallbackAxisSide="end"
			arrowPadding="6"
			trackPosition
			triggerRemoved="close"
		>
			<button hlmPopoverTrigger>Open</button>
			<hlm-popover-content
				*hlmPopoverPortal="let ctx; container: target"
				id="custom-content"
				[aria-describedby]="describedBy"
				data-testid="content"
			>
				<p id="note">Note</p>
				<button hlmPopoverClose disabled data-testid="close">Close</button>
			</hlm-popover-content>
		</ng-container>
	`,
})
class ForwardsHost {
	public readonly describedBy = 'note';
	public readonly root = viewChild.required('root', { read: BrnPopover });
}

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

describe('HlmPopover forwards', () => {
	it('forwards the positioning inputs, the content id and description, the portal container and close disabled', async () => {
		const fixture = TestBed.createComponent(ForwardsHost);
		fixture.detectChanges();
		await fixture.whenStable();
		fixture.detectChanges();
		const root = fixture.componentInstance.root();
		expect(root.sideCollision()).toBe('shift');
		expect(root.alignCollision()).toBe('none');
		expect(root.fallbackAxisSide()).toBe('end');
		expect(root.arrowPadding()).toBe(6);
		expect(root.trackPosition()).toBe(true);
		expect(root.triggerRemoved()).toBe('close');
		const content = get('content');
		expect(get('target').contains(content)).toBe(true);
		expect(content.id).toBe('custom-content');
		expect(content.getAttribute('aria-describedby')).toBe('note');
		expect(get('close').getAttribute('aria-disabled')).toBe('true');
		fixture.destroy();
	});
});
