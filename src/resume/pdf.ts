/**
 * The short résumé and the full CV, built from the same content as the site.
 * Runs in the admin's browser and in the build. It uses real text and standard fonts, so
 * applicant tracking systems can read it.
 */
import { PDFDocument, PDFName, PDFString, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { KINDS, type Content } from '../content/schema.ts';
import type { DocumentName } from './documents.ts';

const PAGE = { width: 595.28, height: 841.89 };
const MARGIN = 44;
const WIDTH = PAGE.width - MARGIN * 2;
const INK = rgb(0.06, 0.16, 0.2);
const SOFT = rgb(0.32, 0.41, 0.45);
const SEA = rgb(0.03, 0.42, 0.46);

/** Standard PDF fonts only cover Western characters. Swap or drop the rest. */
function printable(text: string): string {
  return text
    .replace(/[\u2192\u2794]/g, 'to')
    .replace(/[\u00a0\u2002-\u200a]/g, ' ')
    .replace(/[^\n\x20-\x7e\u00a1-\u00ff\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026\u20ac]/g, '');
}

interface TextStyle {
  size?: number;
  bold?: boolean;
  color?: ReturnType<typeof rgb>;
  indent?: number;
  gap?: number;
}

class Writer {
  private page!: PDFPage;
  private y = 0;
  private doc: PDFDocument;
  private regular: PDFFont;
  private strong: PDFFont;

  constructor(doc: PDFDocument, regular: PDFFont, strong: PDFFont) {
    this.doc = doc;
    this.regular = regular;
    this.strong = strong;
    this.newPage();
  }

  private newPage() {
    this.page = this.doc.addPage([PAGE.width, PAGE.height]);
    this.y = PAGE.height - MARGIN;
  }

  /** Starts a new page unless this much height is left. */
  reserve(height: number) {
    if (this.y - height < MARGIN) this.newPage();
  }

  space(height: number) {
    this.y -= height;
  }

  private wrap(text: string, font: PDFFont, size: number, width: number): string[] {
    const lines: string[] = [];
    let line = '';
    for (const word of text.split(/\s+/).filter(Boolean)) {
      const longer = line ? `${line} ${word}` : word;
      if (line && font.widthOfTextAtSize(longer, size) > width) {
        lines.push(line);
        line = word;
      } else {
        line = longer;
      }
    }
    return line ? [...lines, line] : lines;
  }

  text(raw: string, { size = 9.5, bold = false, color = INK, indent = 0, gap = 2 }: TextStyle = {}) {
    const font = bold ? this.strong : this.regular;
    const height = size * 1.38;
    for (const line of this.wrap(printable(raw), font, size, WIDTH - indent)) {
      this.reserve(height);
      this.y -= height;
      this.page.drawText(line, { x: MARGIN + indent, y: this.y + size * 0.3, size, font, color });
    }
    this.y -= gap;
  }

  /** A bold title with a quiet detail, such as a date, on the right. */
  titled(title: string, detail: string) {
    const [name, side] = [printable(title), printable(detail)];
    const size = 10.5;
    const sideWidth = this.regular.widthOfTextAtSize(side, 9);
    this.reserve(40);
    const [first = '', ...rest] = this.wrap(name, this.strong, size, WIDTH - sideWidth - 12);
    this.y -= size * 1.4;
    this.page.drawText(first, { x: MARGIN, y: this.y + 3, size, font: this.strong, color: INK });
    this.page.drawText(side, {
      x: MARGIN + WIDTH - sideWidth,
      y: this.y + 3,
      size: 9,
      font: this.regular,
      color: SOFT,
    });
    if (rest.length) this.text(rest.join(' '), { size, bold: true, gap: 0 });
  }

  heading(title: string) {
    this.reserve(80);
    this.space(12);
    this.text(title, { size: 12.5, bold: true, color: SEA, gap: 0 });
    this.page.drawLine({
      start: { x: MARGIN, y: this.y },
      end: { x: MARGIN + WIDTH, y: this.y },
      thickness: 0.8,
      color: SEA,
    });
    this.space(5);
  }

  /** Paragraphs and "- " bullets, like the site. */
  prose(text: string) {
    for (const line of text.split('\n').filter((l) => l.trim())) {
      if (line.startsWith('- ')) {
        const before = this.page;
        const top = this.y;
        this.text(line.slice(2), { indent: 12, gap: 1 });
        const y = this.page === before ? top : PAGE.height - MARGIN;
        this.page.drawText('\u2022', {
          x: MARGIN + 2,
          y: y - 9.5 * 1.08,
          size: 9.5,
          font: this.regular,
          color: SEA,
        });
      } else {
        this.text(line, { gap: 2 });
      }
    }
  }

  /** The same quiet line at the foot of every page, ending in the page number. */
  footer(text: string) {
    const size = 8;
    const pages = this.doc.getPages();
    pages.forEach((page, index) => {
      const line = printable(`${text}, page ${index + 1} of ${pages.length}`);
      const x = PAGE.width - MARGIN - this.regular.widthOfTextAtSize(line, size);
      page.drawText(line, { x, y: MARGIN / 2, size, font: this.regular, color: SOFT });
    });
  }

  /** Clickable pieces of text on one line. */
  links(items: { label: string; url: string }[]) {
    const size = 9.5;
    let x = MARGIN;
    this.reserve(size * 3);
    this.y -= size * 1.5;
    for (const { label, url } of items) {
      const text = printable(label);
      const width = this.regular.widthOfTextAtSize(text, size);
      if (x + width > MARGIN + WIDTH) {
        x = MARGIN;
        this.y -= size * 1.5;
      }
      this.page.drawText(text, { x, y: this.y + 3, size, font: this.regular, color: SEA });
      const annotation = this.doc.context.register(
        this.doc.context.obj({
          Type: 'Annot',
          Subtype: 'Link',
          Rect: [x, this.y, x + width, this.y + size + 3],
          Border: [0, 0, 0],
          A: { Type: 'Action', S: 'URI', URI: PDFString.of(url) },
        }),
      );
      this.page.node.addAnnot(annotation);
      x += width + 16;
    }
    this.space(4);
  }
}

const bare = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
const absolute = 'https://xinjun.dev';

/** The bullets if there are any, or else the first paragraph. The site has the full story. */
const shortStory = (story: string) => {
  const lines = story.split('\n').filter((line) => line.trim());
  const bullets = lines.filter((line) => line.startsWith('- '));
  return bullets.length ? bullets.join('\n') : (lines[0] ?? '');
};

export async function buildDocument(name: DocumentName, content: Content): Promise<Uint8Array> {
  const full = name === 'cv';
  const doc = await PDFDocument.create();
  const writer = new Writer(
    doc,
    await doc.embedFont(StandardFonts.Helvetica),
    await doc.embedFont(StandardFonts.HelveticaBold),
  );
  const profile = content.profile[0]?.data;
  if (!profile) throw new Error('Add a profile before building the PDF.');

  doc.setTitle(`${profile.name}, ${full ? 'CV' : 'résumé'}`);
  doc.setAuthor(profile.name);
  doc.catalog.set(PDFName.of('Lang'), PDFString.of('en'));

  writer.text(profile.name, { size: 24, bold: true, gap: 0 });
  writer.text(profile.headline, { size: 11, color: SOFT, gap: 2 });
  writer.links([
    ...(profile.email ? [{ label: profile.email, url: `mailto:${profile.email}` }] : []),
    { label: bare(absolute), url: absolute },
    ...[profile.github, profile.linkedin].filter(Boolean).map((url) => ({ label: bare(url), url })),
  ]);
  if (profile.status) writer.text(profile.status, { bold: true });
  writer.space(4);
  writer.prose((full && profile.about) || profile.intro);

  const section = <T>(title: string, items: T[], draw: (item: T) => void) => {
    if (!items.length) return;
    writer.heading(title);
    items.forEach(draw);
  };

  const experience = (group: string) =>
    content.experience.filter(({ data }) => data.group === group && (full || !data.cvOnly));
  const drawExperience = ({ data }: Content['experience'][number]) => {
    writer.titled([data.title, data.place].filter(Boolean).join(', '), data.when);
    writer.prose(data.body);
    if (full) writer.prose(data.details);
    writer.space(4);
  };

  section('Education', experience('Education'), drawExperience);
  section('Work', experience('Work'), drawExperience);

  section(
    'Projects',
    content.project.filter((entry) => full || entry.data.featured),
    ({ data }) => {
      writer.titled(
        data.title,
        [data.role.length < 30 ? data.role : '', data.when].filter(Boolean).join(', '),
      );
      writer.text(data.tagline, { color: SOFT });
      if (data.role.length >= 30) writer.text(`My part: ${data.role}`);
      writer.prose(full ? data.story : shortStory(data.story));
      if (full) writer.prose(data.details);
      if (data.stack.length) writer.text(`Built with ${data.stack.join(', ')}`, { color: SOFT });
      const links = [data.live, data.repo].filter(Boolean).map((url) => ({ label: bare(url), url }));
      if (links.length) writer.links(links);
      writer.space(5);
    },
  );

  const skillGroups = KINDS.skill.fields.group.options
    .map((group) => ({ group, skills: content.skill.filter((entry) => entry.data.group === group) }))
    .filter(({ skills }) => skills.length);
  section('Skills', skillGroups, ({ group, skills }) => {
    if (full) {
      writer.titled(group, '');
      writer.prose(skills.map(({ data }) => `- ${data.name}: ${data.proof}`).join('\n'));
      writer.space(4);
    } else {
      writer.text(`${group}: ${skills.map((skill) => skill.data.name).join(', ')}`);
    }
  });

  section(
    'Awards',
    content.award.filter((entry) => full || entry.data.featured),
    ({ data }) => {
      writer.titled(data.remarks ? `${data.title} (${data.remarks})` : data.title, data.when);
      if (full && data.details) writer.text(data.details, { gap: 4 });
    },
  );

  section('Leadership', experience('Leadership'), drawExperience);
  section('Volunteering', experience('Volunteering'), drawExperience);

  if (full) {
    section('Interests', content.sidequest, ({ data }) => writer.prose(`- ${data.title}: ${data.tagline}`));
    const updated = new Date().toLocaleDateString('en-SG', { month: 'long', year: 'numeric' });
    writer.footer(`${profile.name}, updated ${updated}`);
  }

  return doc.save();
}
