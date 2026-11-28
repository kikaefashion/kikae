/**
 * LEGAL REVIEW REQUIRED.
 *
 * The text in `terms.ts` and `privacy.ts` is copied verbatim from the old
 * Kikae app's static legal pages — never paraphrased and never re-written here.
 * A legal owner must review this copy before release.
 */

export type LegalHeadingLevel = 2 | 3 | 4;

export type LegalBlock =
  | { kind: 'heading'; level: LegalHeadingLevel; text: string }
  | { kind: 'paragraph'; text: string }
  | { kind: 'list'; ordered: boolean; items: string[] };

export interface LegalDocumentData {
  /** The document's h1 title. */
  title: string;
  /** Optional "Last updated" date (absent in the old app's Terms/Privacy). */
  lastUpdated?: string;
  blocks: LegalBlock[];
}
