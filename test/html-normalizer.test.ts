import { expect, it } from 'vitest';
import { normalizeHtml as normalize } from '../src/core/html-normalizer.js';

it.each([
  ['\n <P>\tTide   turns\n </p>\n', '<p>Tide turns</p>'],
  ['<a TITLE="x > y" HrEf="?x=1&amp;y=2">A</a>', '<a href="?x=1&amp;y=2" title="x &gt; y">A</a>'],
  ['<INPUT type=checkbox CHECKED=checked disabled="">', '<input checked disabled type="checkbox">'],
  ['<br />\ntext<hr/>', '<br>text<hr>'],
  ['<p>1</p> \n <p>2</p>', '<p>1</p><p>2</p>'],
  ['<i>1</i> \n <i>2</i> ', '<i>1</i> <i>2</i> '],
  ['&forall;&#x26;&#62;&lt;&quot;', '∀&amp;&gt;&lt;&quot;'],
  ['<p>a&nbsp; b</p>', '<p>a\u00a0 b</p>'],
  ['<pre> \n<code>\tx  y\n</code> \n</pre>', '<pre> \n<code>\tx  y\n</code> \n</pre>'],
  ['<code>\t x  y \n</code> <textarea> a\n  b </textarea>', '<code>\t x  y \n</code><textarea> a\n  b </textarea>'],
  ['<script>a && b</script>', '<script>a && b</script>'],
  ['<pre>a\r\n &amp; b</pre>', '<pre>a\r\n &amp; b</pre>'],
  ['<tr><td>a</td></tr>', '<tr><td>a</td></tr>'],
  ['<!DOCTYPE html><!--x > y--><?ok?><![CDATA[<tag>]]>', '<!DOCTYPE html><!--x > y--><?ok?><![CDATA[<tag>]]>'],
  ['<div data-value="false" aria-hidden="false"></div>', '<div aria-hidden="false" data-value="false"></div>']
])('normalizes %j', (input, expected) => {
  expect(normalize(input)).toBe(expected);
  expect(normalize(expected)).toBe(expected);
});
it('distinguishes meaningful inline whitespace, raw code and non-boolean values', () => {
  for (const [a, b] of [['a <b>b</b>', 'a<b>b</b>'], ['<pre>a\nb</pre>', '<pre>a b</pre>'],
    ['<code>a  b</code>', '<code>a b</code>'], ['<ol start="1">', '<ol start="2">'],
    ['<script>a  b</script>', '<script>a b</script>']]) expect(normalize(a)).not.toBe(normalize(b));
});
