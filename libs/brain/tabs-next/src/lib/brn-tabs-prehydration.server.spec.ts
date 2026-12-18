import {
	ChangeDetectionStrategy,
	Component,
	CSP_NONCE,
	type EnvironmentProviders,
	type Provider,
	provideZonelessChangeDetection,
	type Type,
} from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { BrnTabsImports } from '../index';
import { BrnTabsHydrationApp, HYDRATION_DOCUMENT } from './__tests__/brn-tabs-hydration-app';
import { BRN_TABS_PREHYDRATION_SCRIPT } from './brn-tabs-prehydration';

@Component({
	selector: 'brn-test-server-app',
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs [value]="1">
			<div brnTabsList>
				<button brnTabsTrigger [value]="1">One</button>
				<span brnTabsIndicator renderBeforeHydration data-testid="bubble"></span>
			</div>
		</div>
	`,
})
class BeforeHydrationApp {}

@Component({
	selector: 'brn-test-server-app',
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs [value]="1">
			<div brnTabsList>
				<button brnTabsTrigger [value]="1">One</button>
				<span brnTabsIndicator data-testid="bubble"></span>
			</div>
		</div>
	`,
})
class PlainApp {}

const DOCUMENT_HTML = '<html><head></head><body><brn-test-server-app></brn-test-server-app></body></html>';

function render(
	app: Type<unknown>,
	providers: (Provider | EnvironmentProviders)[] = [],
	document = DOCUMENT_HTML,
): Promise<string> {
	return renderApplication(
		(context) =>
			bootstrapApplication(
				app,
				{ providers: [provideServerRendering(), provideZonelessChangeDetection(), ...providers] },
				context,
			),
		{ document, url: '/' },
	);
}

function bodyOf(html: string): string {
	return /<body>([\s\S]*)<\/body>/.exec(html)?.[1] ?? '';
}

function scriptsAfterIndicator(html: string): RegExpExecArray | null {
	return /<span[^>]*brntabsindicator[^>]*><\/span><script([^>]*)>([\s\S]*?)<\/script>/.exec(html);
}

function decoded(text: string): string {
	return text.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
}

describe('BrnTabsIndicator pre-hydration rendering on the server', () => {
	it('renders the inline pre-hydration script during server-side rendering [tab-24]', async () => {
		expect(typeof globalThis.window).toBe('undefined');
		const errors = vi.spyOn(console, 'error');
		const body = bodyOf(await render(BeforeHydrationApp));

		expect(errors).not.toHaveBeenCalled();

		expect(body.match(/<script/g)).toHaveLength(1);
		expect(scriptsAfterIndicator(body)).not.toBe(null);
		expect(body).toMatch(/<span[^>]*brntabsindicator[^>]*hidden=""/);
		expect(body).toMatch(/<button[^>]*data-active=""/);
		expect(body).toMatch(/<div[^>]*role="tablist"/);
	});

	it('renders no script when `renderBeforeHydration` is not set [tab-24]', async () => {
		const body = bodyOf(await render(PlainApp));

		expect(body).toMatch(/<span[^>]*brntabsindicator/);
		expect(body).not.toContain('<script');
	});

	it('inlines the script contents during server-side rendering [tab-25]', async () => {
		const script = scriptsAfterIndicator(bodyOf(await render(BeforeHydrationApp)));

		expect(script).not.toBe(null);
		expect(script?.[2]).not.toBe('');
		expect(decoded(script?.[2] ?? '')).toBe(BRN_TABS_PREHYDRATION_SCRIPT);
		expect(script?.[2]).not.toContain('</script');
	});

	it('applies the CSP nonce to the pre-hydration script [tab-26]', async () => {
		const withNonce = scriptsAfterIndicator(
			bodyOf(await render(BeforeHydrationApp, [{ provide: CSP_NONCE, useValue: 'test-nonce' }])),
		);
		const without = scriptsAfterIndicator(bodyOf(await render(BeforeHydrationApp)));

		expect(withNonce?.[1]).toContain('nonce="test-nonce"');
		expect(without?.[1]).not.toContain('nonce');
	});

	it('keeps the page the hydration spec hydrates up to date [tab-27]', async () => {
		const body = bodyOf(await render(BrnTabsHydrationApp, [provideClientHydration()], HYDRATION_DOCUMENT)).replace(
			/ ng-version="[^"]*"/,
			'',
		);

		expect(scriptsAfterIndicator(body)).not.toBe(null);
		await expect(body).toMatchFileSnapshot('./__tests__/brn-tabs-hydration.html');
	});
});
