import { ChangeDetectionStrategy, Component, type OnInit, input, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { type BrnDialogHandle, BrnDialogImports, createBrnDialogHandle } from '../index';
import { find, get, settle } from './brn-dialog-testing';

const DETACHED_WARNING = 'no popover uses this handle';
const PAYLOAD = 8;

type BrnTestOpen = 'none' | 'open' | 'open-with-payload';

function detachedWarnings(spy: { mock: { calls: unknown[][] } }, action = ''): unknown[][] {
	return spy.mock.calls.filter(
		([message]) => typeof message === 'string' && message.includes(DETACHED_WARNING) && message.includes(action),
	);
}

@Component({
	selector: 'brn-test-open-on-init',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: '',
})
class OpenOnInit implements OnInit {
	public readonly handle = input<BrnDialogHandle<number> | null>(null);
	public readonly how = input<BrnTestOpen>('none');

	ngOnInit(): void {
		if (this.how() === 'open') this.handle()?.open(null);
		if (this.how() === 'open-with-payload') this.handle()?.openWithPayload(PAYLOAD);
	}
}

@Component({
	imports: [BrnDialogImports, OpenOnInit],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (mounted()) {
			<div brnDialog [handle]="handle">
				<span data-testid="payload">{{ handle.payload() ?? 'No payload' }}</span>
				<brn-test-open-on-init [handle]="handle" [how]="how()" />
				<div
					brnDialogContent
					*brnDialogPortal="let dialog; handle: handle"
					data-testid="content"
					style="position: fixed; top: 150px; left: 150px"
				>
					<span>{{ dialog.payload }}</span>
					<button data-testid="unmount" (click)="mounted.set(false)">Unmount root</button>
				</div>
			</div>
		}
	`,
})
class NumberHost {
	public readonly handle = createBrnDialogHandle<number>();
	public readonly mounted = signal(true);
	public readonly how = signal<BrnTestOpen>('none');
}

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (showTrigger()) {
			<button brnDialogTrigger id="trigger" [handle]="handle" payload="from trigger">Trigger</button>
		}
		<div brnDialog [handle]="handle" [open]="controlled() ? open() : undefined" (openChange)="$event && open.set(true)">
			<div
				brnDialogContent
				*brnDialogPortal="let dialog; handle: handle"
				data-testid="content"
				style="position: fixed; top: 150px; left: 150px"
			>
				{{ dialog.payload }}
			</div>
		</div>
	`,
})
class StringHost {
	public readonly handle = createBrnDialogHandle<string>();
	public readonly showTrigger = signal(true);
	public readonly controlled = signal(false);
	public readonly open = signal(false);
}

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnDialogTrigger id="trigger-1" [handle]="handle" [payload]="1">Trigger 1</button>
		<button brnDialogTrigger id="trigger-2" [handle]="handle" [payload]="2">Trigger 2</button>
		<div brnDialog [handle]="handle">
			<div
				brnDialogContent
				*brnDialogPortal="let dialog; handle: handle"
				data-testid="content"
				style="position: fixed; top: 150px; left: 150px"
			>
				{{ dialog.payload }}
			</div>
		</div>
	`,
})
class TwoTriggersHost {
	public readonly handle = createBrnDialogHandle<number>();
}

describe('BrnDialog opened through its handle without a trigger', () => {
	const byId = (id: string) => document.getElementById(id) as HTMLElement;

	afterEach(() => {
		vi.restoreAllMocks();
	});

	describe('from a child on the first render', () => {
		let fixture: ComponentFixture<NumberHost>;

		afterEach(() => {
			fixture.destroy();
		});

		async function create(how: BrnTestOpen): Promise<NumberHost> {
			fixture = TestBed.createComponent(NumberHost);
			fixture.componentInstance.how.set(how);
			await settle(fixture);
			return fixture.componentInstance;
		}

		it('opens from a child on the first render [dlg-67]', async () => {
			const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
			const host = await create('open');

			expect(detachedWarnings(warn)).toHaveLength(0);
			expect(host.handle.isOpen()).toBe(true);
		});

		it('opens with a payload from a child on the first render [dlg-68]', async () => {
			const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
			const host = await create('open-with-payload');

			expect(detachedWarnings(warn)).toHaveLength(0);
			expect(host.handle.isOpen()).toBe(true);
			expect(get('payload').textContent).toBe(String(PAYLOAD));
		});
	});

	describe('across a root that unmounts', () => {
		let fixture: ComponentFixture<NumberHost>;
		let host: NumberHost;

		beforeEach(async () => {
			fixture = TestBed.createComponent(NumberHost);
			host = fixture.componentInstance;
			await settle(fixture);
		});

		afterEach(() => {
			fixture.destroy();
		});

		it('ignores openWithPayload() after the root unmounts and keeps the remounted root without payload [dlg-71]', async () => {
			host.mounted.set(false);
			await settle(fixture);

			const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
			host.handle.openWithPayload(PAYLOAD);
			expect(detachedWarnings(warn, 'openWithPayload()')).toHaveLength(1);
			warn.mockRestore();
			expect(host.handle.isOpen()).toBe(false);

			host.mounted.set(true);
			await settle(fixture);
			expect(host.handle.isOpen()).toBe(false);
			expect(get('payload').textContent).toBe('No payload');
		});

		it('resets stale payload when a handle-backed root remounts [dlg-78]', async () => {
			expect(get('payload').textContent).toBe('No payload');

			host.handle.openWithPayload(PAYLOAD);
			await settle(fixture);
			expect(get('content').textContent).toContain(String(PAYLOAD));
			expect(get('payload').textContent).toBe(String(PAYLOAD));

			await userEvent.click(get('unmount'));
			await settle(fixture);
			expect(find('payload')).toBeNull();

			host.mounted.set(true);
			await settle(fixture);
			expect(find('content')).toBeNull();
			expect(get('payload').textContent).toBe('No payload');
		});
	});

	it('does not warn for a detached payload open in production [dlg-70]', () => {
		const scope = globalThis as { ngDevMode?: unknown };
		const devMode = scope.ngDevMode;
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		scope.ngDevMode = false;
		try {
			const handle = createBrnDialogHandle<number>();
			handle.openWithPayload(PAYLOAD);

			expect(handle.isOpen()).toBe(false);
			expect(warn).not.toHaveBeenCalled();
		} finally {
			scope.ngDevMode = devMode;
		}
	});

	describe('with a trigger on the handle', () => {
		let fixture: ComponentFixture<StringHost>;
		let host: StringHost;

		async function create(setup: (host: StringHost) => void): Promise<void> {
			fixture = TestBed.createComponent(StringHost);
			host = fixture.componentInstance;
			setup(host);
			await settle(fixture);
		}

		function expectUnassociated(): void {
			const trigger = byId('trigger');
			expect(trigger.getAttribute('aria-expanded')).toBe('false');
			expect(trigger.hasAttribute('aria-controls')).toBe(false);
			expect(trigger.hasAttribute('data-popup-open')).toBe(false);
		}

		afterEach(() => {
			fixture.destroy();
		});

		it('does not associate the only rendered trigger when opened with a payload [dlg-84]', async () => {
			await create(() => undefined);

			host.handle.openWithPayload('from openWithPayload');
			await settle(fixture);
			expect(get('content').textContent?.trim()).toBe('from openWithPayload');
			expectUnassociated();

			host.handle.close();
			await settle(fixture);
			expect(find('content')).toBeNull();

			await userEvent.click(byId('trigger'));
			await settle(fixture);
			expect(get('content').textContent?.trim()).toBe('from trigger');
			expect(byId('trigger').getAttribute('aria-expanded')).toBe('true');
			expect(byId('trigger').getAttribute('aria-controls')).toBe(get('content').id);
		});

		it('does not let a trigger that mounts while open replace the programmatic payload [dlg-85]', async () => {
			await create((host) => host.showTrigger.set(false));

			host.handle.openWithPayload('from openWithPayload');
			await settle(fixture);
			expect(get('content').textContent?.trim()).toBe('from openWithPayload');

			host.showTrigger.set(true);
			await settle(fixture);
			expect(get('content').textContent?.trim()).toBe('from openWithPayload');
			expectUnassociated();
		});

		it('keeps the programmatic payload when a controlled dialog declines a close request [dlg-86]', async () => {
			await create((host) => {
				host.showTrigger.set(false);
				host.controlled.set(true);
			});

			host.handle.openWithPayload('from openWithPayload');
			await settle(fixture);
			expect(find('content')).not.toBeNull();

			host.handle.close();
			await settle(fixture);
			expect(find('content')).not.toBeNull();
			expect(host.handle.isOpen()).toBe(true);

			host.showTrigger.set(true);
			await settle(fixture);
			expect(get('content').textContent?.trim()).toBe('from openWithPayload');
			expectUnassociated();
		});
	});

	it('opens with a payload set programmatically [dlg-166]', async () => {
		const fixture = TestBed.createComponent(TwoTriggersHost);
		const handle = fixture.componentInstance.handle;
		await settle(fixture);
		expect(find('content')).toBeNull();

		handle.openWithPayload(PAYLOAD);
		await settle(fixture);
		expect(get('content').textContent?.trim()).toBe(String(PAYLOAD));
		expect(byId('trigger-1').getAttribute('aria-expanded')).toBe('false');
		expect(byId('trigger-2').getAttribute('aria-expanded')).toBe('false');

		handle.close();
		await settle(fixture);
		expect(find('content')).toBeNull();
		fixture.destroy();
	});
});
