import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BRN_HOVER_CARD_DEFAULTS, BrnHoverCardImports, provideBrnHoverCardConfig } from '../index';
import { injectBrnHoverCardConfig } from './brn-hover-card-config';
import { find, get, isOpen, moveOver, pointer, settle } from './brn-hover-card-test-helpers';

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="before">Before</button>
		<div
			brnHoverCard
			keepMounted
			style="display: block; position: fixed; left: 100px"
			[style.bottom.px]="bottom()"
			[sideCollision]="sideCollision()"
			(openChangeDetails)="reasons.push($event.reason)"
		>
			<a brnHoverCardTrigger href="#a" [disabled]="disabled()" [delay]="0" [closeDelay]="0" data-testid="trigger">
				Link
			</a>
			<div brnHoverCardPopup *brnHoverCardPortal style="width: 100px; height: 100px" data-testid="content">Content</div>
		</div>
		<button data-testid="after" style="position: fixed; right: 0; top: 0">After</button>
	`,
})
class Host {
	public readonly disabled = signal(false);
	public readonly bottom = signal(400);
	public readonly sideCollision = signal<'flip' | 'none' | undefined>(undefined);
	public readonly reasons: string[] = [];
}

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnHoverCard>
			<a brnHoverCardTrigger href="#a" data-testid="configured">Configured</a>
			<div brnHoverCardPopup *brnHoverCardPortal data-testid="content">Content</div>
		</div>
		<div brnHoverCard>
			<a brnHoverCardTrigger href="#b" [delay]="0" data-testid="own">Own delay</a>
			<div brnHoverCardPopup *brnHoverCardPortal data-testid="own-content">Content</div>
		</div>
		<button data-testid="after">After</button>
	`,
})
class ConfiguredHost {
	public readonly config = injectBrnHoverCardConfig();
}

describe('BrnHoverCard features', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	async function create<T>(host: new () => T): Promise<ComponentFixture<T>> {
		const created = TestBed.createComponent(host);
		fixture = created;
		await settle(created);
		return created;
	}

	async function openByFocus(): Promise<void> {
		get('before').focus();
		await userEvent.keyboard('{Tab}');
		await settle(fixture, 20);
		expect(isOpen('content')).toBe(true);
	}

	describe('disabled', () => {
		it('does not open from the pointer or from focus while its trigger is disabled, and opens once it is enabled [ngpc-20]', async () => {
			const { componentInstance } = await create(Host);
			componentInstance.disabled.set(true);
			await settle(fixture);
			pointer('pointerenter', get('trigger'));
			await settle(fixture, 40);
			expect(isOpen('content')).toBe(false);
			pointer('pointerleave', get('trigger'), get('after'));
			get('before').focus();
			await userEvent.keyboard('{Tab}');
			await settle(fixture, 40);
			expect(isOpen('content')).toBe(false);
			componentInstance.disabled.set(false);
			await settle(fixture);
			pointer('pointerenter', get('trigger'));
			await settle(fixture, 40);
			expect(isOpen('content')).toBe(true);
		});

		it('marks a disabled trigger with data-disabled [ngpc-21]', async () => {
			const { componentInstance } = await create(Host);
			expect(get('trigger').hasAttribute('data-disabled')).toBe(false);
			componentInstance.disabled.set(true);
			await settle(fixture);
			expect(get('trigger').getAttribute('data-disabled')).toBe('');
		});

		it('closes with the reason disabled when its trigger becomes disabled while open', async () => {
			const { componentInstance } = await create(Host);
			pointer('pointerenter', get('trigger'));
			await settle(fixture, 40);
			expect(isOpen('content')).toBe(true);
			componentInstance.disabled.set(true);
			await settle(fixture, 40);
			expect(isOpen('content')).toBe(false);
			expect(componentInstance.reasons).toEqual(['trigger-hover', 'disabled']);
		});
	});

	describe('data-instant and the focus reason', () => {
		it('has no data-instant after a hover open', async () => {
			await create(Host);
			pointer('pointerenter', get('trigger'));
			await settle(fixture, 40);
			expect(isOpen('content')).toBe(true);
			expect(get('content').hasAttribute('data-instant')).toBe(false);
		});

		it('is "focus" when focus on the trigger opens the card, and the reason is trigger-focus, also for the close on blur [pc-2]', async () => {
			const { componentInstance } = await create(Host);
			await openByFocus();
			expect(get('content').getAttribute('data-instant')).toBe('focus');
			get('after').focus();
			await settle(fixture, 40);
			expect(isOpen('content')).toBe(false);
			expect(get('content').getAttribute('data-instant')).toBe('focus');
			expect(componentInstance.reasons).toEqual(['trigger-focus', 'trigger-focus']);
		});

		it('is "dismiss" after Escape closed the card [pc-3]', async () => {
			await create(Host);
			await openByFocus();
			await userEvent.keyboard('{Escape}');
			await settle(fixture);
			expect(isOpen('content')).toBe(false);
			expect(get('content').getAttribute('data-instant')).toBe('dismiss');
		});

		it('reports trigger-hover for a pointer open and its close', async () => {
			const { componentInstance } = await create(Host);
			pointer('pointerenter', get('trigger'));
			await settle(fixture, 40);
			pointer('pointerleave', get('trigger'), get('after'));
			moveOver(document);
			await settle(fixture, 40);
			expect(componentInstance.reasons).toEqual(['trigger-hover', 'trigger-hover']);
		});
	});

	describe('collision inputs', () => {
		it('flips to the other side by default and stays put with sideCollision none [pc-121]', async () => {
			const { componentInstance } = await create(Host);
			componentInstance.bottom.set(20);
			await settle(fixture);
			pointer('pointerenter', get('trigger'));
			await settle(fixture, 40);
			expect(get('content').dataset['side']).toBe('top');
			pointer('pointerleave', get('trigger'), get('after'));
			moveOver(document);
			await settle(fixture, 40);
			componentInstance.sideCollision.set('none');
			await settle(fixture);
			pointer('pointerenter', get('trigger'));
			await settle(fixture, 40);
			expect(isOpen('content')).toBe(true);
			expect(get('content').dataset['side']).toBe('bottom');
		});
	});

	describe('configuration', () => {
		it('uses 600 and 300 milliseconds when nothing is provided', async () => {
			const { componentInstance } = await create(ConfiguredHost);
			expect(BRN_HOVER_CARD_DEFAULTS).toEqual({ delay: 600, closeDelay: 300 });
			expect(componentInstance.config).toEqual(BRN_HOVER_CARD_DEFAULTS);
		});

		it('lays provided values over the defaults [ngpc-38]', async () => {
			TestBed.configureTestingModule({ providers: [provideBrnHoverCardConfig({ delay: 0 })] });
			const { componentInstance } = await create(ConfiguredHost);
			expect(componentInstance.config).toEqual({ delay: 0, closeDelay: 300 });
		});

		it('opens and closes after the provided delays [ngpc-40]', async () => {
			TestBed.configureTestingModule({ providers: [provideBrnHoverCardConfig({ delay: 150, closeDelay: 0 })] });
			await create(ConfiguredHost);
			pointer('pointerenter', get('configured'));
			await settle(fixture, 50);
			expect(find('content')).toBeNull();
			await settle(fixture, 150);
			expect(isOpen('content')).toBe(true);
			pointer('pointerleave', get('configured'), get('after'));
			moveOver(document);
			await settle(fixture, 20);
			expect(find('content')).toBeNull();
		});

		it('lets an input on the trigger win over the provided delay [ngpc-41]', async () => {
			TestBed.configureTestingModule({ providers: [provideBrnHoverCardConfig({ delay: 5000 })] });
			await create(ConfiguredHost);
			pointer('pointerenter', get('own'));
			await settle(fixture, 40);
			expect(isOpen('own-content')).toBe(true);
		});
	});
});
