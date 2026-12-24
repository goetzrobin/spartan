import { BrnToastPortal, BrnToastProvider } from '@spartan-ng/brain/toast-next';
import { HlmButton } from '@spartan-ng/helm/button-next';
import { HlmToaster, HlmToastImports } from '@spartan-ng/helm/toast-next';
import { defineStories, type Story } from '../src/story';

export default defineStories<HlmToaster>({
	title: 'Toast Next',
	component: HlmToaster,
	imports: [HlmToastImports, HlmButton],
});

/** A toast added from a button: it stacks, expands on hover or focus, and closes on its own after 5 seconds. */
export const Default: Story<HlmToaster> = {
	notes: {
		try: 'Press "Show toast" a few times. Hover the stack, press F6, swipe a toast down or right, or press its close button.',
		expect:
			'Toasts stack at the bottom right with the newest in front. Hovering or focusing expands the stack and pauses the timers. A swipe past 40px or the close button removes a toast; otherwise each closes after 5 seconds.',
	},
	render: () => ({
		template: `
    <hlm-toaster #toaster="hlmToaster" />
    <button hlmBtn data-testid="show" (click)="toaster.add({ title: 'Event has been created', description: 'Sunday, December 03, 2023 at 9:00 AM' })">
      Show toast
    </button>
    `,
	}),
};

/** A toast that stays until it is closed, with an action button. */
export const WithAction: Story<HlmToaster> = {
	notes: {
		try: 'Press "Show toast", then press "Undo" or the close button.',
		expect: 'The toast stays open until it is closed. "Undo" is a button inside the toast.',
	},
	render: () => ({
		template: `
    <hlm-toaster #toaster="hlmToaster" />
    <button hlmBtn data-testid="show" (click)="toaster.add({ title: 'Message archived', timeout: 0, data: { action: { label: 'Undo', onClick: toaster.close } } })">
      Show toast
    </button>
    `,
	}),
};

/**
 * A countdown bar built from the toast's `--toast-duration` and `data-paused`: the bar shrinks over the toast's
 * timeout and stops while the timers pause.
 */
export const CountdownBar: Story<HlmToaster> = {
	imports: [BrnToastProvider, BrnToastPortal],
	notes: {
		try: 'Press "Show toast", then hover the toast and move the pointer away again.',
		expect:
			'A bar under the text shrinks from full width to nothing over 5 seconds, then the toast closes. While the pointer is over the toasts the bar stops and the toast has data-paused; it continues when the pointer leaves.',
	},
	render: () => ({
		template: `
    <style>
      @keyframes story-toast-countdown {
        from { transform: scaleX(1); }
        to { transform: scaleX(0); }
      }
    </style>
    <div brnToastProvider #provider="brnToastProvider">
      <ng-container *brnToastPortal>
        <div hlmToastViewport>
          @for (toast of provider.toasts(); track toast.id) {
            <div hlmToastRoot [toast]="toast" class="group/countdown" data-testid="toast">
              <div hlmToastContent>
                <h2 hlmToastTitle>{{ toast.content.title }}</h2>
                <div
                  data-testid="countdown"
                  class="bg-primary h-1 origin-left rounded-full [animation:story-toast-countdown_var(--toast-duration)_linear_forwards] group-data-paused/countdown:[animation-play-state:paused]"
                ></div>
              </div>
            </div>
          }
        </div>
      </ng-container>
    </div>
    <button hlmBtn data-testid="show" (click)="provider.add({ title: 'Changes saved', timeout: 5000 })">
      Show toast
    </button>
    `,
	}),
};

/**
 * A toast that a swipe does not close. There is no `dismissible` option: an empty `[swipeDirection]="[]"` on the
 * toast root turns swiping off, as in Base UI. The close button and the timeout still close it.
 */
export const NotDismissibleBySwipe: Story<HlmToaster> = {
	imports: [BrnToastProvider, BrnToastPortal],
	notes: {
		try: 'Press "Show toast", then drag the toast down or right.',
		expect:
			'The toast does not move and stays open after the drag. It closes with its close button or after 5 seconds.',
	},
	render: () => ({
		template: `
    <div brnToastProvider #provider="brnToastProvider">
      <ng-container *brnToastPortal>
        <div hlmToastViewport>
          @for (toast of provider.toasts(); track toast.id) {
            <div hlmToastRoot [toast]="toast" [swipeDirection]="[]" data-testid="toast">
              <div hlmToastContent>
                <h2 hlmToastTitle>{{ toast.content.title }}</h2>
              </div>
              <button hlmToastClose aria-label="Close" data-testid="close">x</button>
            </div>
          }
        </div>
      </ng-container>
    </div>
    <button hlmBtn data-testid="show" (click)="provider.add({ title: 'Upload in progress' })">Show toast</button>
    `,
	}),
};

/**
 * A viewport placed at the top center. There are no placement options: the viewport is an element of the template,
 * so its own classes or CSS place it, and every toast of the provider shows there.
 */
export const TopCenter: Story<HlmToaster> = {
	imports: [BrnToastProvider, BrnToastPortal],
	notes: {
		try: 'Press "Show toast".',
		expect: 'The toast appears centered at the top of the page instead of the bottom right.',
	},
	render: () => ({
		template: `
    <div brnToastProvider #provider="brnToastProvider">
      <ng-container *brnToastPortal>
        <div hlmToastViewport class="top-6 right-auto bottom-auto left-1/2 -translate-x-1/2" data-testid="viewport">
          @for (toast of provider.toasts(); track toast.id) {
            <div hlmToastRoot [toast]="toast" data-testid="toast">
              <div hlmToastContent>
                <h2 hlmToastTitle>{{ toast.content.title }}</h2>
              </div>
            </div>
          }
        </div>
      </ng-container>
    </div>
    <button hlmBtn data-testid="show" (click)="provider.add({ title: 'Event has been created' })">Show toast</button>
    `,
	}),
};
