import { ChangeDetectionStrategy, Component, PLATFORM_ID } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HlmAvatar } from './hlm-avatar';
import { HlmAvatarFallback } from './hlm-avatar-fallback';

@Component({
	selector: 'hlm-mock',
	imports: [HlmAvatar, HlmAvatarFallback],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-avatar>
			<span hlmAvatarFallback [class]="userCls">fallback2</span>
		</hlm-avatar>
	`,
})
class HlmMock {
	public userCls = '';
}

describe('HlmAvatarFallbackDirective', () => {
	let component: HlmMock;
	let fixture: ComponentFixture<HlmMock>;

	beforeEach(() => {
		fixture = TestBed.overrideProvider(PLATFORM_ID, { useValue: 'browser' }).createComponent(HlmMock);
		component = fixture.componentInstance;
	});

	it('should compile [old-av-33]', () => {
		expect(component).toBeTruthy();
	});

	it('should contain the default classes if no inputs are provided [old-av-34]', () => {
		fixture.detectChanges();
		expect(fixture.nativeElement.querySelector('span').className).toBe(
			'spartan-avatar-fallback flex size-full items-center justify-center text-sm group-data-[size=sm]/avatar:text-xs',
		);
	});

	it('should add any user defined classes [old-av-35]', async () => {
		component.userCls = 'test-class';

		fixture.detectChanges();
		expect(fixture.nativeElement.querySelector('span').className).toContain('test-class');
	});
	it('should merge bg-destructive correctly when set as user defined class, therefore removing bg-muted [old-av-36]', async () => {
		component.userCls = 'bg-destructive ';

		fixture.detectChanges();
		expect(fixture.nativeElement.querySelector('span').className).toContain('bg-destructive');
	});
});
