import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnHoverCardImports, createBrnHoverCardHandle } from '../index';
import { find, get, pointer, settle } from './brn-hover-card-test-helpers';

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnHoverCard>
			<a brnHoverCardTrigger href="#a" [delay]="0" [closeDelay]="0" data-testid="trigger">Link</a>
			<div brnHoverCardContent *brnHoverCardPortal="let card; container: '#card-host'" data-testid="content">
				Content
			</div>
		</div>
	`,
})
class ContainedHost {}

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<a brnHoverCardTrigger href="#a" id="known" [handle]="handle" data-testid="trigger">Link</a>
		<div brnHoverCard [handle]="handle">
			<div brnHoverCardContent *brnHoverCardPortal data-testid="content">Content</div>
		</div>
	`,
})
class HandleHost {
	public readonly handle = createBrnHoverCardHandle();
}

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<a brnHoverCardTrigger href="#a" id="known" [handle]="handle" data-testid="trigger">Link</a>
		@if (attached()) {
			<div brnHoverCard [handle]="handle">
				<div brnHoverCardContent *brnHoverCardPortal data-testid="content">Content</div>
			</div>
		}
	`,
})
class DetachableHost {
	public readonly handle = createBrnHoverCardHandle();
	public readonly attached = signal(false);
}

describe('BrnHoverCard portal and handle', () => {
	it('puts the card into the element given as its container [ngpc-23]', async () => {
		const host = document.createElement('div');
		host.id = 'card-host';
		document.body.append(host);
		try {
			const fixture = TestBed.createComponent(ContainedHost);
			await settle(fixture);
			pointer('pointerenter', get('trigger'));
			await settle(fixture, 20);
			expect(host.contains(get('content'))).toBe(true);
			fixture.destroy();
		} finally {
			host.remove();
		}
	});

	it('throws when the handle opens a trigger id that no trigger uses, and opens a known one [pc-99]', async () => {
		const fixture = TestBed.createComponent(HandleHost);
		await settle(fixture);
		const handle = fixture.componentInstance.handle;
		expect(() => {
			handle.open('unknown');
		}).toThrow('BrnPopover: no trigger uses the id "unknown".');
		await settle(fixture);
		expect(find('content')).toBeNull();
		handle.open('known');
		await settle(fixture);
		expect(get('content').hasAttribute('data-open')).toBe(true);
		fixture.destroy();
	});

	it('does nothing and warns while no hover card uses the handle, and follows the card that does [pc-100]', async () => {
		const fixture = TestBed.createComponent(DetachableHost);
		await settle(fixture);
		const { handle, attached } = fixture.componentInstance;
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		handle.open('known');
		await settle(fixture);
		expect(warn).toHaveBeenCalledWith('BrnPopover: handle.open() was called while no popover uses this handle.');
		expect(handle.isOpen()).toBe(false);
		warn.mockRestore();

		attached.set(true);
		await settle(fixture);
		handle.open('known');
		await settle(fixture);
		expect(get('content').hasAttribute('data-open')).toBe(true);
		expect(get('trigger').hasAttribute('data-popup-open')).toBe(true);

		attached.set(false);
		await settle(fixture);
		expect(handle.isOpen()).toBe(false);
		expect(get('trigger').hasAttribute('data-popup-open')).toBe(false);
		const again = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		handle.close();
		expect(again).toHaveBeenCalledWith('BrnPopover: handle.close() was called while no popover uses this handle.');
		again.mockRestore();

		attached.set(true);
		await settle(fixture);
		handle.open('known');
		await settle(fixture);
		expect(get('content').hasAttribute('data-open')).toBe(true);
		fixture.destroy();
	});
});
