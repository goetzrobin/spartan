import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BrnToastImports } from '../index';
import { brnCreateToastManager } from './brn-toast-manager';
import { ToastTestList } from './brn-toast-testing.test';

@Component({
	imports: [BrnToastImports, ToastTestList],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnToastProvider #provider="brnToastProvider" timeout="0" [toastManager]="manager">
			<ng-template brnToastPortal [brnToastPortalContainer]="container()">
				<div brnToastViewport data-testid="alternate-viewport">
					<brn-toast-test-list [provider]="provider" />
				</div>
			</ng-template>
		</div>
	`,
})
class IframeViewportHost {
	public readonly container = input.required<HTMLElement>();
	public readonly manager = brnCreateToastManager();
}

describe('BrnToastViewport in another document', () => {
	let iframe: HTMLIFrameElement;

	beforeEach(() => {
		iframe = document.createElement('iframe');
		document.body.appendChild(iframe);
	});

	afterEach(() => {
		vi.restoreAllMocks();
		iframe.remove();
	});

	it('binds owner-document listeners once across empty store cycles [toast-180]', async () => {
		const iframeWindow = iframe.contentWindow;
		const iframeDocument = iframe.contentDocument;
		if (iframeWindow === null || iframeDocument === null) throw new Error('Expected iframe window and document.');
		const portalContainer = iframeDocument.createElement('div');
		iframeDocument.body.appendChild(portalContainer);
		const addWindowListener = vi.spyOn(iframeWindow, 'addEventListener');
		const removeWindowListener = vi.spyOn(iframeWindow, 'removeEventListener');
		const addDocumentListener = vi.spyOn(iframeDocument, 'addEventListener');
		const removeDocumentListener = vi.spyOn(iframeDocument, 'removeEventListener');
		const added = (spy: typeof addWindowListener, type: string) => spy.mock.calls.filter(([name]) => name === type);

		const fixture = TestBed.createComponent(IframeViewportHost);
		fixture.componentRef.setInput('container', portalContainer);
		fixture.autoDetectChanges();
		await fixture.whenStable();
		const settle = async () => {
			fixture.detectChanges();
			await fixture.whenStable();
			await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
		};
		const host = fixture.componentInstance;
		const viewport = () => iframeDocument.querySelector<HTMLElement>('[data-testid="alternate-viewport"]');
		const root = () => iframeDocument.querySelector('[data-testid="root"]');

		const id = host.manager.add({ title: 'title' });
		await settle();

		expect(root()).not.toBeNull();
		expect(added(addWindowListener, 'keydown')).toHaveLength(1);
		expect(added(addWindowListener, 'blur')).toHaveLength(1);
		expect(added(addWindowListener, 'focus')).toHaveLength(1);
		expect(added(addDocumentListener, 'pointerdown')).toHaveLength(1);

		iframeWindow.dispatchEvent(new iframeWindow.KeyboardEvent('keydown', { key: 'F6' }));
		await settle();

		expect(iframeDocument.activeElement).toBe(viewport());

		host.manager.close(id);
		await settle();
		host.manager.add({ title: 'title' });
		await settle();

		expect(root()).not.toBeNull();
		expect(added(addWindowListener, 'keydown')).toHaveLength(1);
		expect(added(addDocumentListener, 'pointerdown')).toHaveLength(1);
		expect(added(removeWindowListener, 'keydown')).toHaveLength(0);

		fixture.destroy();

		expect(added(removeWindowListener, 'keydown')).toHaveLength(1);
		expect(added(removeWindowListener, 'blur')).toHaveLength(1);
		expect(added(removeWindowListener, 'focus')).toHaveLength(1);
		expect(added(removeDocumentListener, 'pointerdown')).toHaveLength(1);
	});
});
