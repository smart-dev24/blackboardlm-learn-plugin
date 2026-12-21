// The probing window (app/page.html) is one plain HTML page with no React in it. The Liquid Glass
// kit is React. This file is the bridge between the two: it wraps the kit's own components in
// custom HTML tags, so the page can write <glass-btn>, <glass-card>, <glass-tabs> and
// <glass-range> like any other tag.
//
// Nothing of the kit is rewritten here. Every tag renders the kit's component, with the props its
// docs name, from the copy in the site at src/components/liquid-glass. `node glass/build.mjs`
// packs this file, the kit and React into app/vendor/glass.js and app/vendor/glass.css.

import type { ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'

import { GlassButton, GlassCard, GlassTabs } from '@/components/liquid-glass'
import { RangeSlider } from '@/components/liquid-glass/controls/RangeSlider'

const line = (children: ReactNode, width = 2.2) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {children}
  </svg>
)

// The page's own icons, drawn as before.
const ICONS: Record<string, ReactNode> = {
  send: line(<path d="M12 19V5M6 11l6-6 6 6" />, 2.4),
  stop: (
    <svg viewBox="0 0 24 24" aria-hidden>
      <rect x="6.5" y="6.5" width="11" height="11" rx="2" fill="currentColor" />
    </svg>
  ),
  plus: line(<path d="M12 5v14M5 12h14" />),
  mic: line(
    <>
      <rect x="9" y="2" width="6" height="12" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v4" />
    </>,
    2,
  ),
  close: line(<path d="M6 6l12 12M18 6L6 18" />, 2.4),
  check: line(<path d="M5 12.5l4.5 4.5L19 7.5" />, 2.6),
  back: line(<path d="M15 6l-6 6 6 6" />, 2.4),
  replay: line(<path d="M4 12a8 8 0 1 0 2.6-5.9M4 4.5V9h4.5" />),
  open: line(<path d="M8 16L16 8M9 8h7v7" />),
  // The "try it" button on the map, which plays the ripple.
  rings: line(
    <>
      <circle cx="12" cy="12" r="2" />
      <circle cx="12" cy="12" r="6" />
      <circle cx="12" cy="12" r="10" />
    </>,
    2,
  ),
}

// White for the main action, grey for everything else. Green is not a button colour here: it is
// kept for "right" and "known". Tinted glass takes its colour from these classes; `clear` bends
// what is behind it.
const TONES: Record<string, { material: 'clear' | 'tinted'; className: string }> = {
  white: { material: 'tinted', className: 'bg-white text-black' },
  grey: { material: 'tinted', className: 'border border-white/20 bg-[#2c2c2e] text-white' },
  quiet: { material: 'tinted', className: 'border border-white/10 bg-[#1c1c1e] text-[#c7c7cc]' },
  clear: { material: 'clear', className: '' },
}
const ICON_ONLY = { sm: 'w-8 !px-0', md: 'w-10 !px-0', lg: 'w-12 !px-0', xl: 'w-16 !px-0' }

type Size = 'sm' | 'md' | 'lg'
const sizeOf = (value: string | null): Size => (value === 'sm' || value === 'lg' ? value : 'md')

/** A custom tag that holds one React tree. It is drawn at once when it lands on the page, and again when an attribute changes. */
abstract class GlassElement extends HTMLElement {
  protected root: Root | null = null
  private leaving = 0

  protected abstract view(): ReactNode
  /** Runs once, before the first draw, while the tag still holds what the page wrote inside it. */
  protected setup() {}
  protected drawn() {}

  connectedCallback() {
    clearTimeout(this.leaving)
    if (this.root) return
    this.setup()
    this.root = createRoot(this)
    this.paint(true)
  }

  // The page moves whole blocks about (the message box goes into the question card and back).
  // A tag that is put straight back keeps its glass; one that is gone is cleaned up.
  disconnectedCallback() {
    this.leaving = window.setTimeout(() => {
      if (this.isConnected) return
      this.root?.unmount()
      this.root = null
    }, 0)
  }

  attributeChangedCallback() {
    if (this.root) this.paint(false)
  }

  protected paint(now: boolean) {
    if (!this.root) return
    if (now) flushSync(() => this.root?.render(this.view()))
    else this.root.render(this.view())
    this.drawn()
  }

  protected flag(name: string, on: boolean) {
    if (on) this.setAttribute(name, '')
    else this.removeAttribute(name)
  }
}

/**
 * <glass-btn tone="white" size="md" icon="send" label="Send"></glass-btn>
 * The words can also be written inside the tag. `href` makes it a link. A click on it reaches
 * the page as a click on the tag itself, so the page's own click handlers still work.
 */
class GlassBtn extends GlassElement {
  static observedAttributes = ['label', 'tone', 'size', 'icon', 'icon-at', 'disabled', 'href', 'aria-label', 'tint']

  protected setup() {
    if (!this.hasAttribute('label')) {
      const words = this.textContent?.trim() ?? ''
      if (words) this.setAttribute('label', words)
    }
    this.textContent = ''
  }

  get label() {
    return this.getAttribute('label') ?? ''
  }
  set label(value: string) {
    this.setAttribute('label', value)
  }
  get disabled() {
    return this.hasAttribute('disabled')
  }
  set disabled(value: boolean) {
    this.flag('disabled', value)
  }
  focus() {
    this.querySelector<HTMLElement>('button, a')?.focus()
  }

  protected view() {
    const tone = TONES[this.getAttribute('tone') ?? 'grey'] ?? TONES.grey
    const size = sizeOf(this.getAttribute('size'))
    const icon = ICONS[this.getAttribute('icon') ?? '']
    const label = this.label
    const href = this.getAttribute('href')
    const shared = {
      material: tone.material,
      size,
      icon,
      iconPosition: this.getAttribute('icon-at') === 'start' ? ('start' as const) : ('end' as const),
      // Clear glass only: how much tint covers what shows through it (0 to 1).
      tint: this.hasAttribute('tint') ? Number(this.getAttribute('tint')) : undefined,
      className: `${tone.className} ${icon && !label ? ICON_ONLY[size] : ''}`,
      'aria-label': this.getAttribute('aria-label') ?? undefined,
    }
    if (href) {
      return (
        <GlassButton asChild {...shared}>
          <a href={href} target="_blank" rel="noopener">
            {label}
          </a>
        </GlassButton>
      )
    }
    return (
      <GlassButton {...shared} disabled={this.disabled}>
        {label}
      </GlassButton>
    )
  }
}

/**
 * <glass-card card-class="sheet" role="dialog" aria-label="Question 3">…the page's own markup…</glass-card>
 * A frosted card of glass around whatever the page wrote inside the tag. The glass is drawn once;
 * what is inside stays the page's own, and the page goes on changing it by hand.
 */
class GlassCardTag extends GlassElement {
  private inside: DocumentFragment | null = null

  protected setup() {
    this.inside = document.createDocumentFragment()
    this.inside.append(...this.childNodes)
  }

  protected view() {
    return (
      <GlassCard
        blur={Number(this.getAttribute('blur') ?? 14)}
        tint={this.hasAttribute('tint') ? Number(this.getAttribute('tint')) : undefined}
        className={this.getAttribute('card-class') ?? ''}
        role={this.getAttribute('role') ?? undefined}
        aria-label={this.getAttribute('aria-label') ?? undefined}
      >
        <div data-glass-slot="" className={this.getAttribute('body-class') ?? ''} />
      </GlassCard>
    )
  }

  protected drawn() {
    if (!this.inside) return
    this.querySelector('[data-glass-slot]')?.append(this.inside)
    this.inside = null
    // The card slides in. Once it has stopped, the glass looks again at what is behind it.
    const card = this.firstElementChild
    card?.addEventListener('animationend', () => card.dispatchEvent(new Event('glass-measure')), { once: true })
  }
}

/**
 * <glass-tabs value="content" options='[{"value":"content","label":"Content map"}]' aria-label="Which map"></glass-tabs>
 * Tells the page about a new choice with a `change` event whose `detail` is the value.
 */
class GlassTabsTag extends GlassElement {
  static observedAttributes = ['value', 'options', 'size']

  protected view() {
    let options: { value: string; label: string }[] = []
    try {
      options = JSON.parse(this.getAttribute('options') ?? '[]')
    } catch {}
    return (
      <GlassTabs
        aria-label={this.getAttribute('aria-label') ?? 'Choose'}
        size={sizeOf(this.getAttribute('size'))}
        options={options}
        value={this.getAttribute('value')}
        onValueChange={(value) => {
          this.setAttribute('value', value)
          this.dispatchEvent(new CustomEvent('change', { detail: value, bubbles: true }))
        }}
      />
    )
  }
}

/**
 * <glass-range min="0" max="100" step="1" value="50" color="#30d158" aria-label="How sure are you?"></glass-range>
 * Tells the page about a new value with an `input` event whose `detail` is the number.
 */
class GlassRangeTag extends GlassElement {
  static observedAttributes = ['value', 'min', 'max', 'step', 'color', 'size']

  private number(name: string, otherwise: number) {
    const value = Number(this.getAttribute(name))
    return this.hasAttribute(name) && Number.isFinite(value) ? value : otherwise
  }
  get value() {
    return this.number('value', 50)
  }
  set value(value: number) {
    this.setAttribute('value', String(value))
  }
  focus() {
    this.querySelector<HTMLElement>('input')?.focus()
  }

  protected view() {
    return (
      <RangeSlider
        label=""
        showValue={false}
        size={sizeOf(this.getAttribute('size'))}
        min={this.number('min', 0)}
        max={this.number('max', 100)}
        step={this.number('step', 1)}
        value={this.value}
        color={this.getAttribute('color') ?? '#d1d1d6'}
        onChange={(value) => {
          if (value === this.value) return
          this.setAttribute('value', String(value))
          this.dispatchEvent(new CustomEvent('input', { detail: value, bubbles: true }))
        }}
      />
    )
  }

  // The slider shows no label of its own here (the page writes its own words above it), so the
  // name a screen reader hears is put on its input.
  protected drawn() {
    const name = this.getAttribute('aria-label')
    if (name) this.querySelector('input')?.setAttribute('aria-label', name)
  }
}

customElements.define('glass-btn', GlassBtn)
customElements.define('glass-card', GlassCardTag)
customElements.define('glass-tabs', GlassTabsTag)
customElements.define('glass-range', GlassRangeTag)
