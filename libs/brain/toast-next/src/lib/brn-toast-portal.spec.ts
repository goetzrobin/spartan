import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { BrnToastImports } from '../index';
import { brnCreateToastManager } from './brn-toast-manager';

@Component({
	imports: [BrnToastImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (shown()) {
			<div brnToastProvider #provider="brnToastProvider" [toastManager]="manager">
				<div *brnToastPortal brnToastViewport class="mine" style="color: rgb(1, 2, 3)" data-testid="viewport">
					@for (toast of provider.toasts(); track toast.id) {
						<div brnToastRoot [toast]="toast" data-testid="root">{{ toast.content.title }}</div>
					}
				</div>
			</div>
		}
	`,
})
class PortalHost {
	public readonly shown = signal(true);
	public readonly manager = brnCreateToastManager();
}

function viewports(): HTMLElement[] {
	return Array.from(document.body.querySelectorAll<HTMLElement>('[data-testid="viewport"]'));
}

async function render() {
	const fixture = TestBed.createComponent(PortalHost);
	fixture.autoDetectChanges();
	await fixture.whenStable();
	return fixture;
}

describe('BrnToastPortal', () => {
	it('describeConformance in ToastPortal.test.tsx [toast-34]', async () => {
		await render();
		const [viewport] = viewports();
		expect(viewport?.parentElement).toBe(document.body);
		expect(viewport).toHaveClass('mine');
		expect(viewport?.style.color).toBe('rgb(1, 2, 3)');
	});

	it('adds a container for every placement before the first toast [ngtoast-46]', async () => {
		await render();
		expect(viewports()).toHaveLength(1);
		expect(viewports()[0]).toHaveAttribute('aria-live', 'polite');
		expect(viewports()[0]?.querySelector('[data-testid="root"]')).toBeNull();
	});

	it('shows a toast in the container created ahead of it, whatever its placement [ngtoast-47]', async () => {
		const fixture = await render();
		const [ahead] = viewports();

		fixture.componentInstance.manager.add({ title: 'A', timeout: 0 });
		await fixture.whenStable();

		expect(viewports()).toEqual([ahead]);
		expect(ahead).toHaveTextContent('A');
	});

	it('removes the containers when the manager is destroyed [ngtoast-48]', async () => {
		const fixture = await render();
		expect(viewports()).toHaveLength(1);

		fixture.componentInstance.shown.set(false);
		await fixture.whenStable();

		expect(viewports()).toHaveLength(0);
	});
});
