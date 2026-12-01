import type { RouteMeta } from '@analogjs/router';
import { Component } from '@angular/core';
import { Popover, PopoverArrow, PopoverClose, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from '@ui-sdk/angular/popover';
import { SpartanTestShell } from '../../../../app/shared/test/test-shell';
import { applyTestArgs } from '../../../../app/shared/test/test-args';

export const routeMeta: RouteMeta = { title: 'Compare: ui', meta: [{ name: 'robots', content: 'noindex' }] };

@Component({
	selector: 'spartan-compare-ui',
	imports: [SpartanTestShell, Popover, PopoverTrigger, PopoverContent, PopoverTitle, PopoverDescription, PopoverClose, PopoverArrow],
	styles: `
		.place-center { display: flex; justify-content: center; gap: 200px; padding-top: 300px; }
		.place-bottom { position: fixed; bottom: 8px; left: 300px; }
		.place-right { position: fixed; top: 300px; right: 8px; }
		.tall { height: 3000px; }
		.panel { position: relative; z-index: 50; width: 240px; padding: 12px; background: white; border: 1px solid #999; transition: opacity 150ms; }
		.panel[data-starting-style], .panel[data-ending-style], .panel[data-enter], .panel[data-exit] { opacity: 0; }
		.inner { position: relative; z-index: 60; width: 160px; padding: 8px; background: #eef; border: 1px solid #99c; }
		.arrow { width: 10px; height: 10px; background: #999; }
`,
	template: `
		<spartan-test-shell>
		<div [class.tall]="tall" [attr.dir]="dir">
			<div [class]="'place-' + place">
				@if (controlled) {
					<div uiPopover [open]="false" (openChange)="changes = changes + 1">
						<button data-t="trigger" uiPopoverTrigger>Open</button>
						<ng-template uiPopoverContent ><div data-t="popup" class="panel"><p>never</p></div></ng-template>
					</div>
				} @else {
					<div uiPopover [modal]="modal ?? false" [openOnHover]="hover" [delay]="100" [closeDelay]="100">
						<button data-t="trigger" uiPopoverTrigger [disabled]="disabled">Open</button>
						@if (twoTriggers) {
							<button data-t="trigger2" uiPopoverTrigger>Open 2</button>
						}
						<ng-template uiPopoverContent [side]="side" [align]="align" [sideOffset]="sideOffset" [keepMounted]="keepMounted"><div data-t="popup" class="panel">@if (notitle) {
							<p data-t="desc">Set the dimensions.</p>
						} @else {
							<h2 data-t="title" uiPopoverTitle>Dimensions</h2>
							<p data-t="desc" uiPopoverDescription>Set the dimensions.</p>
						}
						@if (autofocus) {
							<input data-t="auto" autofocus />
						}
						<input data-t="first" />
						<div uiPopover>
							<button data-t="inner-trigger" uiPopoverTrigger>Inner</button>
							<ng-template uiPopoverContent ><div data-t="inner-popup" class="inner"><button data-t="inner-btn">Inner action</button></div></ng-template>
						</div>
						<button data-t="close" uiPopoverClose>Close</button>
						<button data-t="last">Last</button>
						@if (arrow) { <div uiPopoverArrow data-t="arrow" class="arrow"></div> }</div></ng-template>
					</div>
				}
			</div>
			<button data-t="outside" (click)="outside = outside + 1">Outside</button>
			<p data-t="counts">outside={{ outside }} changes={{ changes }}</p>
			<div style="margin-top: 40px">
				<div uiPopover>
					<div data-t="div-trigger" uiPopoverTrigger>Card trigger</div>
					<ng-template uiPopoverContent ><div data-t="div-popup" class="panel"><p>Card popup</p><button data-t="div-btn">Ok</button></div></ng-template>
				</div>
			</div>
		</div>
		</spartan-test-shell>
	`,
})
export default class CompareTestPage {
	protected side: any = 'bottom';
	protected align: any = 'center';
	protected sideOffset: any = 4;
	protected modal: any = undefined;
	protected place: any = 'center';
	protected keepMounted: any = false;
	protected controlled: any = false;
	protected tall: any = false;
	protected dir: any = 'ltr';
	protected disabled: any = false;
	protected autofocus: any = false;
	protected notitle: any = false;
	protected hover: any = false;
	protected arrow: any = false;
	protected twoTriggers: any = false;
	protected outside = 0;
	protected changes = 0;

	constructor() {
		applyTestArgs(this, ['side', 'align', 'sideOffset', 'modal', 'place', 'keepMounted', 'controlled', 'tall', 'dir', 'disabled', 'autofocus', 'notitle', 'hover', 'arrow', 'twoTriggers']);
	}
}
