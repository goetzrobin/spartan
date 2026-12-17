import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { BrnPagination } from './brn-pagination';
import { BrnPaginationButton } from './brn-pagination-button';
import {
	BrnPaginationFirst,
	BrnPaginationLast,
	BrnPaginationNext,
	BrnPaginationPrevious,
} from './brn-pagination-edges';

@Component({
	selector: 'brn-test-server-app',
	imports: [
		BrnPagination,
		BrnPaginationButton,
		BrnPaginationFirst,
		BrnPaginationPrevious,
		BrnPaginationNext,
		BrnPaginationLast,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav brnPagination id="pagination" [defaultPage]="1" pageCount="3">
			<button brnPaginationFirst id="first">First</button>
			<button brnPaginationPrevious id="previous">Previous</button>
			<button brnPaginationButton id="page-1" page="1">1</button>
			<a brnPaginationButton id="page-2" page="2">2</a>
			<button brnPaginationNext id="next">Next</button>
			<button brnPaginationLast id="last">Last</button>
		</nav>
		<nav brnPagination id="disabled" [page]="2" pageCount="3" disabled>
			<a brnPaginationNext id="disabled-next">Next</a>
		</nav>
	`,
})
class ServerApp {}

function renderOnServer(): Promise<string> {
	return renderApplication(
		(context) =>
			bootstrapApplication(
				ServerApp,
				{ providers: [provideServerRendering(), provideZonelessChangeDetection()] },
				context,
			),
		{ document: '<html><head></head><body><brn-test-server-app></brn-test-server-app></body></html>', url: '/' },
	);
}

function tagOf(html: string, tag: string, id: string): string {
	return new RegExp(`<${tag}[^>]*id="${id}"[^>]*>`).exec(html)?.[0] ?? '';
}

describe('BrnPagination on the server', () => {
	it('renders the page state, the current page and the disabled ends into the HTML [ng-pag-35]', async () => {
		const html = await renderOnServer();

		const pagination = tagOf(html, 'nav', 'pagination');
		expect(pagination).toContain('role="navigation"');
		expect(pagination).toContain('data-page="1"');
		expect(pagination).toContain('data-page-count="3"');
		expect(pagination).toContain('data-first-page=""');
		expect(pagination).not.toContain('data-last-page');

		expect(tagOf(html, 'button', 'first')).toContain('disabled=""');
		expect(tagOf(html, 'button', 'previous')).toContain('tabindex="-1"');
		expect(tagOf(html, 'button', 'page-1')).toContain('aria-current="page"');
		expect(tagOf(html, 'a', 'page-2')).toContain('tabindex="0"');
		expect(tagOf(html, 'button', 'next')).not.toContain('disabled');
		expect(tagOf(html, 'button', 'first')).toContain('data-first-page=""');
		expect(tagOf(html, 'button', 'last')).not.toContain('data-last-page');
		expect(tagOf(html, 'button', 'last')).not.toContain('disabled');
	});

	it('renders a disabled pagination with aria-disabled on a link control [ng-pag-35]', async () => {
		const html = await renderOnServer();

		expect(tagOf(html, 'nav', 'disabled')).toContain('data-disabled=""');
		expect(tagOf(html, 'a', 'disabled-next')).toContain('aria-disabled="true"');
	});
});
