import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection, type Type } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { BrnTabsImports } from '../index';

@Component({
	selector: 'brn-test-server-app',
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs>
			<div brnTabsList>
				<button brnTabsTrigger value="one" data-testid="tab-one">One</button>
				<button brnTabsTrigger value="two" data-testid="tab-two">Two</button>
			</div>
			<div brnTabsContent value="one" data-testid="panel-one">Panel one</div>
			<div brnTabsContent value="two" data-testid="panel-two">Panel two</div>
		</div>
	`,
})
class BarePanelsApp {}

@Component({
	selector: 'brn-test-server-app',
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs>
			<div brnTabsList>
				<button brnTabsTrigger value="one" data-testid="tab-one">One</button>
				<button brnTabsTrigger value="two" data-testid="tab-two">Two</button>
			</div>
			<ng-template brnTabsPresence="one">
				<div brnTabsContent data-testid="panel-one">Panel one</div>
			</ng-template>
			<ng-template brnTabsPresence="two">
				<div brnTabsContent data-testid="panel-two">Panel two</div>
			</ng-template>
		</div>
	`,
})
class PresencePanelsApp {}

@Component({
	selector: 'brn-test-server-app',
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs defaultValue="gone">
			<div brnTabsList>
				<button brnTabsTrigger value="one" data-testid="tab-one">One</button>
				<button brnTabsTrigger value="two" data-testid="tab-two">Two</button>
			</div>
			<div brnTabsContent value="one" data-testid="panel-one">Panel one</div>
			<ng-template brnTabsPresence="two">
				<div brnTabsContent data-testid="panel-two">Panel two</div>
			</ng-template>
		</div>
	`,
})
class MissingDefaultApp {}

@Component({
	selector: 'brn-test-server-app',
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs>
			<div brnTabsPaginatedList data-testid="list">
				<button brnTabsPaginator="before">Previous</button>
				<div brnTabsPaginatedViewport>
					<div brnTabsPaginatedTrack data-testid="track">
						<div brnTabsPaginatedContent>
							<button brnTabsTrigger value="one" data-testid="tab-one">One</button>
							<button brnTabsTrigger value="two" data-testid="tab-two">Two</button>
						</div>
					</div>
				</div>
				<button brnTabsPaginator="after">Next</button>
			</div>
		</div>
	`,
})
class PaginatedApp {}

const DOCUMENT_HTML = '<html><head></head><body><brn-test-server-app></brn-test-server-app></body></html>';

function render(app: Type<unknown>): Promise<string> {
	return renderApplication(
		(context) =>
			bootstrapApplication(app, { providers: [provideServerRendering(), provideZonelessChangeDetection()] }, context),
		{ document: DOCUMENT_HTML, url: '/' },
	);
}

function tagOf(html: string, testId: string): string | null {
	return new RegExp(`<[a-z]+[^>]*data-testid="${testId}"[^>]*>`).exec(html)?.[0] ?? null;
}

describe('the first automatic selection on the server', () => {
	it('selects the first tab and shows its own panel at rest, without an error', async () => {
		expect(typeof globalThis.window).toBe('undefined');
		const errors = vi.spyOn(console, 'error');
		const html = await render(BarePanelsApp);

		expect(errors).not.toHaveBeenCalled();
		expect(tagOf(html, 'tab-one')).toContain('aria-selected="true"');
		expect(tagOf(html, 'tab-two')).toContain('aria-selected="false"');
		expect(tagOf(html, 'panel-one')).not.toBeNull();
		expect(tagOf(html, 'panel-one')).not.toContain('hidden');
		expect(tagOf(html, 'panel-one')).not.toContain('data-starting-style');
		expect(tagOf(html, 'panel-one')).toContain('tabindex="0"');
		expect(tagOf(html, 'panel-two')).toContain('hidden=""');
	});

	it('mounts the panel of the first tab from its presence at rest, without an error', async () => {
		const errors = vi.spyOn(console, 'error');
		const html = await render(PresencePanelsApp);

		expect(errors).not.toHaveBeenCalled();
		expect(tagOf(html, 'tab-one')).toContain('aria-selected="true"');
		expect(tagOf(html, 'panel-one')).not.toBeNull();
		expect(tagOf(html, 'panel-one')).not.toContain('hidden');
		expect(tagOf(html, 'panel-one')).not.toContain('data-starting-style');
		expect(tagOf(html, 'panel-two')).toBeNull();
	});

	it('settles a fallback that is a transition in the same render, where no frame can be observed', async () => {
		const errors = vi.spyOn(console, 'error');
		const html = await render(MissingDefaultApp);

		expect(errors).not.toHaveBeenCalled();
		expect(tagOf(html, 'tab-one')).toContain('aria-selected="true"');
		expect(tagOf(html, 'panel-one')).not.toContain('hidden');
		expect(tagOf(html, 'panel-one')).not.toContain('data-starting-style');
		expect(tagOf(html, 'panel-two')).toBeNull();
	});

	it('renders a paginated list without touching a timer, a frame or a measurement', async () => {
		const errors = vi.spyOn(console, 'error');
		const html = await render(PaginatedApp);

		expect(errors).not.toHaveBeenCalled();
		expect(tagOf(html, 'list')).toContain('role="tablist"');
		expect(tagOf(html, 'tab-one')).toContain('aria-selected="true"');
		expect(tagOf(html, 'track')).toContain('translateX(0px)');
	});
});
