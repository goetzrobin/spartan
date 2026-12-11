import { Directionality } from '@angular/cdk/bidi';
import { Overlay, OverlayContainer, type OverlayRef } from '@angular/cdk/overlay';
import { ApplicationRef, ChangeDetectionStrategy, Component, ElementRef, signal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { BrnHoverCard } from './brn-hover-card';
import { BrnHoverCardContent, BrnHoverCardContentService, BrnHoverCardTrigger } from './brn-hover-card-content.service';
import { provideBrnHoverCardDefaultOptions } from './brn-hover-card.token';

const overlayHosts = () => TestBed.inject(OverlayContainer).getContainerElement().children.length;

@Component({
	imports: [BrnHoverCard, BrnHoverCardTrigger, BrnHoverCardContent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-hover-card>
			<span brnHoverCardTrigger>trigger</span>
			<div *brnHoverCardContent>Details</div>
		</brn-hover-card>
	`,
})
class HoverCardHostComponent {}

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

const contentService = (fixture: ComponentFixture<unknown>, index = 0) => {
	const card = fixture.debugElement.queryAll(By.directive(BrnHoverCard)).at(index);
	if (!card) {
		throw new Error(`No hover card at index ${index}.`);
	}
	return card.injector.get(BrnHoverCardContentService);
};

describe('BrnHoverCardContentService direction', () => {
	const setup = async (dir: 'ltr' | 'rtl' | null) => {
		TestBed.configureTestingModule({ providers: [Directionality] });
		if (dir) {
			TestBed.inject(Directionality).valueSignal.set(dir);
		}
		const fixture = TestBed.createComponent(HoverCardHostComponent);
		await fixture.whenStable();
		const createSpy = vi.spyOn(TestBed.inject(Overlay), 'create');
		contentService(fixture).show();
		return createSpy;
	};

	afterEach(() => {
		TestBed.resetTestingModule();
		document.querySelectorAll('.cdk-overlay-container').forEach((el) => el.remove());
	});

	it('creates the overlay with the ambient rtl direction', async () => {
		const createSpy = await setup('rtl');
		expect(createSpy).toHaveBeenCalled();
		expect(createSpy.mock.calls.at(-1)?.[0]?.direction).toBe('rtl');
	});

	it('creates the overlay with ltr by default', async () => {
		const createSpy = await setup(null);
		expect(createSpy).toHaveBeenCalled();
		expect(createSpy.mock.calls.at(-1)?.[0]?.direction).toBe('ltr');
	});

	it('creates the overlay with the direction that is current at show time', async () => {
		TestBed.configureTestingModule({ providers: [Directionality] });
		const directionality = TestBed.inject(Directionality);
		const fixture = TestBed.createComponent(HoverCardHostComponent);
		await fixture.whenStable();

		// The ambient direction changes after the card was configured, before it is shown.
		directionality.valueSignal.set('rtl');
		const createSpy = vi.spyOn(TestBed.inject(Overlay), 'create');
		contentService(fixture).show();

		expect(createSpy.mock.calls.at(-1)?.[0]?.direction).toBe('rtl');
	});

	it('updates the open overlay direction when the ambient direction changes', async () => {
		const createSpy = await setup(null);
		const overlayRef = createSpy.mock.results.at(-1)?.value as OverlayRef;
		const setDirectionSpy = vi.spyOn(overlayRef, 'setDirection');

		TestBed.inject(Directionality).valueSignal.set('rtl');
		TestBed.inject(ApplicationRef).tick();

		expect(setDirectionSpy).toHaveBeenCalledWith('rtl');
	});
});

describe('BrnHoverCardContentService overlay lifecycle', () => {
	const setup = async () => {
		const fixture = TestBed.createComponent(HoverCardListComponent);
		await fixture.whenStable();
		return fixture;
	};

	afterEach(() => {
		TestBed.resetTestingModule();
		document.querySelectorAll('.cdk-overlay-container').forEach((el) => el.remove());
	});

	it('creates no overlay for cards that are never shown', async () => {
		await setup();
		expect(overlayHosts()).toBe(0);
	});

	it('creates an overlay lazily on first show and reuses it afterwards', async () => {
		const fixture = await setup();
		const first = contentService(fixture, 0);
		const second = contentService(fixture, 1);

		first.show();
		expect(overlayHosts()).toBe(1);

		first.hide();
		first.show();
		expect(overlayHosts()).toBe(1);

		second.show();
		expect(overlayHosts()).toBe(2);
	});

	it('creates the overlay when the trigger is hovered', async () => {
		TestBed.configureTestingModule({
			providers: [provideBrnHoverCardDefaultOptions({ showDelay: 0, hideDelay: 0, animationDelay: 0 })],
		});
		const fixture = TestBed.createComponent(HoverCardHostComponent);
		await fixture.whenStable();
		expect(overlayHosts()).toBe(0);

		const trigger: HTMLElement = fixture.nativeElement.querySelector('[brnHoverCardTrigger]');
		trigger.dispatchEvent(new MouseEvent('mouseenter'));
		// `showDelay` is scheduled before this timer, so the overlay exists by the time it runs.
		await new Promise((resolve) => setTimeout(resolve, 20));

		expect(overlayHosts()).toBe(1);
	});

	it('disposes the overlay when the hover card is destroyed', async () => {
		const fixture = await setup();
		contentService(fixture, 0).show();
		expect(overlayHosts()).toBe(1);

		fixture.componentInstance.cards.set([2, 3]);
		await fixture.whenStable();
		expect(overlayHosts()).toBe(0);

		fixture.destroy();
		expect(overlayHosts()).toBe(0);
	});

	it('disposes the previous overlay when setConfig is called again', async () => {
		const fixture = await setup();
		const service = contentService(fixture);
		const createSpy = vi.spyOn(TestBed.inject(Overlay), 'create');

		service.show();
		const first = createSpy.mock.results.at(-1)?.value as OverlayRef;
		const disposeSpy = vi.spyOn(first, 'dispose');
		service.setConfig({ attachTo: new ElementRef(document.createElement('div')), align: 'left' });

		expect(disposeSpy).toHaveBeenCalled();
		expect(overlayHosts()).toBe(0);

		service.show();
		expect(createSpy).toHaveBeenCalledTimes(2);
		expect(overlayHosts()).toBe(1);
	});
});
