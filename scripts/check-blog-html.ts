import assert from 'node:assert/strict'
import { blogHtmlDocument, blogHtmlInline, cleanBlogHtml, htmlReadingMinutes, internalHref } from '../src/lib/blog-html'

const source = '<!doctype html><html lang="ar" dir="rtl"><head><style>body{color:navy}.card{display:grid}@media(max-width:500px){.card{display:block}}</style></head><body style="background:#fafafa"><h2 id="intro">Hello</h2><img src="https://example.com/photo.jpg" alt="Photo"><p style="color:red">Article</p></body></html>'
const document = blogHtmlDocument(source)
assert.ok(document.includes('lang="ar" dir="rtl"'))
assert.ok(document.includes('body style="background:#fafafa"'))
assert.ok(document.includes('@media(max-width:500px)'))
assert.ok(document.indexOf('Content-Security-Policy') < document.indexOf('<style>body'))
assert.ok(document.includes('style="color:red"'))
assert.ok(document.includes('https://example.com/photo.jpg'))

const hostile = cleanBlogHtml('<script>alert(1)</script><img src="x" onerror="alert(1)"><a href="javascript:alert(1)">Link</a><iframe src="/admin"></iframe><form action="/cms-api/posts"><input></form><meta http-equiv="refresh" content="0;url=/admin"><base href="https://example.com">')
assert.doesNotMatch(hostile, /<script|onerror|javascript:|<iframe|<form|<input|<meta|<base/)
assert.match(blogHtmlDocument('<h2>Fragment</h2>'), /<body><h2>Fragment<\/h2><\/body>/)
assert.equal(htmlReadingMinutes(`<style>${'hidden '.repeat(500)}</style><script>${'hidden '.repeat(500)}</script><p>${'word '.repeat(440)}</p>`), 2)

const availability = { '/blog/english-only': ['en' as const] }
for (const [href, expected] of [
  ['/blog/x', '/de/blog/x'], ['/services/x?a=1#b', '/de/services/x?a=1#b'], ['/contact', '/de/contact'], ['/', '/de'],
  ['https://fekra-egy.com/contact-us/', '/de/contact'], ['/blog/english-only', '/blog/english-only'],
  ['/ar/blog/x', '/ar/blog/x'], ['/files/a.pdf', '/files/a.pdf'], ['#intro', '#intro'],
  ['//example.com/blog/x', '//example.com/blog/x'], ['https://example.com/blog/x', 'https://example.com/blog/x'], ['mailto:a@b.co', 'mailto:a@b.co'],
] as const) assert.equal(internalHref(href, 'de', availability), expected)
assert.equal(internalHref('/blog/x', 'en'), '/blog/x')
const inline = blogHtmlInline('<a href="/blog/x">in</a><a href="//example.com">out</a>', 'ar').html
assert.match(inline, /<a href="\/ar\/blog\/x">in/)
assert.match(inline, /<a href="\/\/example.com" target="_blank" rel="noopener noreferrer">out/)
console.log('HTML preservation, document policy, script removal, fragments, and reading time passed.')
