import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverContainer } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnDialogImports, BrnDialogService, BrnDialogTitle, provideBrnDialogConfig } from '../index';
import { get, settle } from './brn-dialog-testing';

const CONTAINER_ID = 'brn-dialog-container';

@Component({
	imports: [BrnDialogTitle],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<h2 brnDialogTitle>Test</h2>
	`,
})
class Content {}

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog>
			<button brnDialogTrigger data-testid="trigger">Open</button>
			<div brnDialogPopup *brnDialogPortal="let ctx; container: container()" data-testid="dialog">Dialog content</div>
		</div>
	`,
})
class InputHost {
	public readonly container = signal<BrnPopoverContainer>(null);
}

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog>
			<button brnDialogTrigger data-testid="trigger">Open</button>
			<div brnDialogPopup *brnDialogPortal data-testid="dialog">Dialog content</div>
		</div>
	`,
})
class UnboundHost {}

@Component({
	imports: [BrnDialogImports],
	providers: [provideBrnDialogConfig({ container: `#${CONTAINER_ID}` })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog>
			<button brnDialogTrigger data-testid="trigger">Open</button>
			<div brnDialogPopup *brnDialogPortal data-testid="dialog">Dialog content</div>
		</div>
	`,
})
class ComponentConfigHost {}

describe('BrnDialog container', () => {
	let container: HTMLElement;
	let siblingContainer: HTMLElement;
	let sibling: HTMLElement;

	beforeEach(() => {
		container = document.createElement('div');
		container.id = CONTAINER_ID;
		siblingContainer = document.createElement('div');
		sibling = document.createElement('div');
		sibling.textContent = 'Page';
		document.body.append(container, siblingContainer, sibling);
	});

	afterEach(() => {
		TestBed.inject(BrnDialogService).closeAll();
		container.remove();
		siblingContainer.remove();
		sibling.remove();
	});

	const inert = (element: Element) => element.closest('[inert]') !== null;
	const inBody = () => Array.from(document.body.children).some((child) => child.textContent?.includes('Test'));

	describe('opened through the service', () => {
		const open = async (container?: BrnPopoverContainer) => {
			const ref = TestBed.inject(BrnDialogService).open(Content, container === undefined ? {} : { container });
			await settle();
			return ref;
		};

		it('renders the dialog in a container element [ngdlg-57]', async () => {
			await open(container);
			expect(container.textContent).toContain('Test');
		});

		it('renders the dialog in a container resolved from a selector [ngdlg-58]', async () => {
			await open(`#${CONTAINER_ID}`);
			expect(container.textContent).toContain('Test');
		});

		it('falls back to the body when the container selector does not match [ngdlg-59]', async () => {
			const warn = console.warn;
			console.warn = () => undefined;
			try {
				await open('#does-not-exist');
			} finally {
				console.warn = warn;
			}
			expect(container.textContent).not.toContain('Test');
			expect(inBody()).toBe(true);
		});

		it('renders the dialog in the body when the container is null [ngdlg-60]', async () => {
			await open(null);
			expect(container.textContent).not.toContain('Test');
			expect(inBody()).toBe(true);
		});

		it('does not make the container inert, and makes the page beside it inert until it closes [ngdlg-64]', async () => {
			const ref = await open(container);
			expect(inert(container)).toBe(false);
			expect(inert(sibling)).toBe(true);
			ref.close();
			await settle();
			expect(inert(sibling)).toBe(false);
		});

		it('keeps the top dialog usable when it opens into a container the dialog below made inert [ngdlg-67]', async () => {
			const first = await open(container);
			expect(inert(siblingContainer)).toBe(true);

			const second = await open(siblingContainer);
			expect(inert(siblingContainer)).toBe(false);
			expect(inert(sibling)).toBe(true);
			expect(siblingContainer.querySelector('[role="dialog"]')?.closest('[inert]')).toBeNull();

			second.close();
			await settle();
			expect(inert(siblingContainer)).toBe(true);
			expect(inert(container)).toBe(false);

			first.close();
			await settle();
			expect(inert(sibling)).toBe(false);
			expect(inert(siblingContainer)).toBe(false);
		});
	});

	describe('with a container in the configuration', () => {
		beforeEach(() => {
			TestBed.configureTestingModule({ providers: [provideBrnDialogConfig({ container: `#${CONTAINER_ID}` })] });
		});

		it('renders a dialog opened through the service in the configured container [ngdlg-61]', async () => {
			TestBed.inject(BrnDialogService).open(Content);
			await settle();
			expect(container.textContent).toContain('Test');
		});

		it('uses the configured container when the container option is undefined [ngdlg-62]', async () => {
			TestBed.inject(BrnDialogService).open(Content, { container: undefined });
			await settle();
			expect(container.textContent).toContain('Test');
		});

		it('renders into the body when the container option is null, despite the configured one [ngdlg-63]', async () => {
			TestBed.inject(BrnDialogService).open(Content, { container: null });
			await settle();
			expect(container.textContent).not.toContain('Test');
			expect(inBody()).toBe(true);
		});

		it('renders a declared dialog without a container input in the configured container [ngdlg-130, ngdlg-132]', async () => {
			const fixture = TestBed.createComponent(UnboundHost);
			await openDeclared(fixture);
			expect(container.contains(get('dialog'))).toBe(true);
			fixture.destroy();
		});

		it('prefers the container input over the configured one [ngdlg-131]', async () => {
			const fixture = TestBed.createComponent(InputHost);
			fixture.componentInstance.container.set(siblingContainer);
			await openDeclared(fixture);
			expect(siblingContainer.contains(get('dialog'))).toBe(true);
			fixture.destroy();
		});

		it('renders into the body when the input is null, despite the configured container [ngdlg-134]', async () => {
			const fixture = TestBed.createComponent(InputHost);
			fixture.componentInstance.container.set(null);
			await openDeclared(fixture);
			expect(get('dialog').parentElement).toBe(document.body);
			fixture.destroy();
		});
	});

	it('renders a declared dialog in the container from its input [ngdlg-129, dlg-242]', async () => {
		const fixture = TestBed.createComponent(InputHost);
		fixture.componentInstance.container.set(container);
		await openDeclared(fixture);
		expect(container.contains(get('dialog'))).toBe(true);
		fixture.destroy();
	});

	it('uses a container configured on a component when the input is not bound [ngdlg-133]', async () => {
		const fixture = TestBed.createComponent(ComponentConfigHost);
		await openDeclared(fixture);
		expect(container.contains(get('dialog'))).toBe(true);
		fixture.destroy();
	});
});

async function openDeclared(fixture: ComponentFixture<unknown>): Promise<void> {
	await settle(fixture);
	await userEvent.click(get('trigger'));
	await settle(fixture);
}
