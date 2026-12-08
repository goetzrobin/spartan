import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection, type Type } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { BrnCollapsibleImports } from '../index';

const STYLES = `
	@keyframes panel-slide-down {
		from { height: 0; }
		to { height: var(--collapsible-panel-height); }
	}
	.animation-test-panel[data-open] { animation: panel-slide-down 100ms linear; }
`;

@Component({
	selector: 'brn-test-server-app',
	imports: [BrnCollapsibleImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-collapsible defaultExpanded>
			<button brnCollapsibleTrigger>Trigger</button>
			<div brnCollapsibleContent class="animation-test-panel" data-testid="panel">This is panel content</div>
		</brn-collapsible>
	`,
})
class ClassApp {}

@Component({
	selector: 'brn-test-server-app',
	imports: [BrnCollapsibleImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-collapsible defaultExpanded>
			<button brnCollapsibleTrigger>Trigger</button>
			<div
				brnCollapsibleContent
				data-testid="panel"
				style="animation-duration: 100ms; animation-name: panel-slide-down; animation-timing-function: linear"
			>
				This is panel content
			</div>
		</brn-collapsible>
	`,
})
class InlineApp {}

@Component({
	selector: 'brn-test-server-app',
	imports: [BrnCollapsibleImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-collapsible>
			<button brnCollapsibleTrigger>Trigger</button>
			<div brnCollapsibleContent data-testid="kept">kept</div>
		</brn-collapsible>
		<brn-collapsible>
			<button brnCollapsibleTrigger>Trigger</button>
			<div *brnCollapsiblePresence brnCollapsibleContent data-testid="lazy">lazy</div>
		</brn-collapsible>
	`,
})
class ClosedApp {}

function renderApp(app: Type<unknown>): Promise<string> {
	return renderApplication(
		(context) =>
			bootstrapApplication(app, { providers: [provideServerRendering(), provideZonelessChangeDetection()] }, context),
		{
			document: `<html><head><style>${STYLES}</style></head><body><brn-test-server-app></brn-test-server-app></body></html>`,
			url: '/',
		},
	);
}

function panelOf(html: string, testId: string): string {
	return new RegExp(`<div[^>]*data-testid="${testId}"[^>]*>`).exec(html)?.[0] ?? '';
}

describe('BrnCollapsible on the server', () => {
	it('suppresses the initial keyframe animation when rendered open [col-19]', async () => {
		expect(typeof globalThis.window).toBe('undefined');
		const panel = panelOf(await renderApp(ClassApp), 'panel');
		expect(panel).toContain('data-open');
		expect(panel).not.toContain('hidden');
		expect(panel).toMatch(/style="[^"]*animation-name: none;/);
		expect(panel).toMatch(/style="[^"]*--collapsible-panel-height: auto;/);
	});

	it('suppresses the initial keyframe animation from inline styles when rendered open [col-20]', async () => {
		const panel = panelOf(await renderApp(InlineApp), 'panel');
		expect(panel).toMatch(/style="[^"]*animation-name: none;/);
		expect(panel).not.toContain('panel-slide-down');
		expect(panel).toMatch(/style="[^"]*animation-duration: 100ms;/);
	});

	it('renders a closed panel hidden, and leaves a presence template out', async () => {
		const html = await renderApp(ClosedApp);
		expect(panelOf(html, 'kept')).toContain('hidden=""');
		expect(panelOf(html, 'kept')).toContain('data-closed');
		expect(panelOf(html, 'lazy')).toBe('');
		expect(html).toMatch(/<button[^>]*aria-expanded="false"/);
	});
});
