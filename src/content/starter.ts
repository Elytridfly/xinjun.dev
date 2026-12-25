/**
 * This file is public, so keep notes here to things anyone may read.
 *
 * The content the site starts with. It is copied into the database the first
 * time /admin is opened. After that, edit in /admin: changes here do nothing.
 *
 * Anything that isn't confirmed is a draft with a note, so it never shows publicly.
 */
import { withCvDetails } from './cv-details.ts';
import { parseData, type Content, type Data, type Entry, type Kind } from './schema.ts';

type Draftable<K extends Kind> = Partial<Data<K>> & { draft?: true; note?: string };

const make = <K extends Kind>(kind: K, rows: Draftable<K>[]): Entry<K>[] =>
  rows.map(({ draft, note = '', ...data }, index) => ({
    id: `starter-${kind}-${index + 1}`,
    kind,
    published: !draft,
    note,
    data: parseData(kind, data).data,
  }));

const base: Content = {
  profile: make('profile', [
    {
      name: 'Cheng Xin Jun',
      headline: 'Computer engineer who builds across hardware, software and whatever is in between',
      intro:
        'I like building the whole range: microcontrollers that move things, a vision model trained from scratch, a game about chromosomes, and web apps people can open and play with.',
      about:
        "I'm Xin Jun, a curious tinkerer with a deep interest in all things computers. I graduated from Singapore Polytechnic in 2026 with a Diploma with Merit in Computer Engineering. I'm serving my National Service with the Singapore Police Force now, and plan to continue Computer Engineering at NUS after that.\n\nI like problems that make me learn something new to solve them, which is why my projects jump between microcontrollers, machine learning, servers and the web.\n\nAway from the keyboard I skateboard, scuba dive and play games. I'm also a percussionist: I led the percussion section of my school's concert band and went on to be president of the Chinese Orchestra.",
      email: 'chengxinjun759@gmail.com',
      status: 'Serving National Service now. Computer Engineering at NUS next.',
      github: 'https://github.com/Elytridfly',
      linkedin: 'https://www.linkedin.com/in/xinjuncheng/',
      note: 'Add a photo. Say in Availability if you are open to anything during National Service.',
    },
  ]),

  project: make('project', [
    {
      title: 'Pasta-La-Vision',
      category: 'Machine learning',
      tagline: 'A vision model, built and trained from scratch, that tells penne from fusilli',
      when: 'Jul 2025',
      role: 'Team of two',
      story:
        "The first version learnt from more than 60,000 images we collected ourselves: photos, video frames and edited copies. It failed. Too many of them were near duplicates, so the model memorised instead of learning.\n\nWe retook the photos, cut the set to about 10,000, and worked through 25 versions, each taking up to 20 hours to train. Transfer learning with InceptionV3 and ResNet18 gave us something to measure against. We kept our own network because it was lighter and we controlled every layer.\n\n- Beat InceptionV3 and ResNet18 on both accuracy and speed\n- Parallel 1×1, 3×3 and 5×5 filters, inspired by Inception, so it sees fine ridges and overall shape together\n- A custom loss function that penalises the model extra for its worst habit, mixing up penne and fusilli\n- An 'unknown' class, so it can say when something isn't pasta\n- A React and Flask site that classifies uploads and webcam frames, with a chatbot that answers questions about the model",
      stack: ['Python', 'TensorFlow', 'Keras', 'PyTorch', 'Flask', 'React'],
      featured: true,
      note: 'Say which parts you built, and add a code link once the repo is ready to share. Add an accuracy figure once you know that no related images were in both the training and test sets.',
    },
    {
      title: 'Dr. Chrome',
      category: 'Game',
      tagline: 'A lab game where you sort chromosomes to diagnose patients',
      when: 'Jul 2026',
      role: 'Solo project',
      story:
        'My first full game in Godot. You run a genetics lab: draw a blood sample, analyse it, then match up the chromosomes that spill out and write the report.\n\nEach patient hides something different. One has an extra chromosome 21, and the last case is a couple. Your report is scored against the real answer.\n\n- Chromosomes you can pick up, rotate and pair\n- One shared game state that every scene listens to, so the lab, the computer and the clipboard always agree\n- From an empty project to a playable build in two weeks',
      stack: ['Godot', 'GDScript'],
      repo: 'https://github.com/Elytridfly/Dr.Chrome',
      featured: true,
      note: 'Add a screenshot or clip. The repo has no README yet, so write a short one with a picture and how to play.',
    },
    {
      title: 'Ornamental',
      category: 'Web',
      tagline: 'A Secret Santa web app that helps colleagues get to know each other',
      when: 'Dec 2024',
      role: 'Lead for front end and UI/UX, in a team',
      story:
        'We built Ornamental for the BuildingBloCS December Hackathon 2024, and it won first place.\n\nSecret Santa is awkward when you barely know the person you drew. Ornamental runs the event in shared rooms, with quizzes that help you find out who they are. It is built around generosity and community at Christmas.',
      stack: ['Next.js', 'React', 'Three.js', 'MongoDB', 'Framer Motion', 'Tailwind CSS'],
      repo: 'https://github.com/dion-choy/ornamental',
      live: 'https://ornamental-ruby.vercel.app',
      featured: true,
    },
    {
      title: 'Gourmet',
      category: 'Mobile',
      tagline: 'An app that turns what is left in your fridge into dinner',
      role: 'Solo project',
      story:
        'Built for the Mobile Application Development module, to cut food waste. Gourmet tracks what is in your fridge and generates recipes from it.\n\n- Snap a photo of your groceries and the inventory updates itself\n- Data lives in Firebase and syncs to a local SQLite database\n- Sign-in with a one-time password\n- A live feed for sharing what you cooked\n- Interface designed in Figma',
      stack: ['Firebase', 'SQLite', 'Figma'],
      featured: true,
      note: 'Add screenshots, the date, the language or framework, and a code link.',
    },
    {
      title: 'Xmas Guess Who',
      category: 'Web',
      tagline: 'A card-flipping party game that deals from a shared photo folder',
      when: 'Oct 2026',
      role: 'Solo project',
      story:
        'Ten cards are dealt at random. Flip one to see who it is.\n\nThe deck is a Google Drive folder, so anyone can add a card by dropping in a photo, with no redeploy. A small serverless function reads the folder and keeps the API key off the page. The front end is plain JavaScript with no framework.',
      stack: ['JavaScript', 'Node.js', 'Google Drive API', 'Vercel'],
      repo: 'https://github.com/Elytridfly/xmasguesswho',
      live: 'https://xmasguesswho.vercel.app/',
    },
    {
      title: 'Space situational awareness visualizer',
      category: 'Web',
      tagline: 'A visualizer built during a space situational awareness internship',
      role: 'Internship project',
      story:
        'Space situational awareness is the work of tracking what is in orbit and where it is heading. I worked on a visualizer for it as an intern.\n\nThe work belongs to the company, so I can talk about it but not show it.',
      note: 'Words only: no code, screenshots or demo. Add what it showed, what you built and when.',
    },
    {
      title: 'Home server',
      category: 'Systems',
      tagline: 'From game servers to blocking ads for the whole house',
      role: 'Solo project',
      story:
        'It began as an Ubuntu Server machine for file storage and game servers that I could reach from anywhere.\n\nIt now runs Pi-hole, which answers DNS for the whole network and drops requests to ad and tracking domains.',
      stack: ['Ubuntu Server', 'Pi-hole', 'DNS'],
    },
    {
      title: 'Solar panel cleaning car',
      category: 'Embedded',
      tagline: 'An Arduino car that cleans solar panels so people stay off the roof',
      role: 'Team project',
      story:
        'Built for the Introduction to Engineering Design module. The car drives itself with two DC motors and finds its way with infrared and ultrasonic sensors. Laser-activated target boards, which we soldered ourselves, trigger it.\n\nThe team designed the frame, then 3D printed the body and laser cut the base.',
      stack: ['Arduino', 'C++', '3D printing', 'Laser cutting', 'Soldering'],
    },
    {
      title: 'Aircon reminder',
      category: 'Embedded',
      tagline: 'A desk gadget that nudges you to switch the aircon off',
      role: 'Solo project',
      story:
        'Built for the Introduction to Engineering Programming module. A sensor reads temperature and humidity, a four-digit display shows them, and lights and a buzzer remind you when the aircon is wasting power.',
      stack: ['Arduino', 'C++'],
    },
    {
      title: 'Switch game automation',
      category: 'Embedded',
      tagline: 'An Arduino that plays the boring parts of Nintendo Switch games',
      role: 'Solo project',
      story:
        'I taught myself C++ to make an Arduino Uno pose as a controller. It sends button presses to the Switch, so repetitive tasks run on their own.',
      stack: ['Arduino', 'C++'],
    },
    {
      title: 'Microcontroller project (MAPP-ASS)',
      category: 'Embedded',
      tagline: 'DRAFT: say what the finished device does in one line',
      stack: ['C++', 'Mbed'],
      draft: true,
      note: 'Needs a clearer name, what the finished device does, your part, and photos or the final code.',
    },
    {
      title: 'This website',
      category: 'Web',
      tagline: 'DRAFT: a portfolio with an explorable 3D island and its own content system',
      stack: ['TypeScript', 'Three.js', 'Hono', 'Cloudflare Workers', 'D1'],
      repo: 'https://github.com/Elytridfly/xinjun.dev',
      draft: true,
      note: 'Publish this once you can walk an interviewer through the code. Say what you built and where you used AI.',
    },
  ]),

  experience: make('experience', [
    {
      title: 'Diploma with Merit in Computer Engineering',
      group: 'Education',
      place: 'Singapore Polytechnic',
      when: '2023 to Apr 2026',
      body: "- GPA 3.95\n- Singapore Polytechnic Engineering Scholarship for AY23/24 and AY24/25\n- Director's Honour Roll in 2024, 2025 and 2026",
    },
    {
      title: 'GCE O-Levels',
      group: 'Education',
      place: 'Bukit Merah Secondary School',
      when: 'Jan 2019 to Oct 2022',
      body: 'Pure Physics, Pure Chemistry, Mathematics, Additional Mathematics, Humanities (Social Studies and Geography) and Chinese.',
    },
    {
      title: 'National Service',
      group: 'Work',
      place: 'Singapore Police Force',
      when: 'Serving now',
    },
    {
      title: 'Intern, space situational awareness',
      group: 'Work',
      body: 'Worked on a visualizer for space situational awareness. The work belongs to the company, so I can talk about it but not show it.',
      note: 'Add the company and dates once you know what you may share.',
    },
    {
      title: 'President, Chinese Orchestra',
      group: 'Leadership',
      place: 'Singapore Polytechnic',
      when: 'AY24/25',
      body: '- Also led the percussion section\n- Performed at Arts Fiesta in November 2023\n- Helped recruit new members at the CCA carnival in April 2024',
    },
    {
      title: 'Percussion section leader, Concert Band',
      group: 'Leadership',
      place: 'Bukit Merah Secondary School',
      when: 'Mar 2021 to Feb 2022',
      body: '- Taught fellow members in weekly sessions\n- Helped lead the band to a Certificate of Distinction at the Singapore Youth Festival 2021\n- Band member from March 2019',
    },
    {
      title: 'Audio visual crew',
      group: 'Leadership',
      place: 'Bukit Merah Secondary School',
      when: 'Jan 2020 to May 2022',
      body: 'Set up sound and visuals for assemblies, speeches and performances, and fixed problems live.',
    },
    {
      title: 'ICT representative',
      group: 'Leadership',
      place: 'Bukit Merah Secondary School',
      when: 'Mar 2019 to Apr 2022',
      body: "Kept teachers' classroom equipment working.",
    },
    {
      title: 'Freshman orientation organising committee',
      group: 'Volunteering',
      place: 'EEE student association, Singapore Polytechnic',
      when: '2024',
      note: 'Check that this is how you would write out EEESA FOP 2024.',
    },
    {
      title: 'Peer tutor, School of EEE',
      group: 'Volunteering',
      place: 'Singapore Polytechnic',
      when: 'AY24/25',
    },
    {
      title: 'EEE I&I volunteer',
      group: 'Volunteering',
      place: 'Singapore Polytechnic',
      when: '2024',
      draft: true,
      note: 'Write out what I&I stands for, because recruiters won’t know.',
    },
  ]),

  award: make('award', [
    {
      title: 'BuildingBloCS December Hackathon 2024',
      when: '24 Dec 2024',
      remarks: 'First place',
      featured: true,
    },
    {
      title: 'RoboRoarZ Smorphi Imaginary Robotics Challenge',
      when: '14 Jul 2024',
      remarks: 'First place',
      featured: true,
    },
    {
      title: 'Singapore Polytechnic Engineering Scholarship',
      when: '24 Jan 2024',
      remarks: 'For AY23/24 and AY24/25',
      featured: true,
    },
    {
      title: "Director's Honour Roll",
      when: '1 Jul 2025',
      remarks: 'For 2024, 2025 and 2026',
      featured: true,
    },
    { title: 'Edusave Skills Award', when: '29 Nov 2025', remarks: 'For 2025 and 2026' },
    { title: 'Edusave Merit Bursary', when: '29 Nov 2025', remarks: 'For 2025' },
    {
      title: 'Edusave Certificate of Academic Achievement',
      when: '29 Nov 2022',
      remarks: 'For 2014, 2015, 2016, 2017, 2021, 2022, 2025 and 2026',
    },
    {
      title: 'Edusave Merit Bursary',
      when: '29 Nov 2022',
      remarks: 'For 2013, 2015, 2017, 2021 and 2022',
    },
    { title: 'ICAS Science Assessment', when: '1 Jan 2021', remarks: 'Distinction' },
    { title: 'Big Science Competition', when: '1 Jan 2019', remarks: 'Distinction' },
    {
      title: 'SASMO',
      draft: true,
      note: 'Your Notion has a certificate for this. Add the year and result, or delete it.',
    },
    {
      title: 'Kangaroo math competition',
      draft: true,
      note: 'Your Notion has a certificate for this. Add the year and result, or delete it.',
    },
    {
      title: 'World Engineering Day',
      when: '2024',
      remarks: 'Participant',
      draft: true,
      note: 'Your Notion has a certificate for this. Publish it only if you think it adds something.',
    },
  ]),

  skill: make('skill', [
    {
      name: 'C',
      group: 'Languages',
      proof: 'DRAFT: name a project that is on this site',
      draft: true,
      note: 'Name a project on this site that shows it, or delete this.',
    },
    { name: 'C++', group: 'Languages', proof: 'Arduino builds, starting with Switch game automation' },
    { name: 'Python', group: 'Languages', proof: 'Training and serving the Pasta-La-Vision model' },
    { name: 'JavaScript', group: 'Languages', proof: 'Xmas Guess Who, front end and back end' },
    {
      name: 'Node.js and serverless functions',
      group: 'Web',
      proof: 'Xmas Guess Who reads its deck through one',
    },
    { name: 'React and Next.js', group: 'Web', proof: 'Ornamental, the hackathon winner' },
    { name: 'Firebase and SQLite', group: 'Web', proof: 'Syncing the fridge in Gourmet' },
    { name: 'Flask', group: 'Web', proof: 'Serving predictions in Pasta-La-Vision' },
    {
      name: 'TensorFlow and Keras',
      group: 'Machine learning',
      proof: 'Our own network and loss function in Pasta-La-Vision',
    },
    { name: 'PyTorch', group: 'Machine learning', proof: 'Compared against TensorFlow for Pasta-La-Vision' },
    {
      name: 'Sensors, motors and displays',
      group: 'Embedded',
      proof: 'Solar panel cleaning car and Aircon reminder',
    },
    {
      name: 'Prototyping',
      group: 'Embedded',
      proof: 'Soldered boards, 3D printed and laser cut parts for the solar panel car',
    },
    {
      name: 'Linux servers',
      group: 'Systems',
      proof: 'Ubuntu Server at home for files, games and now Pi-hole',
    },
    {
      name: 'Networking',
      group: 'Systems',
      proof: 'DNS for the whole house, and remote access to the server',
    },
    { name: 'Godot', group: 'Games', proof: 'Dr. Chrome, my first full game' },
    { name: 'Leading a team', group: 'People', proof: 'President of the Chinese Orchestra' },
    { name: 'Teaching', group: 'People', proof: 'Peer tutoring at SP, and training a percussion section' },
  ]),

  milestone: make('milestone', [
    {
      title: 'First robots',
      when: 'Primary school',
      state: 'Done',
      body: 'Scratch and Lego Mindstorms. It started here.',
    },
    {
      title: 'Lights, sound and a drum section',
      when: '2019 to 2022',
      state: 'Done',
      body: 'Secondary school: ran audio visuals for assemblies, and led percussion to a Distinction at the Singapore Youth Festival.',
    },
    {
      title: 'Into engineering',
      when: '2023',
      state: 'Done',
      body: 'Started at Singapore Polytechnic, and earned its engineering scholarship.',
    },
    {
      title: 'Two first places',
      when: '2024',
      state: 'Done',
      body: 'Won the RoboRoarZ Smorphi robotics challenge in July and the BuildingBloCS hackathon in December.',
    },
    {
      title: 'Teaching a machine to see',
      when: '2025',
      state: 'Done',
      body: 'Built and trained a vision model from scratch, through 25 versions.',
    },
    {
      title: 'Graduated with merit',
      when: 'April 2026',
      state: 'Done',
      body: 'Finished my diploma in Computer Engineering at Singapore Polytechnic with a GPA of 3.95.',
    },
    {
      title: 'First game shipped',
      when: 'July 2026',
      state: 'Done',
      body: 'Taught myself Godot and built Dr. Chrome, from an empty project to a playable game in two weeks.',
    },
    {
      title: 'National Service',
      when: 'Now',
      state: 'Now',
      body: 'Serving two years with the Singapore Police Force.',
    },
    {
      title: 'DRAFT: a goal for your National Service years',
      when: 'By 2027',
      state: 'Next',
      draft: true,
      note: 'Something specific you can be asked about, such as a project to ship or a certification.',
    },
    {
      title: 'Computer Engineering at NUS',
      when: 'After National Service',
      state: 'Next',
      body: 'Back to studying, one level deeper.',
    },
    {
      title: 'DRAFT: the goal after that',
      when: 'Later',
      state: 'Next',
      draft: true,
      note: 'Where all of this is heading.',
    },
  ]),

  sidequest: make('sidequest', [
    {
      title: 'Skateboarding',
      tagline: 'Falling over, repeatedly, on purpose',
      note: 'Add a photo, and the trick you are working on.',
    },
    {
      title: 'Scuba diving',
      tagline: 'The best place to be offline',
      note: 'Add a photo, your certification and a favourite dive.',
    },
    {
      title: 'Computer games',
      tagline: 'Playing them, automating them, and now making them',
      body: 'I once taught an Arduino to press the buttons for me. Then I built my own in Godot: Dr. Chrome, a game about sorting chromosomes.',
      note: 'Add the games you are into.',
    },
    {
      title: 'Percussion',
      tagline: 'From concert band to Chinese orchestra',
      body: 'I started in my secondary school band, led its percussion section, and later became president of the Chinese Orchestra in polytechnic.',
    },
  ]),
};

export const starter: Content = withCvDetails(base);
