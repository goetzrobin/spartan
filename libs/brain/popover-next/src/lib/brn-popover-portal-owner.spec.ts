import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports, type BrnPortalOwnerRole, provideBrnPopoverPortalOwner } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	selector: 'brn-portal-owner-test',
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div data-testid="bar">
			<div brnPopover [defaultOpen]="true">
				<div brnPopoverPopup *brnPopoverPortal data-testid="content">Content</div>
			</div>
		</div>
	`,
})
class PortalOwnerHost {}

async function render(role: BrnPortalOwnerRole | null): Promise<ComponentFixture<PortalOwnerHost>> {
	if (role !== null)
		TestBed.overrideComponent(PortalOwnerHost, { set: { providers: [provideBrnPopoverPortalOwner(role)] } });
	const fixture = TestBed.createComponent(PortalOwnerHost);
	fixture.detectChanges();
	await fixture.whenStable();
	fixture.detectChanges();
	return fixture;
}

function positionerId(): string {
	return document.querySelector('[data-testid="content"]')?.closest('[data-brn-popover-positioner]')?.id ?? '';
}

describe.each(brnChangeDetectionModes)('BrnPopoverPortal owner (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	it('places no owner by default', async () => {
		const fixture = await render(null);
		expect(document.querySelector('span[aria-owns]')).toBeNull();
		fixture.destroy();
	});

	it('places an owner without a role that owns the positioner for plain', async () => {
		const fixture = await render('plain');
		const owner = document.querySelector('[data-testid="bar"] span[aria-owns]');
		expect(positionerId()).not.toBe('');
		expect(owner?.getAttribute('aria-owns')).toBe(positionerId());
		expect(owner?.hasAttribute('role')).toBe(false);
		fixture.destroy();
		expect(document.querySelector('span[aria-owns]')).toBeNull();
	});

	it('places an owner with the group role for group', async () => {
		const fixture = await render('group');
		const owner = document.querySelector('[data-testid="bar"] span[aria-owns]');
		expect(owner?.getAttribute('aria-owns')).toBe(positionerId());
		expect(owner?.getAttribute('role')).toBe('group');
		fixture.destroy();
	});
});
