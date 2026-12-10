import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnTooltip, BrnTooltipImports, provideBrnTooltipConfig } from '../index';

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<span brnTooltip #tip="brnTooltip">
			<button
				brnTooltipTrigger
				delay="0"
				[useTextContent]="useTextContent()"
				[payload]="payload()"
				data-testid="trigger"
			>
				{{ label() }}
			</button>
			<span brnTooltipContent *brnTooltipPortal data-testid="content">
				{{ tip.payload() ?? tip.text() ?? 'Template content' }}
			</span>
		</span>
	`,
})
class Host {
	public readonly useTextContent = signal<boolean | undefined>(true);
	public readonly payload = signal<string | undefined>(undefined);
	public readonly label = signal('Button text');
	public readonly tooltip = viewChild.required<BrnTooltip>('tip');
}

function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function settle(fixture: ComponentFixture<unknown>, ms = 0): Promise<void> {
	if (ms > 0) await wait(ms);
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

async function hover(fixture: ComponentFixture<unknown>): Promise<string | null> {
	get('trigger').dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
	await settle(fixture, 50);
	return find('content')?.textContent.trim() ?? null;
}

describe('BrnTooltip useTextContent', () => {
	let fixture: ComponentFixture<Host>;
	let host: Host;

	async function create(configured = false): Promise<void> {
		if (configured) TestBed.configureTestingModule({ providers: [provideBrnTooltipConfig({ useTextContent: true })] });
		fixture = TestBed.createComponent(Host);
		host = fixture.componentInstance;
		await settle(fixture);
	}

	afterEach(() => {
		fixture.destroy();
	});

	it('shows the text of the trigger where the content asks for it [ngtt-33]', async () => {
		await create();
		expect(await hover(fixture)).toBe('Button text');
	});

	it('stays closed when the trigger has no text [ngtt-34]', async () => {
		await create();
		host.label.set('   ');
		await settle(fixture);
		expect(await hover(fixture)).toBeNull();
	});

	it('shows the payload of the trigger over its text [ngtt-35]', async () => {
		await create();
		host.payload.set('Payload content');
		await settle(fixture);
		expect(await hover(fixture)).toBe('Payload content');
	});

	it('takes useTextContent from the configuration when the trigger does not set it [ngtt-36]', async () => {
		await create(true);
		host.useTextContent.set(undefined);
		await settle(fixture);
		expect(await hover(fixture)).toBe('Button text');
	});

	it('ignores the text when the trigger turns off what the configuration turns on [ngtt-37]', async () => {
		await create(true);
		host.useTextContent.set(false);
		await settle(fixture);
		expect(await hover(fixture)).toBe('Template content');
	});

	it('trims the whitespace around the text [ngtt-38]', async () => {
		await create();
		host.label.set('   Button text with whitespace   ');
		await settle(fixture);
		expect(await hover(fixture)).toBe('Button text with whitespace');
		expect(host.tooltip().text()).toBe('Button text with whitespace');
		expect(host.tooltip().payload()).toBeNull();
	});
});
