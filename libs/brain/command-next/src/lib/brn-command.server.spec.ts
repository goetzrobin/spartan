import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { BrnCommandImports } from '../index';

@Component({
	selector: 'brn-command-server-app',
	imports: [BrnCommandImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCommand id="command" value="Banana">
			<input brnCommandInput id="input" />
			<div brnCommandList id="list">
				<div brnCommandEmpty id="empty">No results.</div>
				<div brnCommandGroup id="group">
					<div brnCommandItem id="apple" value="Apple">Apple</div>
					<div brnCommandItem id="banana" value="Banana">Banana</div>
				</div>
				<div brnCommandSeparator id="separator"></div>
				<div brnCommandItem id="text">Text only</div>
			</div>
		</div>
	`,
})
class ServerApp {}

function render(): Promise<string> {
	return renderApplication(
		(context) =>
			bootstrapApplication(
				ServerApp,
				{ providers: [provideServerRendering(), provideZonelessChangeDetection()] },
				context,
			),
		{ document: '<html><head></head><body><brn-command-server-app></brn-command-server-app></body></html>', url: '/' },
	);
}

function tag(html: string, id: string): string {
	const found = new RegExp(`<[a-z]+[^>]*\\bid="${id}"[^>]*>`).exec(html)?.[0];
	if (found === undefined) throw new Error(`no element with id ${id} in the server HTML`);
	return found;
}

describe('BrnCommand on the server', () => {
	it('renders the listbox with the given value highlighted and the empty part hidden, measuring nothing', async () => {
		expect(typeof globalThis.window).toBe('undefined');
		const html = await render();
		expect(tag(html, 'input')).toContain('role="combobox"');
		expect(tag(html, 'input')).toContain('aria-controls="list"');
		expect(tag(html, 'input')).toContain('aria-activedescendant="banana"');
		expect(tag(html, 'list')).toContain('role="listbox"');
		expect(tag(html, 'banana')).toContain('aria-selected="true"');
		expect(tag(html, 'apple')).toContain('aria-selected="false"');
		expect(tag(html, 'empty')).toContain('hidden');
		expect(tag(html, 'apple')).not.toContain('hidden');
		expect(tag(html, 'text')).toContain('data-value="Text only"');
	});
});
