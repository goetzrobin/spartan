import { ChangeDetectionStrategy, Component, Directive, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HlmPaginationImports, provideHlmPaginationConfig } from '../index';

@Directive({
	selector: '[hlmTestOuter]',
	providers: [
		provideHlmPaginationConfig({
			firstLabel: 'Erste',
			firstAriaLabel: 'Erste Seite',
			previousLabel: 'Vorige',
			previousAriaLabel: 'Vorige Seite',
			nextLabel: 'Weiter',
			nextAriaLabel: 'Weitere Seite',
			lastLabel: 'Letzte',
			lastAriaLabel: 'Letzte Seite',
			totalItemsLabel: 'Teile',
			pagesLabel: 'Seiten',
			pageSizeAriaLabel: 'Teile pro Seite',
		}),
	],
})
class OuterConfig {}

@Directive({
	selector: '[hlmTestInner]',
	providers: [provideHlmPaginationConfig({ nextLabel: 'Los', nextAriaLabel: undefined })],
})
class InnerConfig {}

@Component({
	selector: 'hlm-test-parts',
	imports: [HlmPaginationImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav hlmPagination [page]="1" [pageCount]="3">
			<hlm-pagination-first [text]="unset()" [aria-label]="unset()" />
			<hlm-pagination-previous [text]="unset()" [aria-label]="unset()" />
			<hlm-pagination-next [text]="unset()" [aria-label]="unset()" />
			<hlm-pagination-last [text]="unset()" [aria-label]="unset()" />
		</nav>
		<hlm-numbered-pagination
			[currentPage]="1"
			[itemsPerPage]="10"
			[totalItems]="30"
			[totalItemsLabel]="unset()"
			[pagesLabel]="unset()"
			[nextLabel]="unset()"
			[nextAriaLabel]="unset()"
			[previousLabel]="unset()"
			[previousAriaLabel]="unset()"
			[pageSizeAriaLabel]="unset()"
		/>
		<hlm-numbered-pagination-query-params
			[currentPage]="1"
			[itemsPerPage]="10"
			[totalItems]="30"
			[totalItemsLabel]="unset()"
			[pagesLabel]="unset()"
			[nextLabel]="unset()"
			[nextAriaLabel]="unset()"
			[previousLabel]="unset()"
			[previousAriaLabel]="unset()"
			[pageSizeAriaLabel]="unset()"
		/>
	`,
})
class Parts {
	public readonly unset = signal<undefined>(undefined);
}

@Component({
	imports: [HlmPaginationImports, Parts, OuterConfig, InnerConfig],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<section data-testid="default"><hlm-test-parts /></section>
		<div hlmTestOuter>
			<section data-testid="outer"><hlm-test-parts /></section>
			<section data-testid="inner" hlmTestInner><hlm-test-parts /></section>
			<section data-testid="input">
				<nav hlmPagination [page]="1" [pageCount]="3"><hlm-pagination-next text="Go" aria-label="Go on" /></nav>
			</section>
		</div>
	`,
})
class ConfigHost {}

const PREVIOUS = ['Vorige', 'Vorige Seite'];
const NEXT_INNER = ['Los', 'Weitere Seite'];

function controls(id: string): (string | null | undefined)[][] {
	const buttons = document.querySelectorAll(
		`[data-testid="${id}"] :is([brnPaginationFirst],[brnPaginationPrevious],[brnPaginationNext],[brnPaginationLast])`,
	);
	return Array.from(buttons, (button) => [button.textContent?.trim(), button.getAttribute('aria-label')]);
}

describe('provideHlmPaginationConfig, nested and unset', () => {
	const setup = () => {
		TestBed.configureTestingModule({ providers: [provideRouter([])] });
		const fixture = TestBed.createComponent(ConfigHost);
		fixture.detectChanges();
		return fixture;
	};

	it('gives the defaults to bindings without a value', () => {
		const fixture = setup();
		const previous = ['Previous', 'Go to previous page'];
		const next = ['Next', 'Go to next page'];
		const links = [['First', 'Go to first page'], previous, next, ['Last', 'Go to last page']];
		expect(controls('default')).toEqual([...links, previous, next, previous, next]);
		expect(document.querySelector('[data-testid="default"]')?.textContent).toContain('total items');
		expect(document.querySelector('[data-testid="default"]')?.textContent).toContain('Items per page');
		fixture.destroy();
	});

	it('gives the config to bindings without a value', () => {
		const fixture = setup();
		const next = ['Weiter', 'Weitere Seite'];
		const links = [['Erste', 'Erste Seite'], PREVIOUS, next, ['Letzte', 'Letzte Seite']];
		expect(controls('outer')).toEqual([...links, PREVIOUS, next, PREVIOUS, next]);
		const text = document.querySelector('[data-testid="outer"]')?.textContent ?? '';
		expect(text.match(/Teile pro Seite/g)).toHaveLength(2);
		expect(text.match(/Teile\s*\|/g)).toHaveLength(2);
		expect(text.match(/Seiten/g)).toHaveLength(2);
		fixture.destroy();
	});

	it('keeps the outer value of each key that the inner config does not set', () => {
		const fixture = setup();
		const links = [['Erste', 'Erste Seite'], PREVIOUS, NEXT_INNER, ['Letzte', 'Letzte Seite']];
		expect(controls('inner')).toEqual([...links, PREVIOUS, NEXT_INNER, PREVIOUS, NEXT_INNER]);
		fixture.destroy();
	});

	it('puts the inputs over the config', () => {
		const fixture = setup();
		expect(controls('input')).toEqual([['Go', 'Go on']]);
		fixture.destroy();
	});
});
