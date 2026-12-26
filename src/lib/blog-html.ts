import sanitizeHtml from 'sanitize-html'

import { availableHref, type Locale, type LocaleAvailability } from '@/i18n/routing'
import redirectMap from '../../redirects.json'

const REDIRECTS = new Map(redirectMap.map((r) => [r.from, r.to]))
// Routes with translations; anything else (files, /ar/... links) keeps its URL.
const TRANSLATED = /^\/(?:about|blog|careers|contact|services)?$|^\/(?:blog|services)\/[^/]+$/

/**
 * Pasted articles link the old site absolutely (https://fekra-egy.com/contact-us/),
 * a three-hop chain. Point them straight at the final URL, in the article's
 * language where that page exists (T-07). Root-relative links (/blog/x) too:
 * left alone, every translated article linked only to English pages, so Google
 * found almost no links to the translations.
 */
export function internalHref(href: string, locale: Locale, availability?: LocaleAvailability): string {
  if (!/^(https?:|\/)/i.test(href)) return href
  let url: URL
  try {
    url = new URL(href, 'https://www.fekra-egy.com')
  } catch {
    return href
  }
  if (!/^(www\.)?fekra-egy\.com$/i.test(url.hostname)) return href
  const clean = url.pathname.replace(/\/+$/, '') || '/'
  const path = REDIRECTS.get(clean) ?? clean
  return `${TRANSLATED.test(path) ? availableHref(locale, path, availability) : path}${url.search}${url.hash}`
}

export const MAX_BLOG_HTML_LENGTH = 500_000

/** Preserve article styling inside an isolated, script-free document. */
export function cleanBlogHtml(source: string): string {
  return sanitizeHtml(source, {
    allowedTags: [...sanitizeHtml.defaults.allowedTags, 'html', 'head', 'body', 'title', 'style', 'img'],
    allowedAttributes: {
      '*': ['id', 'class', 'style', 'dir', 'lang', 'title', 'role', 'aria-*'],
      a: ['href', 'name', 'target', 'rel'],
      img: ['src', 'alt', 'width', 'height', 'loading'],
      td: ['colspan', 'rowspan'],
      th: ['colspan', 'rowspan', 'scope'],
      ol: ['start', 'reversed', 'type'],
    },
    allowedSchemes: ['https', 'http', 'mailto', 'tel'],
    allowedSchemesByTag: { img: ['https', 'http', 'data'] },
    allowVulnerableTags: true, // CSS is confined to a sandboxed iframe, never the host page.
    parseStyleAttributes: false,
    transformTags: {
      // Links leave the sandboxed frame instead of loading inside it; #anchors are scrolled by HtmlArticle.
      a: (tagName, attribs) => ({
        tagName,
        attribs: attribs.href?.startsWith('#') ? attribs : { ...attribs, target: '_blank', rel: 'noopener noreferrer' },
      }),
    },
  })
}

export function blogHtmlDocument(source: string): string {
  const html = cleanBlogHtml(source)
  const head = `<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'none'; style-src 'unsafe-inline' https:; img-src https: http: data:; font-src https: data:; connect-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'none'"><style>html{overflow-wrap:break-word}body{margin:0}img{max-width:100%;height:auto}</style>`
  // Place our policy before any imported content, including its styles.
  if (/<head(?:\s|>)/i.test(html)) return `<!doctype html>${html.replace(/<head([^>]*)>/i, `<head$1>${head}`)}`
  if (/<html(?:\s|>)/i.test(html)) return `<!doctype html>${html.replace(/<html([^>]*)>/i, `<html$1><head>${head}</head>`)}`
  return `<!doctype html><html><head>${head}</head><body>${html}</body></html>`
}

export function htmlReadingMinutes(source: string): number {
  const text = sanitizeHtml(source, { allowedTags: [], allowedAttributes: {} })
  return Math.max(1, Math.ceil(text.trim().split(/\s+/).filter(Boolean).length / 220))
}

const ARTICLE_CLASS = 'fk-html-article'

/**
 * Physical left/right in an article's CSS become start/end, so one template
 * lays out English and Arabic alike: list indents, callout borders and table
 * text follow the reading direction. Identical in left-to-right articles.
 */
export function logicalCss(css: string): string {
  return css
    .replace(/\b(padding|margin|border)-(left|right)\b/g, (_, prop: string, side: string) => `${prop}-inline-${side === 'left' ? 'start' : 'end'}`)
    .replace(/\btext-align\s*:\s*(left|right)\b/g, (_, side: string) => `text-align:${side === 'left' ? 'start' : 'end'}`)
}

/**
 * Same article, rendered into the page instead of an iframe: srcdoc content is
 * invisible to crawlers, so the post indexed as title + summary only (FK-06).
 * The article's CSS is confined with @scope, its page-level selectors
 * (`:root`, `html`, `body`) retarget the wrapper, and a reset layer that ranks
 * above Tailwind's undoes preflight so the article sees browser defaults, as
 * it did in the frame. CSS is editor-supplied (trusted), as before.
 */
export function blogHtmlInline(source: string, locale: Locale, availability?: LocaleAvailability): { html: string; css: string } {
  const cleaned = sanitizeHtml(cleanBlogHtml(source), {
    allowedTags: false,
    allowedAttributes: false,
    allowVulnerableTags: true,
    // The page has its own skip link; the article's would show as stray text (T-12).
    exclusiveFilter: (frame) => ['title', 'meta'].includes(frame.tag) || (frame.tag === 'a' && /\bskip-link\b/.test(frame.attribs.class ?? '')),
    transformTags: {
      a: (tagName, attribs) => {
        if (!attribs.href) return { tagName, attribs }
        const href = internalHref(attribs.href, locale, availability)
        if (!/^\/(?!\/)/.test(href)) return { tagName, attribs }
        // Same-site, so it opens in place like every other internal link.
        const { target: _target, rel: _rel, ...rest } = attribs
        return { tagName, attribs: { ...rest, href } }
      },
      // The page already has its <main> and its H1 (the post title).
      main: 'div',
      h1: (_, attribs) => ({ tagName: 'h2', attribs: { ...attribs, class: `${attribs.class ?? ''} fk-article-title`.trim() } }),
    },
  })
  const styles = [...cleaned.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join('\n')
  const body = cleaned.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
  const tableLabel: Record<Locale, string> = { en: 'Scrollable table', ar: 'جدول قابل للتمرير', de: 'Scrollbare Tabelle', fr: 'Tableau défilant', es: 'Tabla desplazable' }
  const html = (body.match(/<body[^>]*>([\s\S]*)<\/body>/i)?.[1] ?? body).replace(/<\/?html[^>]*>/gi, '')
    .replace(/<table\b[\s\S]*?<\/table>/gi, (table) => `<div class="fk-table-scroll" tabindex="0" role="region" aria-label="${tableLabel[locale]}">${table}</div>`)
  const scoped = logicalCss(styles).replace(/([^{}]+)\{/g, (_, selector: string) =>
    `${selector.replace(/:root\b|\bhtml\b|\bbody\b/g, ':scope').replace(/\bh1\b/g, '.fk-article-title')}{`,
  )
  const css =
    `@layer fk-article-reset{.${ARTICLE_CLASS} *{all:revert}}` +
    `.${ARTICLE_CLASS}{position:relative;overflow:clip;background:var(--card,#fff);color:var(--foreground,#000);overflow-wrap:break-word}.${ARTICLE_CLASS} img{max-width:100%;height:auto}` +
    `@scope (.${ARTICLE_CLASS}){${scoped}}` +
    // The markup's dir attribute wins over a template's `direction`: Arabic
    // articles copied from the English template carried direction:ltr, which
    // put their contents rail on the left (batch 9).
    `.${ARTICLE_CLASS} [dir=rtl]{direction:rtl!important}.${ARTICLE_CLASS} [dir=ltr]{direction:ltr!important}` +
    // The outer html/body tags are stripped. Keep the Arabic template RTL
    // even when an English export omitted dir or left dir=ltr on its shell.
    (locale === 'ar'
      ? `.${ARTICLE_CLASS} :is(.fekra-sa,.sa-layout,.sa-main,.sa-rail){direction:rtl!important;text-align:start!important}` +
        `.${ARTICLE_CLASS} .sa-layout>.sa-rail{order:-1}`
      : '') +
    // An article's own "On this page" links are one line of text tall. A 32px row
    // (above the 24px WCAG 2.5.8 target) replaces the template's item margin;
    // 44px plus that margin spread the contents box out (16 Dec review).
    `.${ARTICLE_CLASS} nav a[href^="#"]{display:inline-flex;align-items:center;min-height:32px;padding-block:4px;line-height:1.35}` +
    `.${ARTICLE_CLASS} nav li:has(>a[href^="#"]){margin-block:0}` +
    `.${ARTICLE_CLASS} .fk-table-scroll{max-width:100%;overflow-x:auto;margin-block:1rem}.${ARTICLE_CLASS} .fk-table-scroll:focus-visible{outline:3px solid var(--ring,#146676);outline-offset:3px}` +
    `.dark .${ARTICLE_CLASS},.dark .${ARTICLE_CLASS} :is(div,section,aside,header,footer,nav,table,thead,tbody,tr,th,td){background-color:var(--card)!important;color:var(--foreground)!important;border-color:var(--border)!important}` +
    `.dark .${ARTICLE_CLASS} :is(p,li,h2,h3,h4,strong,span,summary){color:var(--foreground)!important}.dark .${ARTICLE_CLASS} a{color:var(--primary)!important}.dark .${ARTICLE_CLASS} .sa-cta a{background:var(--primary)!important;color:var(--primary-foreground)!important}.dark .${ARTICLE_CLASS} :is(code,pre){background:var(--background-subtle)!important;color:var(--foreground)!important}`
  return { html, css }
}

export const BLOG_HTML_CLASS = ARTICLE_CLASS
