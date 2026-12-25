/**
 * The content model. This one definition drives the admin forms, the validation
 * and the types the pages use. To add a field, add a line here and then use it
 * in the page that should show it.
 */

type FieldType = 'text' | 'longtext' | 'list' | 'url' | 'select' | 'file' | 'boolean';

interface FieldSpec {
  type: FieldType;
  label: string;
  help?: string;
  required?: boolean;
  options?: readonly string[];
}

interface KindSpec {
  /** Singular name, used on buttons. */
  label: string;
  plural: string;
  /** Where the entries show up on the site. */
  page: string;
  /** Exactly one entry exists, and it can't be deleted. */
  single?: boolean;
  /** The field used as the entry's name in lists. */
  titleField: string;
  fields: Record<string, FieldSpec>;
}

const DETAILS = {
  type: 'longtext',
  label: 'Extra detail for the CV',
  help: 'Only the CV shows this. The site and the résumé stay short.',
} as const;

const defineKinds = <const T extends Record<string, KindSpec>>(kinds: T) => kinds;

export const KINDS = defineKinds({
  profile: {
    label: 'Profile',
    plural: 'Profile',
    page: '/about',
    single: true,
    titleField: 'name',
    fields: {
      name: { type: 'text', label: 'Name', required: true },
      headline: { type: 'text', label: 'Headline', required: true, help: 'One line under your name.' },
      intro: { type: 'longtext', label: 'Short introduction', help: 'Home page and the top of the résumé.' },
      about: { type: 'longtext', label: 'About me', help: 'About page and the top of the CV.' },
      status: {
        type: 'text',
        label: 'Availability',
        help: 'For example: Open to internships from May 2027. Leave empty to hide it.',
      },
      email: { type: 'text', label: 'Email' },
      github: { type: 'url', label: 'GitHub link' },
      linkedin: { type: 'url', label: 'LinkedIn link' },
      photo: { type: 'file', label: 'Photo' },
    },
  },
  project: {
    label: 'Project',
    plural: 'Projects',
    page: '/projects',
    titleField: 'title',
    fields: {
      title: { type: 'text', label: 'Title', required: true },
      category: {
        type: 'select',
        label: 'Type',
        required: true,
        options: ['Web', 'Mobile', 'Machine learning', 'Embedded', 'Game', 'Systems'],
      },
      tagline: { type: 'text', label: 'One-line summary', required: true },
      when: { type: 'text', label: 'When', help: 'For example: Jul 2025' },
      role: { type: 'text', label: 'Your part', help: 'What you built yourself. Interviewers will ask.' },
      story: { type: 'longtext', label: 'The story', help: 'The problem, what you did, what you learnt.' },
      details: DETAILS,
      stack: { type: 'list', label: 'Built with', help: 'Separate with commas.' },
      repo: { type: 'url', label: 'Code link' },
      live: { type: 'url', label: 'Live link' },
      image: { type: 'file', label: 'Picture' },
      featured: { type: 'boolean', label: 'Show on the home page and in the résumé' },
    },
  },
  experience: {
    label: 'Experience',
    plural: 'Experiences',
    page: '/experience',
    titleField: 'title',
    fields: {
      title: { type: 'text', label: 'Title', required: true },
      group: {
        type: 'select',
        label: 'Section',
        required: true,
        options: ['Education', 'Work', 'Leadership', 'Volunteering'],
      },
      place: { type: 'text', label: 'Where' },
      when: { type: 'text', label: 'When', help: 'For example: Mar 2021 to Feb 2022' },
      body: { type: 'longtext', label: 'Details', help: 'Start a line with "- " for a bullet point.' },
      details: DETAILS,
      cvOnly: { type: 'boolean', label: 'Leave out of the short résumé' },
    },
  },
  award: {
    label: 'Award',
    plural: 'Awards',
    page: '/experience#awards',
    titleField: 'title',
    fields: {
      title: { type: 'text', label: 'Award', required: true },
      when: { type: 'text', label: 'Date', help: 'For example: 24 Dec 2024' },
      remarks: { type: 'text', label: 'Remarks' },
      details: DETAILS,
      certificate: { type: 'file', label: 'Certificate' },
      featured: { type: 'boolean', label: 'Show on the home page and in the résumé' },
    },
  },
  skill: {
    label: 'Skill',
    plural: 'Skills',
    page: '/skills',
    titleField: 'name',
    fields: {
      name: { type: 'text', label: 'Skill', required: true },
      group: {
        type: 'select',
        label: 'Group',
        required: true,
        options: ['Languages', 'Web', 'Machine learning', 'Embedded', 'Systems', 'Games', 'People'],
      },
      proof: { type: 'text', label: 'Where you used it', required: true },
    },
  },
  milestone: {
    label: 'Milestone',
    plural: 'Roadmap',
    page: '/roadmap',
    titleField: 'title',
    fields: {
      title: { type: 'text', label: 'Milestone', required: true },
      when: { type: 'text', label: 'When', required: true },
      state: { type: 'select', label: 'Status', required: true, options: ['Done', 'Now', 'Next'] },
      body: { type: 'longtext', label: 'Details' },
    },
  },
  sidequest: {
    label: 'Sidequest',
    plural: 'Sidequests',
    page: '/sidequests',
    titleField: 'title',
    fields: {
      title: { type: 'text', label: 'Hobby', required: true },
      tagline: { type: 'text', label: 'One line', required: true },
      body: { type: 'longtext', label: 'More about it' },
      image: { type: 'file', label: 'Picture' },
    },
  },
});

export type Kind = keyof typeof KINDS;
export const KIND_NAMES = Object.keys(KINDS) as Kind[];
export const isKind = (value: string): value is Kind => Object.hasOwn(KINDS, value);

type ValueOf<F> = F extends { type: 'boolean' }
  ? boolean
  : F extends { type: 'list' }
    ? string[]
    : F extends { type: 'select'; options: readonly (infer O)[] }
      ? O
      : string;

export type Data<K extends Kind> = {
  -readonly [F in keyof (typeof KINDS)[K]['fields']]: ValueOf<(typeof KINDS)[K]['fields'][F]>;
};

export interface Entry<K extends Kind = Kind> {
  id: string;
  kind: K;
  published: boolean;
  /** A private reminder, shown only in the admin. */
  note: string;
  data: Data<K>;
}

export type Content = { [K in Kind]: Entry<K>[] };

export const fieldsOf = (kind: Kind): [string, FieldSpec][] => Object.entries(KINDS[kind].fields);

export const titleOf = (entry: Entry): string =>
  String((entry.data as Record<string, unknown>)[KINDS[entry.kind].titleField] ?? '');

const MAX_LENGTH: Partial<Record<FieldType, number>> = { text: 300, url: 500, longtext: 10_000 };
const FILE_ID = /^[0-9a-f-]{36}$/;

const isWebUrl = (value: string) => {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};

/**
 * Turns raw values (from a form or from the database) into complete, typed data.
 * Missing fields become empty values, so adding a field never breaks old rows.
 */
export function parseData<K extends Kind>(
  kind: K,
  raw: Record<string, unknown>,
): { data: Data<K>; errors: Record<string, string> } {
  const data: Record<string, unknown> = {};
  const errors: Record<string, string> = {};

  for (const [name, field] of fieldsOf(kind)) {
    const value = raw[name];

    if (field.type === 'boolean') {
      data[name] = value === true || value === 'on';
      continue;
    }
    if (field.type === 'list') {
      const items = Array.isArray(value) ? value : String(value ?? '').split(',');
      data[name] = items.map((item) => String(item).trim()).filter(Boolean);
      continue;
    }

    const text = String(value ?? '')
      .replace(/\r\n/g, '\n')
      .trim();
    data[name] = text;

    if (!text) {
      if (field.required) errors[name] = `${field.label} is empty. Fill it in to save.`;
    } else if (text.length > (MAX_LENGTH[field.type] ?? Infinity)) {
      errors[name] = `${field.label} is too long. Keep it under ${MAX_LENGTH[field.type]} characters.`;
    } else if (field.type === 'url' && !isWebUrl(text)) {
      errors[name] = `${field.label} must be a full address that starts with https://`;
    } else if (field.type === 'select' && !field.options?.includes(text)) {
      errors[name] = `Choose one of the options for ${field.label}.`;
    } else if (field.type === 'file' && !FILE_ID.test(text)) {
      errors[name] = `${field.label} isn't a file from your library. Pick it again.`;
    }
  }

  return { data: data as Data<K>, errors };
}
