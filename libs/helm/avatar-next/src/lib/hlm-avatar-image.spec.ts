import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HlmAvatar } from './hlm-avatar';
import { HlmAvatarImage } from './hlm-avatar-image';

@Component({
	selector: 'hlm-mock',
	imports: [HlmAvatar, HlmAvatarImage],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-avatar>
			<img hlmAvatarImage alt="Avatar image" [class]="userCls" />
		</hlm-avatar>
	`,
})
class HlmMock {
	public userCls = '';
}

describe('HlmAvatarImageDirective', () => {
	let component: HlmMock;
	let fixture: ComponentFixture<HlmMock>;

	beforeEach(() => {
		fixture = TestBed.createComponent(HlmMock);
		component = fixture.componentInstance;
	});

	it('should compile [old-av-37]', () => {
		expect(component).toBeTruthy();
	});

	it('should add the default classes if no inputs are provided [old-av-38]', () => {
		fixture.detectChanges();
		expect(fixture.nativeElement.querySelector('img').className).toBe(
			'spartan-avatar-image aspect-square size-full object-cover',
		);
	});

	it('should add any user defined classes [old-av-39]', () => {
		component.userCls = 'test-class';
		fixture.detectChanges();

		expect(fixture.nativeElement.querySelector('img').className).toContain('test-class');
	});
});
