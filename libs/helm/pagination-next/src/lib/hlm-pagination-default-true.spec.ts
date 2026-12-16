import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HlmNumberedPagination, HlmNumberedPaginationQueryParams, HlmPaginationImports } from '../index';

@Component({
	imports: [HlmPaginationImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-numbered-pagination [currentPage]="1" [itemsPerPage]="10" [totalItems]="30" [showEdges]="options()?.value" />
		<hlm-numbered-pagination-query-params
			[currentPage]="1"
			[itemsPerPage]="10"
			[totalItems]="30"
			[showEdges]="options()?.value"
		/>
	`,
})
class UnsetHost {
	public readonly options = signal<{ readonly value: boolean | '' | null | undefined } | null>(null);
	public readonly linked = viewChild.required(HlmNumberedPaginationQueryParams);
	public readonly numbered = viewChild.required(HlmNumberedPagination);
}

describe('inputs of a numbered pagination that are on by default', () => {
	describe.each([
		{ name: 'HlmNumberedPagination.showEdges', read: (host: UnsetHost) => host.numbered().showEdges() },
		{ name: 'HlmNumberedPaginationQueryParams.showEdges', read: (host: UnsetHost) => host.linked().showEdges() },
	])('$name', ({ read }) => {
		it.each([
			{ options: null, name: 'no options object', result: true },
			{ options: { value: null }, name: 'null', result: true },
			{ options: { value: undefined }, name: 'undefined', result: true },
			{ options: { value: false }, name: 'false', result: false },
			{ options: { value: '' }, name: 'the bare attribute', result: true },
		] as const)('is $result for $name', async ({ options, result }) => {
			TestBed.configureTestingModule({ providers: [provideRouter([])] });
			const fixture = TestBed.createComponent(UnsetHost);
			fixture.componentInstance.options.set(options);
			fixture.detectChanges();
			await fixture.whenStable();
			fixture.detectChanges();
			expect(read(fixture.componentInstance)).toBe(result);
			fixture.destroy();
		});
	});
});
