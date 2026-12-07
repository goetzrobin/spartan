import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnDialogImports } from '../index';
import { find, get, settle } from './brn-dialog-testing';

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="outside">Outside</button>
		<div brnDialog [modal]="false" [open]="open()" (openChange)="open.set($event)" [keepMounted]="keepMounted()">
			<button brnDialogTrigger data-testid="trigger">Open</button>
			<div brnDialogViewport *brnDialogPortal data-testid="viewport" style="position: fixed; inset: 0">
				<div brnDialogContent data-testid="popup" style="position: fixed; top: 100px; left: 100px; width: 200px">
					Content
					<div brnDialog>
						<button brnDialogTrigger data-testid="open-nested">Nested</button>
						<div brnDialogViewport *brnDialogPortal data-testid="nested-viewport">
							<div brnDialogContent data-testid="nested" style="position: fixed; top: 200px; left: 200px">Nested</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class Host {
	public readonly open = signal(false);
	public readonly keepMounted = signal(false);
}

describe('BrnDialogViewport', () => {
	let fixture: ComponentFixture<Host>;
	let host: Host;

	beforeEach(async () => {
		fixture = TestBed.createComponent(Host);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('renders only when the dialog is mounted by default, around the popup [dlg-118]', async () => {
		expect(find('viewport')).toBeNull();

		await userEvent.click(get('trigger'));
		await settle(fixture);

		const viewport = get('viewport');
		expect(viewport.contains(get('popup'))).toBe(true);
		expect(viewport.getAttribute('role')).toBe('presentation');
		expect(viewport.hasAttribute('data-open')).toBe(true);
		expect(viewport.hasAttribute('hidden')).toBe(false);
		expect(viewport.style.pointerEvents).toBe('');

		host.open.set(false);
		await settle(fixture);
		expect(find('viewport')).toBeNull();
	});

	it('stays mounted when the dialog keeps its content mounted, hidden while closed [dlg-119]', async () => {
		host.keepMounted.set(true);
		host.open.set(true);
		await settle(fixture);
		expect(get('viewport').hasAttribute('hidden')).toBe(false);

		host.open.set(false);
		await settle(fixture);
		const viewport = get('viewport');
		expect(viewport.hasAttribute('hidden')).toBe(true);
		expect(viewport.hasAttribute('data-closed')).toBe(true);
		expect(viewport.style.pointerEvents).toBe('none');
	});

	it('marks a nested viewport and the viewport of a dialog with a nested dialog open', async () => {
		host.open.set(true);
		await settle(fixture);
		expect(get('viewport').hasAttribute('data-nested')).toBe(false);

		await userEvent.click(get('open-nested'));
		await settle(fixture);
		expect(get('nested-viewport').hasAttribute('data-nested')).toBe(true);
		expect(get('viewport').hasAttribute('data-nested-dialog-open')).toBe(true);
	});

	it('closes on a press on the viewport outside the popup', async () => {
		host.open.set(true);
		await settle(fixture);

		await userEvent.click(get('viewport'), { position: { x: 20, y: 20 } });
		await settle(fixture);
		expect(host.open()).toBe(false);
	});
});

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog [open]="true">
			<div brnDialogViewport>
				<div brnDialogContent>Content</div>
			</div>
		</div>
	`,
})
class ViewportWithoutPortal {}

describe('BrnDialogViewport outside the portal', () => {
	it('throws a descriptive error [dlg-203]', () => {
		expect(() => TestBed.createComponent(ViewportWithoutPortal)).toThrow(
			'BrnDialog: brnDialogViewport must be inside the *brnDialogPortal template.',
		);
	});
});
