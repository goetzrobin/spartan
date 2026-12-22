import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { onTestFinished } from 'vitest';
import { userEvent } from 'vitest/browser';
import { HlmScrollAreaImports } from '../index';

@Component({
	imports: [HlmScrollAreaImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmScrollArea class="h-72 w-48" style="width: 200px; height: 200px">
			<div style="width: 1000px; height: 1000px">content</div>
			<hlm-scroll-bar orientation="horizontal" />
		</div>
	`,
})
class Host {}

@Component({
	imports: [HlmScrollAreaImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-scroll-area style="width: 200px; height: 200px">
			<div style="width: 1000px; height: 1000px">content</div>
		</hlm-scroll-area>
	`,
})
class ElementHost {}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
	}
	fixture.detectChanges();
}

function slot(name: string): HTMLElement[] {
	return Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="${name}"]`));
}

describe('HlmScrollArea', () => {
	it('renders the shadcn parts with their classes and a vertical scrollbar by default', async () => {
		const fixture = TestBed.createComponent(Host);
		await settle(fixture);
		const [root] = slot('scroll-area');
		const [viewport] = slot('scroll-area-viewport');
		expect(root).toHaveClass('relative', 'h-72', 'w-48');
		expect(viewport).toHaveClass(
			'size-full',
			'rounded-[inherit]',
			'transition-[color,box-shadow]',
			'outline-none',
			'focus-visible:ring-[3px]',
			'focus-visible:ring-ring/50',
			'focus-visible:outline-1',
		);
		expect(viewport?.textContent).toContain('content');
		const scrollbars = slot('scroll-area-scrollbar');
		expect(scrollbars.map((bar) => bar.getAttribute('data-orientation'))).toEqual(['vertical', 'horizontal']);
		for (const bar of scrollbars) {
			expect(bar).toHaveClass('flex', 'touch-none', 'p-px', 'transition-colors', 'select-none');
			expect(bar.parentElement).toBe(root);
		}
	});

	it('styles the thumb and track through the shadcn classes', async () => {
		const fixture = TestBed.createComponent(Host);
		await settle(fixture);
		const [vertical] = slot('scroll-area-scrollbar');
		expect(vertical).toHaveClass('data-vertical:w-2.5', 'data-vertical:border-l-transparent');
		expect(vertical).toHaveClass('data-horizontal:h-2.5', 'data-horizontal:border-t-transparent');
		expect(slot('scroll-area-thumb')).toHaveLength(2);
		for (const thumb of slot('scroll-area-thumb')) {
			expect(thumb).toHaveClass('relative', 'flex-1', 'bg-border', 'rounded-full');
		}
	});

	it('shows the scrollbars only while the pointer is over the scroll area [ng-sa-1]', async () => {
		const sizeFull = document.createElement('style');
		sizeFull.textContent = '.size-full{width:100%;height:100%}';
		document.head.append(sizeFull);
		onTestFinished(() => sizeFull.remove());
		const fixture = TestBed.createComponent(Host);
		await settle(fixture);

		const outside = document.createElement('button');
		outside.style.cssText = 'position: fixed; top: 300px; left: 300px; width: 40px; height: 40px';
		document.body.append(outside);
		onTestFinished(() => outside.remove());
		await userEvent.hover(outside);
		await settle(fixture);

		const scrollbars = slot('scroll-area-scrollbar');
		expect(scrollbars).toHaveLength(2);
		for (const bar of scrollbars) {
			expect(bar).not.toHaveAttribute('data-hovering');
			expect(getComputedStyle(bar).display).not.toBe('none');
			expect(getComputedStyle(bar).opacity).toBe('1');
			expect(bar.className).not.toMatch(/hover/);
		}

		const [area] = slot('scroll-area');
		if (area === undefined) throw new Error('No scroll area. The host renders one. Fix: check its template.');
		await userEvent.hover(area);
		await settle(fixture);
		for (const bar of scrollbars) {
			expect(bar).toHaveAttribute('data-hovering');
			expect(getComputedStyle(bar).display).not.toBe('none');
			expect(getComputedStyle(bar).opacity).toBe('1');
		}
	});

	it('styles the thumb and track through the ngx-scrollbar CSS variables [ng-sa-2]', async () => {
		const fixture = TestBed.createComponent(Host);
		await settle(fixture);
		const parts = [...slot('scroll-area-scrollbar'), ...slot('scroll-area-thumb')];
		expect(parts).toHaveLength(4);
		for (const part of parts) {
			expect(part.className).not.toContain('--scrollbar-');
			expect(part.getAttribute('style') ?? '').not.toContain('--scrollbar-');
		}
		for (const thumb of slot('scroll-area-thumb')) expect(thumb).toHaveClass('bg-border');
	});

	it('sizes both thumbs from the viewport once laid out', async () => {
		const sizeFull = document.createElement('style');
		sizeFull.textContent = '.size-full{width:100%;height:100%}';
		document.head.append(sizeFull);
		onTestFinished(() => sizeFull.remove());
		const fixture = TestBed.createComponent(Host);
		await settle(fixture);
		const [vertical, horizontal] = slot('scroll-area-scrollbar');
		expect(parseFloat(vertical?.style.getPropertyValue('--scroll-area-thumb-height') ?? '')).toBeGreaterThan(0);
		expect(parseFloat(horizontal?.style.getPropertyValue('--scroll-area-thumb-width') ?? '')).toBeGreaterThan(0);
		expect(slot('scroll-area')[0]).toHaveAttribute('data-has-overflow-y');
	});

	it('as an element it is inline with the shadcn classes, so its height does not apply and nothing overflows', async () => {
		const sizeFull = document.createElement('style');
		sizeFull.textContent = '.size-full{width:100%;height:100%}';
		document.head.append(sizeFull);
		onTestFinished(() => sizeFull.remove());
		const fixture = TestBed.createComponent(ElementHost);
		await settle(fixture);
		const [root] = slot('scroll-area');
		expect(root?.tagName).toBe('HLM-SCROLL-AREA');
		expect(root ? getComputedStyle(root).display : null).toBe('inline');
		expect(root).not.toHaveAttribute('data-has-overflow-y');
	});
});
