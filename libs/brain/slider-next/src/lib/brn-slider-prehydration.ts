import type { BrnSliderThumbAlignment } from './model/brn-slider-model';

export const BRN_SLIDER_PREHYDRATION_SCRIPT =
	"(function(){var s=document.currentScript;var t=s&&s.parentElement;if(!t)return;var c=t.closest('[data-brn-slider-control]');if(!c)return;" +
	"var n=c.querySelector('[data-brn-slider-indicator]');var r=c.getBoundingClientRect();" +
	"var k=c.getAttribute('data-orientation')==='vertical'?'height':'width';var l=c.querySelectorAll('input[type=\"range\"]');" +
	"var a=l.length>1;var e=l.length-1;var o=0;for(var i=0;i<l.length;i++){var p=l[i];var v=parseFloat(p.getAttribute('value')||'');" +
	"if(isNaN(v))return;var h=p.parentElement;if(!h)return;var x=parseFloat(p.getAttribute('max')||'100');" +
	"var m=parseFloat(p.getAttribute('min')||'0');var b=h.getBoundingClientRect();var f=(v-m)*100/(x-m);" +
	"var q=(b[k]/2+(r[k]-b[k])*f/100)/r[k]*100;if(!isFinite(q))continue;h.style.setProperty('--position',q+'%');" +
	"h.style.removeProperty('visibility');if(!n)continue;if(i===0){o=q;n.style.setProperty('--start-position',q+'%');" +
	"if(!a)n.style.removeProperty('visibility');}else if(i===e){n.style.setProperty('--relative-size',(q-o)+'%');" +
	"n.style.removeProperty('visibility');}}})();";

const THUMB_SELECTOR = '[data-brn-slider-thumb]';

export function brnSliderPrehydrate(
	control: HTMLElement,
	alignment: BrnSliderThumbAlignment,
	nonce: string | null,
): void {
	if (alignment !== 'edge') return;
	const thumbs = control.querySelectorAll<HTMLElement>(THUMB_SELECTOR);
	if (thumbs.length === 0) return;
	const last = thumbs.item(thumbs.length - 1);
	const script = control.ownerDocument.createElement('script');
	if (nonce !== null) script.setAttribute('nonce', nonce);
	script.textContent = BRN_SLIDER_PREHYDRATION_SCRIPT;
	last.appendChild(script);
}
