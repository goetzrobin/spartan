import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BrnToastImports } from '../index';
import { BrnToastAction, BrnToastActionElement, BrnToastClose } from './brn-toast-buttons';
import { BrnToastContent } from './brn-toast-content';
import { BrnToastDescription, BrnToastTitle } from './brn-toast-label';
import { BrnToastPositioner } from './brn-toast-positioner';
import { BrnToastProvider } from './brn-toast-provider';
import { BrnToastRoot } from './brn-toast-root';
import { BrnToastViewport } from './brn-toast-viewport';

const FOOBAR = 'conformance-value';

@Component({
	imports: [BrnToastImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnToastProvider #provider="brnToastProvider">
			<div
				brnToastViewport
				#viewport="brnToastViewport"
				data-testid="viewport"
				lang="fr"
				data-foobar="conformance-value"
				class="test-class"
				style="color: green"
			>
				@for (toast of provider.toasts(); track toast.id) {
					<div
						brnToastRoot
						#root="brnToastRoot"
						[toast]="toast"
						data-testid="root"
						lang="fr"
						data-foobar="conformance-value"
						class="test-class"
						style="color: green"
					>
						<div
							brnToastContent
							data-testid="content"
							lang="fr"
							data-foobar="conformance-value"
							class="test-class"
							style="color: green"
						>
							<section brnToastContent data-testid="custom-content" lang="fr" style="color: green"></section>
							<h2
								brnToastTitle
								data-testid="title"
								lang="fr"
								data-foobar="conformance-value"
								class="test-class"
								style="color: green"
							>
								title
							</h2>
							<div brnToastTitle data-testid="custom-title" lang="fr" style="color: green">title</div>
							<p
								brnToastDescription
								data-testid="description"
								lang="fr"
								data-foobar="conformance-value"
								class="test-class"
								style="color: green"
							>
								description
							</p>
							<div brnToastDescription data-testid="custom-description" lang="fr" style="color: green">description</div>
							<button
								brnToastAction
								data-testid="action"
								lang="fr"
								data-foobar="conformance-value"
								class="test-class"
								style="color: green"
							>
								action
							</button>
							<brn-toast-action data-testid="custom-action" lang="fr" style="color: green">action</brn-toast-action>
							<button
								brnToastClose
								data-testid="close"
								lang="fr"
								data-foobar="conformance-value"
								class="test-class"
								style="color: green"
							>
								close
							</button>
						</div>
					</div>
					<div
						brnToastPositioner
						[toast]="toast"
						data-testid="positioner"
						lang="fr"
						data-foobar="conformance-value"
						class="test-class"
						style="color: green"
					>
						<div
							brnToastArrow
							data-testid="arrow"
							lang="fr"
							data-foobar="conformance-value"
							class="test-class"
							style="color: green"
						></div>
						<span brnToastArrow data-testid="custom-arrow" lang="fr" style="color: green"></span>
					</div>
				}
			</div>
		</div>
	`,
})
class ConformanceHost {
	public readonly viewport = viewChild.required<BrnToastViewport>('viewport');
	public readonly root = viewChild<BrnToastRoot>('root');
}

async function render() {
	const fixture = TestBed.createComponent(ConformanceHost);
	fixture.autoDetectChanges();
	await fixture.whenStable();
	const element = fixture.nativeElement as HTMLElement;
	const providerDebug = fixture.debugElement.children.find(
		(child) => child.attributes['brnToastProvider'] !== undefined,
	);
	if (providerDebug === undefined) throw new Error('conformance host: no provider element');
	const provider = providerDebug.injector.get(BrnToastProvider);
	provider.add({ id: 'test', title: 'title', timeout: 0 });
	await vi.advanceTimersByTimeAsync(0);
	fixture.detectChanges();
	await fixture.whenStable();
	const get = (testId: string): HTMLElement => {
		const found = element.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
		if (found === null) throw new Error(`no element with the test id ${testId}`);
		return found;
	};
	const directive = <T>(testId: string, type: abstract new (...args: never[]) => T): T => {
		const debug = fixture.debugElement.query((node) => node.nativeElement === get(testId));
		return debug.injector.get(type);
	};
	return { fixture, get, directive };
}

function expectForwarded(element: HTMLElement, withFoobar = true): void {
	expect(element).toHaveAttribute('lang', 'fr');
	if (withFoobar) {
		expect(element).toHaveAttribute('data-foobar', FOOBAR);
		expect(element).toHaveClass('test-class');
	}
	expect(element).toHaveAttribute('style');
	expect(element.getAttribute('style')).toContain('color: green');
}

describe('BrnToast parts, after Base UI describeConformance', () => {
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame'] });
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('forwards attributes, style and class on the action and on its element form, a button [toast-1]', async () => {
		const { get, directive } = await render();
		expect(get('action')).toBeInstanceOf(HTMLButtonElement);
		expect(directive('action', BrnToastAction)).toBeInstanceOf(BrnToastAction);
		expectForwarded(get('action'));
		expect(directive('custom-action', BrnToastActionElement)).toBeInstanceOf(BrnToastActionElement);
		expect(get('custom-action')).toHaveAttribute('role', 'button');
		expectForwarded(get('custom-action'), false);
	});

	it('forwards attributes, style and class on the arrow, on the element the consumer chose [toast-8]', async () => {
		const { get } = await render();
		expect(get('arrow')).toBeInstanceOf(Element);
		expectForwarded(get('arrow'));
		expect(get('arrow')).toHaveAttribute('aria-hidden', 'true');
		expect(get('custom-arrow').tagName).toBe('SPAN');
		expectForwarded(get('custom-arrow'), false);
	});

	it('forwards attributes, style and class on the close button [toast-11]', async () => {
		const { get, directive } = await render();
		expect(get('close')).toBeInstanceOf(HTMLButtonElement);
		expect(directive('close', BrnToastClose)).toBeInstanceOf(BrnToastClose);
		expectForwarded(get('close'));
	});

	it('forwards attributes, style and class on the content [toast-13]', async () => {
		const { get, directive } = await render();
		expect(get('content')).toBeInstanceOf(HTMLDivElement);
		expect(directive('content', BrnToastContent)).toBeInstanceOf(BrnToastContent);
		expectForwarded(get('content'));
		expect(get('custom-content').tagName).toBe('SECTION');
		expectForwarded(get('custom-content'), false);
	});

	it('forwards attributes, style and class on the description [toast-33]', async () => {
		const { get, directive } = await render();
		expect(get('description')).toBeInstanceOf(HTMLParagraphElement);
		expect(directive('description', BrnToastDescription)).toBeInstanceOf(BrnToastDescription);
		expectForwarded(get('description'));
		expectForwarded(get('custom-description'), false);
	});

	it('forwards attributes, class and a style merged with its own on the positioner [toast-35]', async () => {
		const { get, directive } = await render();
		expect(get('positioner')).toBeInstanceOf(HTMLDivElement);
		expect(directive('positioner', BrnToastPositioner)).toBeInstanceOf(BrnToastPositioner);
		expectForwarded(get('positioner'));
		expect(get('positioner').style.getPropertyValue('--toast-index')).toBe('0');
	});

	it('forwards attributes, class and a style merged with its own on the root [toast-47]', async () => {
		const { get, directive, fixture } = await render();
		expect(get('root')).toBeInstanceOf(HTMLDivElement);
		expect(fixture.componentInstance.root()).toBe(directive('root', BrnToastRoot));
		expectForwarded(get('root'));
		expect(get('root').style.getPropertyValue('--toast-index')).toBe('0');
	});

	it('forwards attributes, style and class on the title [toast-114]', async () => {
		const { get, directive } = await render();
		expect(get('title')).toBeInstanceOf(HTMLHeadingElement);
		expect(directive('title', BrnToastTitle)).toBeInstanceOf(BrnToastTitle);
		expectForwarded(get('title'));
		expectForwarded(get('custom-title'), false);
	});

	it('forwards attributes, class and a style merged with its own on the viewport [toast-178]', async () => {
		const { get, fixture } = await render();
		expect(get('viewport')).toBeInstanceOf(HTMLDivElement);
		expect(fixture.componentInstance.viewport()).toBeInstanceOf(BrnToastViewport);
		expectForwarded(get('viewport'));
		expect(get('viewport')).toHaveAttribute('role', 'region');
	});
});
