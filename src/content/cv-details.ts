/**
 * This file is public, so keep notes here to things anyone may read.
 *
 * What xinjun.dev was missing from the CV that came before it. The site adds
 * these once, the next time /admin is opened. Only empty fields are filled and
 * only new titles are added, so nothing edited in /admin is ever replaced.
 */
import { parseData, titleOf, type Content, type Data, type Entry, type Kind } from './schema.ts';

/** Fields to fill in on entries that already exist, by id. */
const fills: { [K in Kind]?: Record<string, Partial<Data<K>>> } = {
  project: {
    'starter-project-3': {
      details:
        '- Built virtual rooms, gift reminders, peer visibility and live festive interactions\n- Kept many visitors in sync in real time, with 3D models rendered in the page through React Three Fiber\n- Next.js server components and the Node.js MongoDB driver on the back end',
    },
    'starter-project-4': {
      when: '2024',
      details:
        '- Fridge list built with RecyclerViews\n- Chat AI that suggests recipes from what is in the fridge\n- Community posts stored in AstraDB\n- One-time passwords sent by SMS',
    },
    'starter-project-6': {
      when: '2025 to 2026',
      details:
        '- Designed and developed a web-based platform for space situational awareness, with a focus on clear UI and UX\n- Built and maintained it on AWS, with automated warnings and real-time data\n- Developed data analysis pipelines that find patterns in satellite behaviour and support forecasting\n- Created automated detection that alerts users to possible collisions and orbital anomalies\n- Built dashboards, search and filters, reports and alerts for operational decisions',
    },
    'starter-project-8': {
      when: '2023',
      details:
        '- Arduino Uno R3 running the motors, sensors and logic\n- Chassis designed in TinkerCAD and 3D printed\n- Acrylic base drawn in AutoCAD and laser cut to hold the electronics',
    },
    'starter-project-10': {
      when: '2019',
      details:
        '- Controller input simulator in C++ on an Arduino Uno R3\n- Modular, adjustable functions, so a sequence can be changed for another game',
    },
  },
  experience: {
    'starter-experience-1': { details: 'School of Electrical and Electronic Engineering.' },
    'starter-experience-4': { when: '2025 to 2026' },
  },
  award: {
    'starter-award-1': {
      details:
        'Built a working website as a team, with live syncing between visitors and interactive 3D models.',
    },
    'starter-award-2': {
      details:
        'Worked in a team to cover the most floor in the least time, and tuned and debugged the Smorphi robot.',
    },
    'starter-award-3': {
      details: 'For academic performance, active CCA participation, leadership and character.',
    },
    'starter-award-4': { details: 'For outstanding academic performance.' },
  },
};

type Extra<K extends Kind> = Partial<Data<K>> & { id: string; draft?: true; note?: string };

const make = <K extends Kind>(kind: K, rows: Extra<K>[]): Entry<K>[] =>
  rows.map(({ id, draft, note = '', ...data }) => ({
    id: `cv-${kind}-${id}`,
    kind,
    published: !draft,
    note,
    data: parseData(kind, data).data,
  }));

const extras: Entry[] = [
  ...make('project', [
    {
      id: 'solar-tracker',
      title: 'Solar tracker',
      category: 'Embedded',
      tagline: 'A solar panel that follows the sun, run by an STM32',
      when: '2024',
      story:
        'Two light sensors work out where the sun is, and servo motors tilt the panel to face it.\n\n- Multithreading on the STM32F103RB, so the panel can be monitored while it tracks\n- Custom circuit boards: a 7-segment display for the panel angle, and connector boards that make parts quick to swap and faults quick to find\n- Interrupts instead of constant checking, to use less power when idle\n- Housing made from 3D printed parts and laser cut acrylic',
      stack: ['STM32', 'C++', 'PCB design', '3D printing', 'Laser cutting'],
      note: 'From your old CV. Say which parts you built. If this is the same project as the MAPP-ASS draft, delete that draft.',
    },
    {
      id: 'library-system',
      title: 'Raspberry Pi library system',
      category: 'Embedded',
      tagline: 'Reserve a book online, then scan your ID and a Raspberry Pi hands it over',
      when: '2024',
      story:
        'A website handles accounts, logins and reservations. Each reservation updates the database on the server, and the Raspberry Pi reads it when someone scans their ID.\n\n- Checks for unpaid fines before dispensing a book, and takes payment by RFID library card\n- Account security tested with John the Ripper on Kali Linux\n- Packaged with Docker and published to Docker Hub, ready to deploy on Kubernetes',
      stack: ['Raspberry Pi', 'RFID', 'Docker', 'Kubernetes'],
      note: 'From your old CV. Say whether this was a team project and which parts you built.',
    },
    {
      id: 'assembly',
      title: 'Snake and other x86 assembly programs',
      category: 'Systems',
      tagline: 'Small programs written as close to the hardware as I could get',
      when: '2024',
      story:
        'I learnt x86 assembly by building with it.\n\n- Snake, using direct memory access and interrupt handling\n- A keystroke logger that records keyboard input in real time\n- A program that mirrors text as you type it',
      stack: ['x86 Assembly'],
    },
    {
      id: 'unreal-map',
      title: 'Unreal Engine game map',
      category: 'Game',
      tagline: 'A large game map designed for exploring and telling a story',
      when: '2024',
      role: 'Team project',
      story:
        'We split a large map between us and shared assets in Unreal Engine.\n\n- Terrain sculpting, asset placement, lighting and performance tuning\n- Structured so that gameplay code could be added later',
      stack: ['Unreal Engine'],
      note: 'From your old CV. Add a screenshot and say which part of the map is yours.',
    },
  ]),
  ...make('experience', [
    {
      id: 'aem',
      title: 'Advanced Elective Module, Robotics with IoT Made Easy',
      group: 'Education',
      place: 'Singapore Polytechnic',
      when: '6 to 9 Jun 2022',
      body: '- Programmed and controlled a robotic arm with RobotStudio\n- Worked in a team to connect robots with IoT ideas',
      cvOnly: true,
    },
    {
      id: 'primary-school',
      title: 'Primary school',
      group: 'Education',
      when: '2012 to 2018',
      cvOnly: true,
      draft: true,
      note: 'Your old CV named your primary school. Recruiters do not need it, and it is a common security question. Fill it in and publish only if you want it public.',
    },
  ]),
  ...make('award', [
    {
      id: 'dsta-scholar',
      title: 'DSTA Polytechnic Engineering Scholarship',
      details: 'For all-round achievement and interest in defence science and technology',
      featured: true,
      note: 'From your old CV, but not in the awards list you sent later. Check the name and add the date.',
    },
  ]),
  ...make('skill', [
    { id: 'assembly', name: 'x86 Assembly', group: 'Languages', proof: 'Snake and other small programs' },
    {
      id: 'java',
      name: 'Java',
      group: 'Languages',
      proof: 'Object-oriented development',
      note: 'Name a project that shows it.',
    },
    {
      id: 'sql',
      name: 'SQL',
      group: 'Languages',
      proof: 'Querying and managing databases, in MySQL and SQLite',
    },
    {
      id: 'mongodb',
      name: 'MongoDB and AstraDB',
      group: 'Web',
      proof: 'Ornamental on MongoDB, and community posts in Gourmet on AstraDB',
    },
    { id: 'aws', name: 'AWS', group: 'Systems', proof: 'The space situational awareness platform' },
    { id: 'docker', name: 'Docker', group: 'Systems', proof: 'Packaging the Raspberry Pi library system' },
    {
      id: 'microcontrollers',
      name: 'Microcontrollers (Arduino, ESP32, STM32)',
      group: 'Embedded',
      proof: 'Solar tracker on an STM32, and the Arduino builds',
      note: 'Your old CV lists an ESP32 and an Arduino Pro Micro. Name what you built with them.',
    },
    {
      id: 'single-board',
      name: 'Single-board computers (Raspberry Pi, Odroid)',
      group: 'Embedded',
      proof: 'Raspberry Pi library system',
      note: 'Your old CV lists an Odroid H4. Say what it runs.',
    },
    {
      id: 'pcb',
      name: 'PCB design',
      group: 'Embedded',
      proof: 'Display and connector boards for the solar tracker',
    },
    {
      id: 'cad',
      name: 'TinkerCAD and AutoCAD',
      group: 'Embedded',
      proof: 'Body and base of the solar panel cleaning car',
    },
    { id: 'unreal', name: 'Unreal Engine', group: 'Games', proof: 'A large game map, built as a team' },
    {
      id: 'teamwork',
      name: 'Working in a team',
      group: 'People',
      proof: 'Two first places, at BuildingBloCS and RoboRoarZ',
    },
    {
      id: 'soft-skills',
      name: 'Creative and adaptive',
      group: 'People',
      proof: 'DRAFT: a time you showed it',
      draft: true,
      note: 'From your old CV. Without an example these say little, so add one or delete this.',
    },
  ]),
];

/** Entries that change or get added when the details above are applied to this content. */
export function missingDetails(content: Content): { filled: Entry[]; added: Entry[] } {
  const filled: Entry[] = [];
  for (const [kind, byId] of Object.entries(fills)) {
    for (const entry of content[kind as Kind] as Entry[]) {
      const data = entry.data as Record<string, unknown>;
      const empty = Object.entries(byId[entry.id] ?? {}).filter(([name]) => !data[name]);
      if (empty.length) filled.push({ ...entry, data: { ...data, ...Object.fromEntries(empty) } } as Entry);
    }
  }

  const sameTitle = (a: Entry, b: Entry) => titleOf(a).toLowerCase() === titleOf(b).toLowerCase();
  const added = extras.filter(
    (extra) =>
      !(content[extra.kind] as Entry[]).some((entry) => entry.id === extra.id || sameTitle(entry, extra)),
  );
  return { filled, added };
}

export function withCvDetails(content: Content): Content {
  const { filled, added } = missingDetails(content);
  const merge = (entries: Entry[], kind: string) => [
    ...entries.map((entry) => filled.find((other) => other.id === entry.id) ?? entry),
    ...added.filter((entry) => entry.kind === kind),
  ];
  return Object.fromEntries(
    Object.entries(content).map(([kind, entries]) => [kind, merge(entries, kind)]),
  ) as unknown as Content;
}
