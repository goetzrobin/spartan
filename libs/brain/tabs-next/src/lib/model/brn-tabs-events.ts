import type {
	BrnTabsBox,
	BrnTabsOrientation,
	BrnTabsPanelValue,
	BrnTabsParts,
	BrnTabsPlacement,
	BrnTabsSlotPolicy,
	BrnTabsWait,
} from './brn-tabs-model';

export type BrnTabsPressVia = 'pointer' | 'key' | 'script';

export type BrnTabsEvent<P extends BrnTabsParts> =
	| { readonly type: 'inputs-bound' }
	| {
			readonly type: 'value-input-changed';
			readonly value: P['value'] | null;
			readonly placements: readonly BrnTabsPlacement<P>[];
	  }
	| { readonly type: 'value-input-unbound' }
	| { readonly type: 'default-value-input-changed'; readonly value: P['value'] | null }
	| { readonly type: 'default-value-input-unbound' }
	| { readonly type: 'orientation-input-changed'; readonly orientation: BrnTabsOrientation }
	| { readonly type: 'activate-on-focus-input-changed'; readonly value: boolean }
	| { readonly type: 'list-added'; readonly list: P['list'] }
	| { readonly type: 'list-removed'; readonly list: P['list'] }
	| {
			readonly type: 'tab-added';
			readonly tab: P['tab'];
			readonly value: P['value'];
			readonly disabled: boolean;
			readonly id: string;
	  }
	| {
			readonly type: 'tab-input-changed';
			readonly tab: P['tab'];
			readonly value: P['value'];
			readonly disabled: boolean;
			readonly id: string;
	  }
	| { readonly type: 'tab-removed'; readonly tab: P['tab'] }
	| { readonly type: 'parts-moved' }
	| {
			readonly type: 'parts-settled';
			readonly placements: readonly BrnTabsPlacement<P>[];
			readonly panels: readonly P['panel'][];
	  }
	| { readonly type: 'tab-pointer-down'; readonly tab: P['tab']; readonly primary: boolean }
	| { readonly type: 'pointer-ended'; readonly press: number }
	| {
			readonly type: 'tab-focused';
			readonly tab: P['tab'];
			readonly source: P['source'];
			readonly placements: readonly BrnTabsPlacement<P>[];
	  }
	| {
			readonly type: 'tab-pressed';
			readonly tab: P['tab'];
			readonly source: P['source'];
			readonly via: BrnTabsPressVia;
			readonly modified: boolean;
			readonly placements: readonly BrnTabsPlacement<P>[];
	  }
	| {
			readonly type: 'program-select';
			readonly value: P['value'];
			readonly placements: readonly BrnTabsPlacement<P>[];
	  }
	| { readonly type: 'change-cancelled'; readonly ask: number }
	| { readonly type: 'change-answered'; readonly ask: number }
	| {
			readonly type: 'panel-added';
			readonly panel: P['panel'];
			readonly value: BrnTabsPanelValue<P>;
			readonly id: string;
			readonly presence: P['presence'] | null;
	  }
	| {
			readonly type: 'panel-input-changed';
			readonly panel: P['panel'];
			readonly value: BrnTabsPanelValue<P>;
			readonly id: string;
	  }
	| { readonly type: 'panel-removed'; readonly panel: P['panel'] }
	| {
			readonly type: 'presence-added';
			readonly presence: P['presence'];
			readonly value: P['value'];
			readonly policy: BrnTabsSlotPolicy;
	  }
	| { readonly type: 'lazy-added'; readonly presence: P['presence']; readonly panel: P['panel'] }
	| {
			readonly type: 'presence-input-changed';
			readonly presence: P['presence'];
			readonly value: P['value'];
			readonly policy: BrnTabsSlotPolicy;
	  }
	| { readonly type: 'presence-removed'; readonly presence: P['presence'] }
	| { readonly type: 'mount-due'; readonly presence: P['presence'] }
	| { readonly type: 'unmount-due'; readonly presence: P['presence'] }
	| { readonly type: 'wait-ended'; readonly wait: BrnTabsWait<P> }
	| { readonly type: 'indicator-added' }
	| { readonly type: 'indicator-removed' }
	| { readonly type: 'layout-changed' }
	| {
			readonly type: 'indicator-measured';
			readonly tab: P['tab'];
			readonly list: P['list'];
			readonly box: BrnTabsBox | null;
	  }
	| { readonly type: 'destroyed' };

export type BrnTabsOutsideEvent = never;
