// Minimal HTML-to-text extraction — no dependency needed for a fetch-then-parse
// pipeline that hands plain text to an LLM. Not a full HTML parser: strips
// script/style blocks, tags, and collapses whitespace/entities well enough
// for prose extraction.
export function htmlToText(html: string, maxLength = 15000): string {
  const withoutScripts = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');

  const withoutTags = withoutScripts.replace(/<[^>]+>/g, ' ');

  const decoded = withoutTags
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");

  const collapsed = decoded.replace(/\s+/g, ' ').trim();

  return collapsed.slice(0, maxLength);
}
