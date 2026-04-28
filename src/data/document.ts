/**
 * Document Page — Data Interfaces
 * ─────────────────────────────────────────────────────────────────────────────
 * Content is always passed in as data; zero hard-coding in page templates.
 */

/** Metadata displayed in the document header card. */
export interface IDocumentMeta {
  /** Primary heading of the document. */
  title: string
  /** Short summary / abstract shown below the title. */
  summary: string
  /** ISO 8601 date string, e.g. "2025-12-01". */
  lastUpdated: string
}

/**
 * Full document data passed to `initDocumentPage()`.
 * `content` is an already-rendered HTML string (Markdown → HTML),
 * safe to assign to `innerHTML` of the `.markdown-body` container.
 */
export interface IDocumentData {
  meta: IDocumentMeta
  /** Rendered HTML string. Must be sanitized before passing. */
  content: string
}

// ── Sample document (used as a demo / placeholder) ────────────────────────────
export const sampleDocument: IDocumentData = {
  meta: {
    title: 'Document Template',
    summary:
      'This is a demonstration of the Document / README-style page template. ' +
      'Replace this data object with your real content to publish a new document.',
    lastUpdated: new Date().toISOString().slice(0, 10),
  },
  content: `
<h1>Getting Started</h1>
<p>Welcome to the document page template. The table of contents on the right is generated automatically from all <code>&lt;h1&gt;</code>, <code>&lt;h2&gt;</code>, and <code>&lt;h3&gt;</code> headings found in this content block.</p>

<h2>Architecture</h2>
<p>The template follows the project's strict data-UI decoupling principle. You pass in an <code>IDocumentData</code> object and the system handles everything else.</p>

<h3>Data Layer</h3>
<p>Define your document in <code>src/data/document.ts</code> and pass it to <code>initDocumentPage(data)</code>. The function mounts the header, footer, renders the meta card, inserts the HTML content, and initialises the sticky TOC.</p>

<h3>TOC System</h3>
<p>The <code>DocumentTOC</code> class scans all headings, assigns slug IDs, builds a nested list, and wires up an <code>IntersectionObserver</code> to highlight the current section as you scroll.</p>

<blockquote>
  <p><strong>Performance note:</strong> The TOC uses <code>IntersectionObserver</code> instead of a scroll event listener, so it never blocks the main thread.</p>
</blockquote>

<h2>Styling</h2>
<p>All styles live in <code>src/styles/document.css</code> under the <code>.doc-</code> and <code>.markdown-body</code> namespaces. The glass cards reuse the existing <code>glassmorphism.css</code> utility classes.</p>

<h3>Code Blocks</h3>
<pre><code>// Example TypeScript
import { initDocumentPage } from './pages/document.ts'
import { sampleDocument }   from './data/document.ts'

initDocumentPage(sampleDocument)</code></pre>

<h3>Blockquotes &amp; Inline Elements</h3>
<p>Inline <code>code</code> uses a dark chip background. <strong>Bold text</strong> and <em>italic text</em> inherit MiSans weights. Links like <a href="#">this one</a> use the accent colour.</p>

<h2>Responsive Layout</h2>
<p>The sidebar TOC is hidden on viewports narrower than <strong>1024 px</strong> to keep the reading area comfortable on tablets and phones.</p>

<h2>Extending</h2>
<p>To create a new document page:</p>
<ol>
  <li>Duplicate <code>document.html</code> and rename it.</li>
  <li>Create a new data file with your <code>IDocumentData</code> object.</li>
  <li>Import and call <code>initDocumentPage(yourData)</code> in a new entry script.</li>
  <li>Register the new HTML file in <code>vite.config.ts</code>.</li>
</ol>

<h2>License</h2>
<p>Empty.</p>
  `.trim(),
}
