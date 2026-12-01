import type { RouteMeta } from '@analogjs/router';
import { Component } from '@angular/core';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { SpartanTestShell } from '../../../../app/shared/test/test-shell';
import { applyTestArgs } from '../../../../app/shared/test/test-args';

export const routeMeta: RouteMeta = { title: 'Compare: brn', meta: [{ name: 'robots', content: 'noindex' }] };

@Component({
	selector: 'spartan-compare-brn',
	imports: [SpartanTestShell, BrnPopoverImports],
	styles: `
		.place-center { display: flex; justify-content: center; gap: 200px; padding-top: 300px; }
		.place-bottom { position: fixed; bottom: 8px; left: 300px; }
		.place-right { position: fixed; top: 300px; right: 8px; }
		.tall { height: 3000px; }
		.panel { z-index: 50; width: 240px; padding: 12px; background: white; border: 1px solid #999; transition: opacity 150ms; }
		.panel[data-starting-style], .panel[data-ending-style] { opacity: 0; }
		.inner { z-index: 60; width: 160px; padding: 8px; background: #eef; border: 1px solid #99c; }
		.arrow { width: 10px; height: 10px; background: #999; }
		.card { position: fixed; top: 8px; right: 8px; }
`,
	template: `
		<spartan-test-shell>
		<div [class.tall]="tall" [attr.dir]="dir">
			<div [class]="'place-' + place">
				@if (controlled) {
					<div brnPopover [open]="false" (openChange)="changes = changes + 1">
						<button data-t="trigger" brnPopoverTrigger>Open</button>
						<div brnPopoverContent *brnPopoverPortal data-t="popup" class="panel"><p>never</p></div>
					</div>
				} @else {
					<div brnPopover [modal]="modal ?? false" [side]="side" [align]="align" [sideOffset]="sideOffset" [keepMounted]="keepMounted">
						<button data-t="trigger" brnPopoverTrigger [disabled]="disabled" [openOnHover]="hover" [delay]="100" [closeDelay]="100">Open</button>
						@if (twoTriggers) {
							<button data-t="trigger2" brnPopoverTrigger>Open 2</button>
						}
						<div brnPopoverContent *brnPopoverPortal data-t="popup" class="panel">@if (notitle) {
							<p data-t="desc">Set the dimensions.</p>
						} @else {
							<h2 data-t="title" brnPopoverTitle>Dimensions</h2>
							<p data-t="desc" brnPopoverDescription>Set the dimensions.</p>
						}
						@if (autofocus) {
							<input data-t="auto" autofocus />
						}
						<input data-t="first" />
						<div brnPopover>
							<button data-t="inner-trigger" brnPopoverTrigger>Inner</button>
							<div brnPopoverContent *brnPopoverPortal data-t="inner-popup" class="inner"><button data-t="inner-btn">Inner action</button></div>
						</div>
						<button data-t="close" brnPopoverClose>Close</button>
						<button data-t="last">Last</button>
						@if (arrow) { <div brnPopoverArrow data-t="arrow" class="arrow"></div> }</div>
					</div>
				}
			</div>
			<button data-t="outside" (click)="outside = outside + 1">Outside</button>
			<p data-t="counts">outside={{ outside }} changes={{ changes }}</p>
			<div class="card">
				<div brnPopover>
					<div data-t="div-trigger" brnPopoverTrigger>Card trigger</div>
					<div brnPopoverContent *brnPopoverPortal data-t="div-popup" class="panel"><p>Card popup</p><button data-t="div-btn">Ok</button></div>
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
