/** The PDFs visitors can download. Both are built from the published content. */
export const DOCUMENTS = {
  resume: { path: '/resume.pdf', download: 'Cheng-Xin-Jun-Resume.pdf' },
  cv: { path: '/cv.pdf', download: 'Cheng-Xin-Jun-CV.pdf' },
} as const;

export type DocumentName = keyof typeof DOCUMENTS;
export const DOCUMENT_NAMES = Object.keys(DOCUMENTS) as DocumentName[];
export const isDocument = (value: string): value is DocumentName => Object.hasOwn(DOCUMENTS, value);
