/**
 * Seed: 1 active week + 2 archived weeks of realistic Software Engineering
 * student projects. Run with: bun prisma/seed.ts
 */
import "../src/lib/env";
import { PrismaClient } from "@prisma/client";
import { cycleStartFor, isoWeekNumber, nextCycleStart, WAT_OFFSET_MS } from "../src/lib/cycles";

const db = new PrismaClient();

function watFields(d: Date) {
  const s = new Date(d.getTime() + WAT_OFFSET_MS);
  return { month: s.getUTCMonth() + 1, year: s.getUTCFullYear() };
}

function startOfDayWat(d: Date): Date {
  return new Date(d.getTime() + WAT_OFFSET_MS * 0);
}

async function main() {
  console.log("Clearing existing data...");
  await db.winnerBadge.deleteMany();
  await db.vote.deleteMany();
  await db.comment.deleteMany();
  await db.project.deleteMany();
  await db.cycle.deleteMany();
  await db.student.deleteMany();
  await db.media.deleteMany();

  const now = new Date();
  const currentStart = cycleStartFor(now);
  const weekMinus = (n: number) => new Date(currentStart.getTime() - n * 7 * 86400000);

  console.log("Creating students...");
  const studentsData = [
    { matricNumber: "SEN/20/0487", fullName: "Femi Ariyo", level: "500", bio: "Building for the department. Backend, infra and the occasional spicy frontend.", techStack: ["TypeScript", "Next.js", "Prisma", "Postgres"], githubUsername: "resolutefemi", isAdmin: true },
    { matricNumber: "SEN/25/7497", fullName: "Ilesanmi Temiloluwa", level: "100", bio: "100L and already shipping. Obsessed with clean UIs.", techStack: ["React", "Tailwind", "Supabase"], githubUsername: "temi-ilesanmi" },
    { matricNumber: "SEN/21/4102", fullName: "Adeyemi Toluwahase Grace", level: "500", bio: "Data engineering by day, web tools by night.", techStack: ["Python", "Django", "Postgres", "Pandas"], githubUsername: "grace-adeyemi" },
    { matricNumber: "SEN/22/3128", fullName: "Chukwuemeka David", level: "400", bio: "Mobile-first. Flutter is my second language.", techStack: ["Flutter", "Dart", "Firebase"], githubUsername: "david-chukwuemeka" },
    { matricNumber: "SEN/21/5560", fullName: "Ogunleye Peter", level: "500", bio: "Embedded and IoT tinkerer who web-ifies everything.", techStack: ["Node.js", "MQTT", "Vue"] },
    { matricNumber: "SEN/23/2001", fullName: "Adebisi Aminat", level: "300", bio: "Fintech curious. API design enjoyer.", techStack: ["FastAPI", "React", "Redis"], githubUsername: "aminat-adebisi" },
    { matricNumber: "SEN/22/1877", fullName: "Olaiwon Abdullahi", level: "400", bio: "Civil-engineering dropout turned SE. Charts and dashboards guy.", techStack: ["Svelte", "Chart.js", "Python"] },
    { matricNumber: "SEN/20/3311", fullName: "Balogun Samuel", level: "500", bio: "Design systems, DX tooling and too many side projects.", techStack: ["Next.js", "Tailwind", "tRPC"] },
    { matricNumber: "SEN/24/1042", fullName: "Eze Favour", level: "200", bio: "Game dev dreams, web dev reality.", techStack: ["Unity", "C#", "Phaser"] },
    { matricNumber: "SEN/19/2245", fullName: "Afolabi Damilola", level: "500", bio: "The senior that reviews everyone's PRs. Testing advocate.", techStack: ["Java", "Spring", "Jest"] },
  ];

  const students: Record<string, { id: string; fullName: string }> = {};
  for (const s of studentsData) {
    const created = await db.student.create({
      data: { ...s, isAdmin: s.isAdmin ?? false, idCardHash: `seed-${s.matricNumber}` },
    });
    students[s.matricNumber] = { id: created.id, fullName: created.fullName };
  }

  // Broader department community so vote counts look real (one vote per student).
  const extraNames = [
    "Abiodun Kehinde", "Adeleke Bose", "Ajayi Oluwadamilare", "Akintola Grace",
    "Babatunde Wale", "Dada Yetunde", "Ekong Imoh", "Fashola Nurudeen",
    "Ige Tolani", "Lawal Muiz", "Nwachukwu Ada", "Ojo Bukola",
    "Olatunji Seun", "Omotosho Racheal", "Salami Kofoworola", "Tijani Mujeeb",
    "Uchebrightness Chidi", "Yekini Sherifat",
  ];
  for (let i = 0; i < extraNames.length; i += 1) {
    const yy = 21 + (i % 5);
    const serial = String(7000 + i * 37).slice(0, 4);
    const matric = `SEN/${yy}/${serial}`;
    const created = await db.student.create({
      data: {
        matricNumber: matric,
        fullName: extraNames[i],
        level: String(100 + (5 - (yy - 21)) * 100),
        idCardHash: `seed-${matric}`,
      },
    });
    students[matric] = { id: created.id, fullName: created.fullName };
  }

  async function makeCycle(start: Date, status: "ACTIVE" | "ARCHIVED") {
    const end = nextCycleStart(start);
    const { month, year } = watFields(start);
    return await db.cycle.create({
      data: {
        weekNumber: isoWeekNumber(start),
        month,
        year,
        startDate: start,
        endDate: end,
        status,
      },
    });
  }

  console.log("Creating cycles...");
  const cycle0 = await makeCycle(currentStart, "ACTIVE");
  const cycle1 = await makeCycle(weekMinus(1), "ARCHIVED");
  const cycle2 = await makeCycle(weekMinus(2), "ARCHIVED");

  type Seed = {
    builder: string;
    title: string;
    tagline: string;
    description: string;
    techStack: string[];
    demoUrl?: string;
    repoUrl?: string;
    votes: number;
  };

  type VoteRow = { studentId: string; projectId: string; createdAt: Date };
  const voteRows: VoteRow[] = [];

  const week2Projects: Seed[] = [
    {
      builder: "SEN/23/2001",
      title: "TestDrill",
      tagline: "Adaptive past-question drills that target your weak spots.",
      description:
        "TestDrill turns past questions into spaced-repetition drills. After every session it re-weights the question bank toward the topics you keep missing, then exports a printable summary. Built for finals season after watching half the class fail STA 210.\n\nFeatures: course-tagged question banks, timed drill mode, weak-spot analytics, and offline support via IndexedDB.",
      techStack: ["React", "FastAPI", "SQLite", "Tailwind"],
      demoUrl: "https://testdrill-sample.vercel.app",
      repoUrl: "https://github.com/aminat-adebisi/testdrill",
      votes: 18,
    },
    {
      builder: "SEN/20/3311",
      title: "FutaFoodie",
      tagline: "Menus, prices and queue times for every buka on campus.",
      description:
        "A community-maintained directory of food spots around North and South Gate. Vendors get a tiny admin page to update today's menu, students get live queue estimates from check-ins.\n\nShipped the MVP in a weekend during the ASUES hackathon; the queue estimate algorithm is the fun part.",
      techStack: ["Next.js", "Neon", "Tailwind"],
      demoUrl: "https://futafoodie-sample.vercel.app",
      repoUrl: "https://github.com/samuelbalogun/futafoodie",
      votes: 11,
    },
    {
      builder: "SEN/22/1877",
      title: "SlideForge",
      tagline: "Markdown in, defended-quality slides out.",
      description:
        "SlideForge converts a markdown outline into presentation slides with department-branded themes. It parses heading structure, auto-splits long bullets, and renders speaker notes.\n\nBuilt it because every SE defense deck looked different — now we have one house style.",
      techStack: ["Svelte", "Reveal.js", "Node.js"],
      repoUrl: "https://github.com/abdullahiolaiwon/slideforge",
      votes: 6,
    },
  ];

  const week1Projects: Seed[] = [
    {
      builder: "SEN/22/1877",
      title: "WatFe",
      tagline: "FUTA water quality dashboard for the hostel boreholes.",
      description:
        "WatFe aggregates weekly water tests from the four hostel boreholes into a simple dashboard: pH, turbidity, hardness, with SMS alerts when a reading leaves the safe band.\n\nWe tested it for three weeks in FUTASTEG and the maintenance unit actually asked for the code.",
      techStack: ["Svelte", "Chart.js", "FastAPI", "Postgres"],
      demoUrl: "https://watfe-sample.vercel.app",
      repoUrl: "https://github.com/abdullahiolaiwon/watfe",
      votes: 24,
    },
    {
      builder: "SEN/21/4102",
      title: "QuickGrade",
      tagline: "Grading sheets that mark themselves.",
      description:
        "QuickGrade ingests a lecturer's score spreadsheet, applies the department's grading formula, and returns ranked sheets with per-question analytics — flagging questions where more than 60% of the class failed.\n\nUsed by two SE lecturers for the CGS 301 mid-semester test.",
      techStack: ["Python", "Pandas", "Streamlit"],
      repoUrl: "https://github.com/grace-adeyemi/quickgrade",
      votes: 15,
    },
    {
      builder: "SEN/24/1042",
      title: "NoteSnap",
      tagline: "Snap lecture slides, get searchable notes.",
      description:
        "Point your camera at the projector, NoteSnap crops, enhances and OCRs each frame, then stitches them into a searchable note per lecture. Uses on-device OCR so it works without data.\n\n100L of us are using it for PHY 101 already.",
      techStack: ["Flutter", "Tesseract", "Hive"],
      votes: 9,
    },
    {
      builder: "SEN/19/2245",
      title: "ShipCheck",
      tagline: "Pre-deployment checklist engine for student teams.",
      description:
        "ShipCheck turns your repo's README and config into a launch checklist: env vars declared? migrations applied? error pages wired? Each check is a small plugin.\n\nExtracted from two years of watching project defense demos crash on live demo day.",
      techStack: ["Java", "Spring Boot", "Docker"],
      repoUrl: "https://github.com/damilola-afolabi/shipcheck",
      votes: 4,
    },
  ];

  const week0Projects: Seed[] = [
    {
      builder: "SEN/25/7497",
      title: "CoursePadi",
      tagline: "Past questions and course ratings, crowdsourced.",
      description:
        "CoursePadi is a past-question bank for the department with course ratings and workload hints from students who survived each course. Uploads are verified against the official course list before publishing.\n\nBuilt with two coursemates after we spent a whole afternoon hunting for SEN 201 past questions on WhatsApp.",
      techStack: ["Next.js", "Prisma", "Neon", "Tailwind"],
      demoUrl: "https://coursepadi-sample.vercel.app",
      repoUrl: "https://github.com/temi-ilesanmi/coursepadi",
      votes: 23,
    },
    {
      builder: "SEN/21/5560",
      title: "ShuttlePing",
      tagline: "Live tracker for campus shuttle routes and ETA.",
      description:
        "ShuttlePing crowdsources shuttle positions: drivers tap a check-in button at each stop, riders see a live ETA for their route. Works on cheap Android phones and degrades gracefully to SMS.\n\nCurrently tracking the Sport Complex to South Gate loop.",
      techStack: ["Flutter", "Node.js", "Socket.io", "MongoDB"],
      demoUrl: "https://shuttleping-sample.vercel.app",
      votes: 19,
    },
    {
      builder: "SEN/23/2001",
      title: "SenPay",
      tagline: "Split dues, track payments, close the books.",
      description:
        "SenPay handles class dues: create a dues list, share a payment link, and watch contributions land in real time with automatic reconciliation against the bank statement CSV export.\n\nOur class used it for the 300L dinner levy — first time collection ever closed on schedule.",
      techStack: ["React", "FastAPI", "Paystack", "Redis"],
      demoUrl: "https://senpay-sample.vercel.app",
      repoUrl: "https://github.com/aminat-adebisi/senpay",
      votes: 14,
    },
    {
      builder: "SEN/20/0487",
      title: "DevFolio",
      tagline: "Portfolio pages generated from your GitHub activity.",
      description:
        "DevFolio reads a student's public GitHub profile and generates a monochrome portfolio page: pinned repos, contribution streak, tech stack guesses from language stats.\n\nBuilt it for the department's showcase week — every SE student deserves a clean portfolio URL without learning CSS.",
      techStack: ["Next.js", "GitHub API", "Tailwind"],
      demoUrl: "https://devfolio-sample.vercel.app",
      repoUrl: "https://github.com/resolutefemi/devfolio",
      votes: 10,
    },
    {
      builder: "SEN/24/1042",
      title: "LabPrep",
      tagline: "Virtual pre-lab simulations for SE hardware courses.",
      description:
        "LabPrep simulates the breadboard and microcontroller exercises from SWE hardware labs so you walk into the physical lab already knowing what not to burn. Includes a step-by-step grader.\n\nThe Ohm's law mini-game is dangerously addictive.",
      techStack: ["Phaser", "TypeScript", "Vite"],
      demoUrl: "https://labprep-sample.vercel.app",
      votes: 7,
    },
    {
      builder: "SEN/22/3128",
      title: "CampusChat",
      tagline: "Anonymous class Q&A with lecturer-amplified answers.",
      description:
        "CampusChat is an anonymous question board per course. Lecturers can claim a course tag and pin authoritative answers, which then become the course FAQ.\n\nKilled the 2am WhatsApp broadcast of 'please who knows when the test is'.",
      techStack: ["Flutter", "Firebase", "Cloud Functions"],
      votes: 5,
    },
    {
      builder: "SEN/19/2245",
      title: "GitGrind",
      tagline: "Commit streaks for the department, verified weekly.",
      description:
        "GitGrind ranks the department's GitHub activity by verified commit streaks (via the GitHub events API, no self-reporting). Weekly winners get a badge on their profile.\n\nBuilt to make shipping a culture, not a chore.",
      techStack: ["Java", "Spring", "GitHub API"],
      repoUrl: "https://github.com/damilola-afolabi/gitgrind",
      votes: 2,
    },
  ];

  async function seedWeek(cycleId: string, seeds: Seed[]) {
    for (const seed of seeds) {
      const builder = students[seed.builder];
      const slugBase = seed.title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      const project = await db.project.create({
        data: {
          slug: `${slugBase}-${Math.random().toString(36).slice(2, 7)}`,
          title: seed.title,
          tagline: seed.tagline,
          description: seed.description,
          techStack: seed.techStack,
          demoUrl: seed.demoUrl ?? null,
          repoUrl: seed.repoUrl ?? null,
          builderId: builder.id,
          cycleId,
        },
      });

      // Distribute votes across other students, deterministic-ish
      const others = Object.entries(students).filter(([m]) => m !== seed.builder);
      for (let i = 0; i < seed.votes; i += 1) {
        const [, s] = others[i % others.length];
        const round = Math.floor(i / others.length);
        voteRows.push({
          studentId: s.id,
          projectId: project.id,
          createdAt: new Date(Date.now() - (i + round * 7) * 3600000),
        });
      }
    }
  }

  console.log("Seeding archived weeks...");
  await seedWeek(cycle2.id, week2Projects);
  await seedWeek(cycle1.id, week1Projects);
  console.log("Seeding active week...");
  await seedWeek(cycle0.id, week0Projects);

  console.log(`Inserting ${voteRows.length} votes in one batch...`);
  await db.vote.createMany({ data: voteRows });

  // Crown winners for archived cycles
  for (const cycle of [cycle2, cycle1]) {
    const top = await db.project.findFirst({
      where: { cycleId: cycle.id },
      orderBy: [{ votes: { _count: "desc" } }, { createdAt: "asc" }],
    });
    if (top) {
      await db.winnerBadge.create({
        data: { cycleId: cycle.id, studentId: top.builderId, projectId: top.id },
      });
    }
  }

  // A few feedback comments
  const coursepadi = await db.project.findFirst({ where: { title: "CoursePadi" } });
  const watfe = await db.project.findFirst({ where: { title: "WatFe" } });
  const senpay = await db.project.findFirst({ where: { title: "SenPay" } });
  if (coursepadi) {
    await db.comment.createMany({
      data: [
        { body: "This saved my test prep. The SEN 201 folder alone is gold.", studentId: students["SEN/22/3128"].id, projectId: coursepadi.id },
        { body: "Please add SEN 202. I can upload the ones I have.", studentId: students["SEN/24/1042"].id, projectId: coursepadi.id },
      ],
    });
  }
  if (watfe) {
    await db.comment.createMany({
      data: [
        { body: "The maintenance unit asking for the code is the real win. Well done.", studentId: students["SEN/20/0487"].id, projectId: watfe.id },
      ],
    });
  }
  if (senpay) {
    await db.comment.createMany({
      data: [
        { body: "The reconciliation against the bank CSV is the feature nobody else has.", studentId: students["SEN/21/4102"].id, projectId: senpay.id },
      ],
    });
  }

  const counts = {
    students: await db.student.count(),
    cycles: await db.cycle.count(),
    projects: await db.project.count(),
    votes: await db.vote.count(),
    comments: await db.comment.count(),
    badges: await db.winnerBadge.count(),
  };
  console.log("Seed complete:", counts);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
