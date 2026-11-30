import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { BrnPopover } from '@spartan-ng/brain/popover-next';
import { HlmPopoverImports } from '../index';
import { provideHlmPopoverConfig } from './hlm-popover.token';

@Component({
	imports: [HlmPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-popover id="plain">
			<button hlmPopoverTrigger data-testid="trigger">Open</button>
			<hlm-popover-content *hlmPopoverPortal="let ctx" data-testid="content">
				<hlm-popover-header>
					<h2 hlmPopoverTitle>Dimensions</h2>
					<p hlmPopoverDescription>Set the dimensions for the layer.</p>
				</hlm-popover-header>
				<button hlmPopoverClose>Close</button>
			</hlm-popover-content>
		</hlm-popover>
		<hlm-popover id="bound" sideOffset="12"></hlm-popover>
	`,
})
class HelmHost {}

function popover(id: string): BrnPopover {
	return TestBed.createComponent(HelmHost)
		.debugElement.query(By.css(`#${id}`))
		.injector.get(BrnPopover);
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
		expect(content?.getAttribute('data-slot')).toBe('popover-content');
		expect(content?.getAttribute('aria-labelledby')).toBe(title?.id);
		expect(content?.getAttribute('aria-describedby')).toBe(description?.id);
		fixture.destroy();
		expect(document.querySelector('[data-testid="content"]')).toBeNull();
	});
});
