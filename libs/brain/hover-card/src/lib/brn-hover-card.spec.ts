import { Directionality } from '@angular/cdk/bidi';
import { Overlay, OverlayContainer, type OverlayRef } from '@angular/cdk/overlay';
import { ApplicationRef, ChangeDetectionStrategy, Component, ElementRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnHoverCard } from './brn-hover-card';
import { BrnHoverCardContent, BrnHoverCardContentService, BrnHoverCardTrigger } from './brn-hover-card-content.service';

describe('BrnHoverCardContentService direction', () => {
	const setup = (dir: 'ltr' | 'rtl' | null) => {
		TestBed.configureTestingModule({ providers: [BrnHoverCardContentService, Directionality] });
		const directionality = TestBed.inject(Directionality);
		if (dir) {
			directionality.valueSignal.set(dir);
		}
		const overlay = TestBed.inject(Overlay);
		const createSpy = vi.spyOn(overlay, 'create');
		const service = TestBed.inject(BrnHoverCardContentService);

		service.setConfig({ attachTo: new ElementRef(document.createElement('div')) });
		return createSpy;
	};

	afterEach(() => {
		TestBed.resetTestingModule();
		document.querySelectorAll('.cdk-overlay-container').forEach((el) => el.remove());
	});

	it('creates the overlay with the ambient rtl direction', () => {
		const createSpy = setup('rtl');
		expect(createSpy).toHaveBeenCalled();
		expect(createSpy.mock.calls.at(-1)?.[0]?.direction).toBe('rtl');
	});

	it('creates the overlay with ltr by default', () => {
		const createSpy = setup(null);
		expect(createSpy).toHaveBeenCalled();
		expect(createSpy.mock.calls.at(-1)?.[0]?.direction).toBe('ltr');
	});

	it('updates the open overlay direction when the ambient direction changes', () => {
		const createSpy = setup(null);
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		const overlayRef = createSpy.mock.results.at(-1)?.value as any;
		const setDirectionSpy = vi.spyOn(overlayRef, 'setDirection');

		TestBed.inject(Directionality).valueSignal.set('rtl');
		TestBed.inject(ApplicationRef).tick();

		expect(setDirectionSpy).toHaveBeenCalledWith('rtl');
	});
});

@Component({
	imports: [BrnHoverCard, BrnHoverCardTrigger, BrnHoverCardContent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@for (card of cards(); track card) {
			<brn-hover-card>
				<span brnHoverCardTrigger>{{ card }}</span>
				<div *brnHoverCardContent>Details {{ card }}</div>
			</brn-hover-card>
		}
	`,
})
class HoverCardListComponent {
	public readonly cards = signal([1, 2, 3]);
}

describe('BrnHoverCardContentService overlay lifecycle', () => {
	// CDK gives every overlay its own host element in the container, attached or not.
	const overlayHosts = () => TestBed.inject(OverlayContainer).getContainerElement().children.length;

	afterEach(() => {
		TestBed.resetTestingModule();
		document.querySelectorAll('.cdk-overlay-container').forEach((el) => el.remove());
	});

	it('disposes the previous overlay when setConfig is called again', () => {
		TestBed.configureTestingModule({ providers: [BrnHoverCardContentService] });
		const createSpy = vi.spyOn(TestBed.inject(Overlay), 'create');
		const service = TestBed.inject(BrnHoverCardContentService);

		service.setConfig({ attachTo: new ElementRef(document.createElement('div')) });
		const first = createSpy.mock.results.at(-1)?.value as OverlayRef;
		const disposeSpy = vi.spyOn(first, 'dispose');
		service.setConfig({ attachTo: new ElementRef(document.createElement('div')), align: 'left' });

		expect(disposeSpy).toHaveBeenCalled();
		expect(overlayHosts()).toBe(1);
	});

	it('keeps one overlay per hover card and disposes it when the hover card is destroyed', async () => {
		const fixture = TestBed.createComponent(HoverCardListComponent);
		await fixture.whenStable();
		expect(overlayHosts()).toBe(3);

		fixture.componentInstance.cards.set([1]);
		await fixture.whenStable();
		expect(overlayHosts()).toBe(1);

		fixture.destroy();
		expect(overlayHosts()).toBe(0);
	});
});
