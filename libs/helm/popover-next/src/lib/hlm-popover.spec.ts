import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnPopover, BrnPopoverViewport, BrnPopoverViewportContent } from '@spartan-ng/brain/popover-next';
import { HlmPopoverImports } from '../index';
import { provideHlmPopoverConfig } from './hlm-popover.token';

@Component({
	imports: [HlmPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container hlmPopover #plain="hlmPopover">
			<button hlmPopoverTrigger data-testid="trigger">Open</button>
			<hlm-popover-content *hlmPopoverPortal="let ctx" data-testid="content">
				<hlm-popover-header>
					<h2 hlmPopoverTitle>Dimensions</h2>
					<p hlmPopoverDescription>Set the dimensions for the layer.</p>
				</hlm-popover-header>
				<button hlmPopoverClose>Close</button>
			</hlm-popover-content>
		</ng-container>
		<ng-container hlmPopover #bound="hlmPopover" sideOffset="12"></ng-container>
	`,
})
class HelmHost {
	public readonly plain = viewChild.required('plain', { read: BrnPopover });
	public readonly bound = viewChild.required('bound', { read: BrnPopover });
}

@Component({
	imports: [HlmPopoverImports, BrnPopoverViewport, BrnPopoverViewportContent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container hlmPopover defaultOpen>
			<button hlmPopoverTrigger>Open</button>
			<hlm-popover-content *hlmPopoverPortal>
				<div brnPopoverViewport data-testid="viewport">
					<span *brnPopoverViewportContent data-testid="viewport-content">Inside the viewport</span>
				</div>
			</hlm-popover-content>
		</ng-container>
	`,
})
class ViewportHost {}

function popover(id: 'plain' | 'bound'): BrnPopover {
	const fixture = TestBed.createComponent(HelmHost);
	fixture.detectChanges();
	return fixture.componentInstance[id]();
}

describe('HlmPopover (popover-next)', () => {
	it("uses shadcn's 4px side offset by default and lets the template override it", () => {
		expect([popover('plain').api.settings.sideOffset(), popover('bound').api.settings.sideOffset()]).toEqual([4, 12]);
	});

	it('takes an app-wide side offset from the helm config', () => {
		TestBed.configureTestingModule({ providers: [provideHlmPopoverConfig({ sideOffset: 10 })] });
		expect(popover('plain').api.settings.sideOffset()).toBe(10);
	});

	it('renders the styled content, labelled and described by its header [title-2, title-3]', async () => {
		const fixture = TestBed.createComponent(HelmHost);
		fixture.detectChanges();
		document.querySelector<HTMLElement>('[data-testid="trigger"]')?.click();
		fixture.detectChanges();
		await fixture.whenStable();
		const content = document.querySelector<HTMLElement>('[data-testid="content"]');
		const title = content?.querySelector('[data-slot="popover-title"]');
		const description = content?.querySelector('[data-slot="popover-description"]');
		expect(content?.classList).toContain('spartan-popover-content');
		expect(content?.classList).toContain('spartan-popover-content-logical');
		expect(content?.getAttribute('data-slot')).toBe('popover-content');
		expect(content?.getAttribute('aria-labelledby')).toBe(title?.id);
		expect(content?.getAttribute('aria-describedby')).toBe(description?.id);
		fixture.destroy();
		expect(document.querySelector('[data-testid="content"]')).toBeNull();
	});

	it('hosts a brnPopoverViewport, with the popover instant rule', async () => {
		const fixture = TestBed.createComponent(ViewportHost);
		fixture.detectChanges();
		await fixture.whenStable();
		const viewport = document.querySelector<HTMLElement>('[data-testid="viewport"]');
		expect(viewport?.querySelector('[data-testid="viewport-content"]')?.textContent).toBe('Inside the viewport');
		expect(viewport?.hasAttribute('data-instant')).toBe(false);
		fixture.destroy();
	});
});
