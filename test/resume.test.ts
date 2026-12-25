import { PDFDocument } from 'pdf-lib';
import { expect, it } from 'vitest';
import { starter } from '../src/content/starter.ts';
import { buildResume } from '../src/resume/pdf.ts';

it('builds a short PDF from the starter content', async () => {
  const pdf = await PDFDocument.load(await buildResume(starter));
  expect(pdf.getTitle()).toContain('Cheng Xin Jun');
  expect(pdf.getPageCount()).toBeLessThanOrEqual(3);
});

it('copes with characters the PDF font does not have', async () => {
  const content = structuredClone(starter);
  content.profile[0]!.data.name = 'Xin Jun 新 🛹';
  await expect(buildResume(content)).resolves.toBeInstanceOf(Uint8Array);
});
