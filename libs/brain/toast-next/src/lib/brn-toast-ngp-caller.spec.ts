import { NgTemplateOutlet } from '@angular/common';
import {
	ApplicationRef,
	ChangeDetectionStrategy,
	Component,
	createComponent,
	createEnvironmentInjector,
	Directive,
	ElementRef,
	EnvironmentInjector,
	inject,
	InjectionToken,
	viewChild,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { BrnToastImports } from '../index';
import { BrnToastProvider } from './brn-toast-provider';

const MESSAGE = new InjectionToken<string>('MESSAGE');

interface LabelData {
	readonly label: string;
}

@Directive({ selector: '[brnTestReadMessage]' })
class ReadMessage {
	constructor() {
		const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
		element.textContent = inject(MESSAGE);
	}
}

@Component({
	imports: [BrnToastImports, ReadMessage],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnToastProvider #provider="brnToastProvider">
			<div brnToastViewport>
				@for (toast of provider.toasts(); track toast.id) {
					<div brnToastRoot [toast]="toast">
						<span brnTestReadMessage data-testid="message"></span>
					</div>
				}
			</div>
		</div>
	`,
})
class InjectorHost {
	public readonly provider = viewChild.required(BrnToastProvider);
}

@Component({
	imports: [BrnToastImports, NgTemplateOutlet],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-template #toastTemplate let-context>
			<div class="template-toast">{{ context.label }}</div>
		</ng-template>
		<div brnToastProvider #provider="brnToastProvider">
			<div brnToastViewport>
				@for (toast of provider.toasts(); track toast.id) {
					<div brnToastRoot [toast]="toast">
						<ng-container *ngTemplateOutlet="toastTemplate; context: { $implicit: toast.content.data }" />
					</div>
				}
			</div>
		</div>
	`,
})
class TemplateHost {
	public readonly provider = viewChild.required<BrnToastProvider<LabelData>>(BrnToastProvider);
}

describe('BrnToast content from the caller, after the ng-primitives toast tests', () => {
	it('resolves DI-dependent content from the caller injector, not the root injector [ngtoast-64]', async () => {
		const appRef = TestBed.inject(ApplicationRef);
		const child = createEnvironmentInjector(
			[{ provide: MESSAGE, useValue: 'child-injector-message' }],
			TestBed.inject(EnvironmentInjector),
		);
		const hostElement = document.createElement('div');
		document.body.appendChild(hostElement);
		const componentRef = createComponent(InjectorHost, { environmentInjector: child, hostElement });
		appRef.attachView(componentRef.hostView);
		componentRef.changeDetectorRef.detectChanges();
		try {
			componentRef.instance.provider().add({ title: 'title', timeout: 0 });
			await appRef.whenStable();
			componentRef.changeDetectorRef.detectChanges();
			expect(hostElement.querySelector('[data-testid="message"]')?.textContent).toBe('child-injector-message');
		} finally {
			componentRef.destroy();
			hostElement.remove();
			child.destroy();
		}
	});

	it('updates a template toast that reads the context with let-context [ngtoast-102]', async () => {
		const fixture = TestBed.createComponent(TemplateHost);
		fixture.autoDetectChanges();
		await fixture.whenStable();
		const provider = fixture.componentInstance.provider();
		const id = provider.add({ data: { label: 'Uploading 1 of 3' }, timeout: 0 });
		await fixture.whenStable();
		const root = fixture.nativeElement as HTMLElement;
		const toast = root.querySelector<HTMLElement>('.template-toast');
		expect(toast).toHaveTextContent('Uploading 1 of 3');
		provider.update(id, { data: { label: 'Files uploaded' } });
		await fixture.whenStable();
		expect(toast).toHaveTextContent('Files uploaded');
		expect(root.querySelectorAll('.template-toast')).toHaveLength(1);
	});
});
