import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection, type Type } from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { BrnAccordionImports } from '../index';
import { BrnAccordionHydrationApp, HYDRATION_DOCUMENT } from './__tests__/brn-accordion-hydration-app';

const STYLES = `
	@keyframes panel-slide-down {
		from { height: 0; }
		to { height: var(--accordion-panel-height); }
	}
`;

@Component({
	selector: 'brn-test-server-app',
	imports: [BrnAccordionImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAccordion [defaultValue]="[0]">
			<div brnAccordionItem [value]="0">
				<h3 brnAccordionHeader><button brnAccordionTrigger>Trigger</button></h3>
				<div
					brnAccordionContent
					data-testid="panel"
					style="animation-duration: 100ms; animation-name: panel-slide-down; animation-timing-function: linear"
				>
					This is panel content
				</div>
			</div>
			<div brnAccordionItem [value]="1">
				<h3 brnAccordionHeader><button brnAccordionTrigger>Closed</button></h3>
				<div brnAccordionContent data-testid="kept">kept</div>
			</div>
			<div brnAccordionItem [value]="2">
				<h3 brnAccordionHeader><button brnAccordionTrigger>Unmounted</button></h3>
				<div *brnAccordionPresence brnAccordionContent data-testid="lazy">lazy</div>
			</div>
		</div>
	`,
})
class InlineApp {}

function renderApp(app: Type<unknown>, document: string, hydration: boolean): Promise<string> {
	return renderApplication(
		(context) =>
			bootstrapApplication(
				app,
				{
					providers: [
						provideServerRendering(),
						provideZonelessChangeDetection(),
						...(hydration ? [provideClientHydration()] : []),
					],
				},
				context,
			),
		{ document, url: '/' },
	);
}

function tagOf(html: string, testId: string): string {
	return new RegExp(`<[a-z0-9]+[^>]*data-testid="${testId}"[^>]*>`).exec(html)?.[0] ?? '';
}

function attributeOf(tag: string, name: string): string | null {
	return new RegExp(` ${name}="([^"]*)"`).exec(tag)?.[1] ?? null;
}

function withStableTemplateIds(body: string): string {
	const ids = new Map<string, string>();
	return body.replace(/"t\d+"/g, (id) => ids.get(id) ?? ids.set(id, `"t${ids.size}"`).get(id) ?? id);
}

describe('BrnAccordion on the server', () => {
	const inline = () =>
		renderApp(
			InlineApp,
			`<html><head><style>${STYLES}</style></head><body><brn-test-server-app></brn-test-server-app></body></html>`,
			false,
		);

	it('suppresses the initial keyframe animation from inline styles when rendered open [acc-8]', async () => {
		expect(typeof globalThis.window).toBe('undefined');
		const panel = tagOf(await inline(), 'panel');
		expect(panel).toContain('data-open');
		expect(panel).not.toContain('hidden');
		expect(panel).toMatch(/style="[^"]*animation-name: none;/);
		expect(panel).not.toContain('panel-slide-down');
		expect(panel).toMatch(/style="[^"]*animation-duration: 100ms;/);
		expect(panel).toMatch(/style="[^"]*--accordion-panel-height: auto;/);
	});

	it('renders a closed panel hidden, leaves a presence template out, and numbers the items', async () => {
		const html = await inline();
		expect(tagOf(html, 'kept')).toContain('hidden=""');
		expect(tagOf(html, 'kept')).toContain('data-closed');
		expect(tagOf(html, 'kept')).toContain('data-index="1"');
		expect(tagOf(html, 'lazy')).toBe('');
		expect(html).toMatch(/<button[^>]*data-index="2"[^>]*aria-expanded="false"/);
	});

	it('preserves generated part associations during hydration [acc-21]', async () => {
		const html = await renderApp(BrnAccordionHydrationApp, HYDRATION_DOCUMENT, true);
		const trigger = tagOf(html, 'trigger-1');
		const panel = tagOf(html, 'panel-1');
		expect(attributeOf(trigger, 'aria-controls')).toBe(attributeOf(panel, 'id'));
		expect(attributeOf(panel, 'aria-labelledby')).toBe(attributeOf(trigger, 'id'));
		expect(attributeOf(panel, 'id')).toMatch(/^brn-accordion-content-/);
		expect(attributeOf(trigger, 'id')).toMatch(/^brn-accordion-trigger-/);
		expect(attributeOf(tagOf(html, 'trigger-2'), 'aria-controls')).toBe(null);
	});

	it('keeps the page the hydration spec hydrates up to date', async () => {
		const html = await renderApp(BrnAccordionHydrationApp, HYDRATION_DOCUMENT, true);
		const body = (/<body>([\s\S]*)<\/body>/.exec(html)?.[1] ?? '').replace(/ ng-version="[^"]*"/, '');
		await expect(withStableTemplateIds(body)).toMatchFileSnapshot('./__tests__/brn-accordion-hydration.html');
	});
});
