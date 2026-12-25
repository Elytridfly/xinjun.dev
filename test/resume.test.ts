import { PDFDocument } from 'pdf-lib';
import { expect, it } from 'vitest';
import { starter } from '../src/content/starter.ts';
import { publishedOnly } from '../src/worker/content-store.ts';
import { buildDocument } from '../src/resume/pdf.ts';

it('builds a short résumé and a longer CV from the starter content', async () => {
  const resume = await PDFDocument.load(await buildDocument('resume', publishedOnly(starter)));
  const cv = await PDFDocument.load(await buildDocument('cv', publishedOnly(starter)));
  expect(cv.getTitle()).toBe('Cheng Xin Jun, CV');
  expect(resume.getPageCount()).toBeLessThanOrEqual(2);
  expect(cv.getPageCount()).toBeGreaterThan(resume.getPageCount());
});

it('copes with characters the PDF font does not have', async () => {
  const content = structuredClone(starter);
  content.profile[0]!.data.name = 'Xin Jun 新 🛹';
  await expect(buildDocument('cv', content)).resolves.toBeInstanceOf(Uint8Array);
});
