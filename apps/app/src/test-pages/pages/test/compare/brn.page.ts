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
		.place-center { display: flex; justify-content: center; padding-top: 300px; }
		.place-bottom { position: fixed; bottom: 8px; left: 300px; }
		.place-right { position: fixed; top: 300px; right: 8px; }
		.place-left { position: fixed; top: 300px; left: 8px; }
		.tall { height: 3000px; }
		.panel { position: relative; z-index: 50; width: 240px; padding: 12px; background: white; border: 1px solid #999; transition: opacity 150ms; }
		.panel[data-starting-style], .panel[data-ending-style] { opacity: 0; }
		.inner { position: relative; z-index: 60; width: 160px; padding: 8px; background: #eef; border: 1px solid #99c; }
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
						<button data-t="trigger" brnPopoverTrigger>Open</button>
						<div brnPopoverContent *brnPopoverPortal data-t="popup" class="panel"><h2 data-t="title" brnPopoverTitle>Dimensions</h2>
						<p data-t="desc" brnPopoverDescription>Set the dimensions.</p>
						<input data-t="first" />
						<div brnPopover>
							<button data-t="inner-trigger" brnPopoverTrigger>Inner</button>
							<div brnPopoverContent *brnPopoverPortal data-t="inner-popup" class="inner"><button data-t="inner-btn">Inner action</button></div>
						</div>
						<button data-t="close" brnPopoverClose>Close</button>
						<button data-t="last">Last</button></div>
					</div>
				}
			</div>
			<button data-t="outside" (click)="outside = outside + 1">Outside</button>
			<p data-t="counts">outside={{ outside }} changes={{ changes }}</p>
			<div style="margin-top: 40px">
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
	protected outside = 0;
	protected changes = 0;

	constructor() {
		applyTestArgs(this, ['side', 'align', 'sideOffset', 'modal', 'place', 'keepMounted', 'controlled', 'tall', 'dir']);
	}
}
