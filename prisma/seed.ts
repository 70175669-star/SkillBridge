import fs from "node:fs";
import path from "node:path";
import type { Proficiency } from "@prisma/client";
import { prisma } from "../src/lib/prisma";
import { hashPassword } from "../src/lib/auth";
import { recalculateUserRankings } from "../src/lib/ranking";
import { buildSimpleDocxBuffer, buildSimplePdfBuffer } from "../src/lib/demo-cv-generator";

const CANONICAL_SKILLS = [
  { name: "HTML", slug: "html", category: "Web Development" },
  { name: "CSS", slug: "css", category: "Web Development" },
  { name: "JavaScript", slug: "javascript", category: "Web Development" },
  { name: "TypeScript", slug: "typescript", category: "Web Development" },
  { name: "React", slug: "react", category: "Web Development" },
  { name: "Next.js", slug: "nextjs", category: "Web Development" },
  { name: "Node.js", slug: "nodejs", category: "Backend & Systems" },
  { name: "Python", slug: "python", category: "Programming & AI" },
  { name: "C++", slug: "cpp", category: "Programming & AI" },
  { name: "SQL", slug: "sql", category: "Backend & Systems" },
  { name: "Data Analysis", slug: "data-analysis", category: "Programming & AI" },
  { name: "UI/UX Design", slug: "ui-ux-design", category: "Design & Creative" },
  { name: "Figma", slug: "figma", category: "Design & Creative" },
  { name: "Graphic Design", slug: "graphic-design", category: "Design & Creative" },
  { name: "Video Editing", slug: "video-editing", category: "Media & Communication" },
  { name: "Content Writing", slug: "content-writing", category: "Media & Communication" },
  { name: "Digital Marketing", slug: "digital-marketing", category: "Media & Communication" },
  { name: "Embedded Systems", slug: "embedded-systems", category: "Hardware & IoT" },
];

async function ensureDemoCvFiles() {
  const demoDir = path.join(process.cwd(), "demo");
  const storageDir = path.join(process.cwd(), "storage", "cvs");
  fs.mkdirSync(demoDir, { recursive: true });
  fs.mkdirSync(storageDir, { recursive: true });

  const ayeshaLines = [
    "AYESHA TARIQ - B.S. Computer Science, University of Lahore",
    "Email: ayesha.tariq@student.uol.edu.pk | Lahore, Pakistan",
    "SUMMARY: Frontend & Full-Stack Student Developer focused on accessible React and Next.js web apps.",
    "SKILLS: JavaScript, TypeScript, React, Next.js, HTML, CSS, SQL",
    "PROJECTS:",
    "1. UOL Computing Society Portal - Built responsive event and registration portal with React, TypeScript, HTML, and CSS.",
    "2. Campus Timetable Planner - Implemented interactive JavaScript and Next.js schedule builder with local persistence.",
    "EXPERIENCE: Peer Web Mentor at UOL ACM Chapter (2024 - Present).",
  ];

  const hamzaLines = [
    "HAMZA SIDDIQUI - B.S. Software Engineering, University of Lahore",
    "Email: hamza.siddiqui@student.uol.edu.pk",
    "SUMMARY: Software engineering student focused on Python data pipelines and web fundamentals.",
    "SKILLS: Python, Data Analysis, SQL, HTML, CSS, JavaScript",
    "PROJECTS:",
    "1. Lab Attendance Analytics - Python and SQL dashboard analyzing semester lab attendance trends.",
    "2. Society Landing Page - Static HTML, CSS, and JavaScript website for UOL Robotics Club.",
    "EDUCATION: University of Lahore, Department of Software Engineering (6th Semester).",
  ];

  const zainabLines = [
    "ZAINAB MANSOOR - B.F.A. Visual Communication Design, University of Lahore",
    "Email: zainab.mansoor@student.uol.edu.pk",
    "SKILLS: UI/UX Design, Figma, Graphic Design, HTML, CSS",
    "PROJECTS:",
    "1. UOL Research Symposium Identity - Brand kit, poster series, and Figma component library.",
    "2. Student Health Clinic Redesign - Usability audit and interactive Figma prototype.",
  ];

  const ayeshaPdf = buildSimplePdfBuffer(ayeshaLines);
  const hamzaPdf = buildSimplePdfBuffer(hamzaLines);
  const zainabDocx = buildSimpleDocxBuffer(zainabLines);

  fs.writeFileSync(path.join(demoDir, "sample-ayesha-frontend-cv.pdf"), ayeshaPdf);
  fs.writeFileSync(path.join(demoDir, "sample-hamza-mismatch-cv.pdf"), hamzaPdf);
  fs.writeFileSync(path.join(demoDir, "sample-zainab-design-cv.docx"), zainabDocx);

  fs.writeFileSync(path.join(storageDir, "seed-ayesha.pdf"), ayeshaPdf);
  fs.writeFileSync(path.join(storageDir, "seed-hamza.pdf"), hamzaPdf);
  fs.writeFileSync(path.join(storageDir, "seed-zainab.docx"), zainabDocx);

  return {
    ayeshaText: ayeshaLines.join("\n"),
    hamzaText: hamzaLines.join("\n"),
    zainabText: zainabLines.join("\n"),
    ayeshaSize: ayeshaPdf.length,
    hamzaSize: hamzaPdf.length,
    zainabSize: zainabDocx.length,
  };
}

async function main() {
  console.log("Seeding SkillBridge database...");
  const cvAssets = await ensureDemoCvFiles();
  const demoPasswordHash = hashPassword("DemoUser@2026");

  // Clear operational tables safely in dependency order for idempotent seeding
  await prisma.notification.deleteMany();
  await prisma.projectFeedback.deleteMany();
  await prisma.matchResult.deleteMany();
  await prisma.taskRequiredSkill.deleteMany();
  await prisma.task.deleteMany();
  await prisma.evidenceItem.deleteMany();
  await prisma.cVAssessment.deleteMany();
  await prisma.cVDocument.deleteMany();
  await prisma.portfolioLink.deleteMany();
  await prisma.userSkill.deleteMany();
  await prisma.availability.deleteMany();
  await prisma.contactPreference.deleteMany();
  await prisma.verificationCode.deleteMany();
  await prisma.session.deleteMany();
  await prisma.user.deleteMany();
  await prisma.skill.deleteMany();

  const skillMap = new Map<string, string>();
  for (const s of CANONICAL_SKILLS) {
    const created = await prisma.skill.create({ data: s });
    skillMap.set(s.name, created.id);
  }

  const now = new Date();

  const usersSpec = [
    {
      email: "ayesha.tariq@student.uol.edu.pk",
      fullName: "Ayesha Tariq",
      department: "Computer Science",
      designation: "STUDENT" as const,
      bio: "7th-semester CS student building accessible web applications with React, TypeScript, and Next.js. Active peer mentor in the UOL Computing Society.",
      availability: {
        status: "AVAILABLE" as const,
        availableDays: ["Mon", "Wed", "Fri", "Sat"],
        timeSlots: "2:00 PM - 7:00 PM PKT",
        responseTime: "Within 6 hours",
        preferredDuration: "1-4 weeks",
      },
      contact: {
        preferredMethod: "EMAIL" as const,
        showEmail: true,
        showPhone: false,
        phone: "+92-300-5550101",
        showPortfolio: true,
        portfolioContactUrl: "https://github.com/ayesha-uol-demo",
      },
      skills: [
        { name: "JavaScript", proficiency: "ADVANCED" as Proficiency, desc: "3+ semester projects including interactive campus timetable and society portal." },
        { name: "React", proficiency: "ADVANCED" as Proficiency, desc: "Built component-driven event portal and student dashboard UIs." },
        { name: "HTML", proficiency: "ADVANCED" as Proficiency, desc: "Semantic markup and WCAG AA keyboard accessibility." },
        { name: "CSS", proficiency: "ADVANCED" as Proficiency, desc: "Responsive layouts using Tailwind CSS and CSS Grid." },
        { name: "TypeScript", proficiency: "INTERMEDIATE" as Proficiency, desc: "Typed React hooks and API client models." },
      ],
      portfolio: [
        {
          url: "https://github.com/ayesha-uol-demo/uol-society-portal",
          title: "UOL Computing Society Portal",
          platform: "GITHUB" as const,
          status: "INSPECTED" as const,
          summary: "Responsive React, TypeScript, HTML, and CSS portal for student society announcements and event signups.",
          detected: ["React", "TypeScript", "HTML", "CSS", "JavaScript"],
        },
        {
          url: "https://ayesha-timetable-demo.vercel.app",
          title: "Campus Timetable Planner",
          platform: "DEMO" as const,
          status: "INSPECTED" as const,
          summary: "Live Next.js and JavaScript course conflict checker built for CS undergraduates.",
          detected: ["Next.js", "JavaScript", "CSS"],
        },
      ],
    },
    {
      email: "hamza.siddiqui@student.uol.edu.pk",
      fullName: "Hamza Siddiqui",
      department: "Software Engineering",
      designation: "STUDENT" as const,
      bio: "Software Engineering undergraduate specializing in Python data analysis, SQL reporting, and frontend web foundations.",
      availability: {
        status: "AVAILABLE" as const,
        availableDays: ["Tue", "Thu", "Sat", "Sun"],
        timeSlots: "4:00 PM - 9:00 PM PKT",
        responseTime: "Within 12 hours",
        preferredDuration: "1-2 weeks",
      },
      contact: {
        preferredMethod: "EMAIL" as const,
        showEmail: true,
        showPhone: true,
        phone: "+92-321-5550142",
        showPortfolio: true,
        portfolioContactUrl: "https://github.com/hamza-se-demo",
      },
      skills: [
        { name: "Python", proficiency: "ADVANCED" as Proficiency, desc: "Data cleaning, pandas notebooks, and automated lab attendance scripts." },
        { name: "Data Analysis", proficiency: "INTERMEDIATE" as Proficiency, desc: "Exploratory analysis and summary visualizations for semester datasets." },
        { name: "JavaScript", proficiency: "INTERMEDIATE" as Proficiency, desc: "Client-side validation and interactive charts for robotics society site." },
        { name: "React", proficiency: "ADVANCED" as Proficiency, desc: "Learning modern component patterns for single-page apps." },
        { name: "SQL", proficiency: "INTERMEDIATE" as Proficiency, desc: "Relational schema design and reporting queries." },
      ],
      portfolio: [
        {
          url: "https://github.com/hamza-se-demo/lab-attendance-python",
          title: "Lab Attendance Analytics",
          platform: "GITHUB" as const,
          status: "INSPECTED" as const,
          summary: "Python and SQL analysis scripts computing attendance metrics and CSV reports.",
          detected: ["Python", "SQL", "Data Analysis"],
        },
      ],
    },
    {
      email: "zainab.mansoor@student.uol.edu.pk",
      fullName: "Zainab Mansoor",
      department: "Visual Communication Design",
      designation: "STUDENT" as const,
      bio: "Design undergraduate creating clean interfaces, academic poster systems, and interactive Figma prototypes for student clubs.",
      availability: {
        status: "AVAILABLE" as const,
        availableDays: ["Mon", "Tue", "Thu", "Fri"],
        timeSlots: "1:00 PM - 6:00 PM PKT",
        responseTime: "Within 24 hours",
        preferredDuration: "1-3 weeks",
      },
      contact: {
        preferredMethod: "PORTFOLIO" as const,
        showEmail: false,
        showPhone: false,
        phone: "",
        showPortfolio: true,
        portfolioContactUrl: "https://www.behance.net/zainab-uol-demo",
      },
      skills: [
        { name: "UI/UX Design", proficiency: "ADVANCED" as Proficiency, desc: "Wireframing, design systems, and usability testing for university portals." },
        { name: "Figma", proficiency: "ADVANCED" as Proficiency, desc: "Reusable component libraries and interactive clickable prototypes." },
        { name: "Graphic Design", proficiency: "ADVANCED" as Proficiency, desc: "Event branding, symposium banners, and print-ready flyers." },
        { name: "HTML", proficiency: "BEGINNER" as Proficiency, desc: "Translating design specs into basic semantic templates." },
        { name: "CSS", proficiency: "INTERMEDIATE" as Proficiency, desc: "Typography tokens and responsive grid styling." },
      ],
      portfolio: [
        {
          url: "https://www.behance.net/zainab-uol-demo",
          title: "UOL Design Symposium Brand & UI Case Studies",
          platform: "BEHANCE" as const,
          status: "BLOCKED" as const,
          summary: "Public automated inspection was restricted by the destination site (HTTP 403). Stored safely as uninspected evidence.",
          detected: [],
        },
        {
          url: "https://zainab-design-demo.netlify.app",
          title: "Personal UI/UX Portfolio",
          platform: "DEMO" as const,
          status: "INSPECTED" as const,
          summary: "Case studies in UI/UX Design, Figma component systems, and CSS layout prototypes.",
          detected: ["UI/UX Design", "Figma", "CSS", "Graphic Design"],
        },
      ],
    },
    {
      email: "bilal.chaudhry@faculty.uol.edu.pk",
      fullName: "Dr. Bilal Chaudhry",
      department: "Computer Science",
      designation: "FACULTY" as const,
      bio: "Faculty advisor for AI and Embedded Systems capstone groups. Frequently posts interdisciplinary research and lab tooling tasks.",
      availability: {
        status: "AVAILABLE" as const,
        availableDays: ["Mon", "Tue", "Wed", "Thu"],
        timeSlots: "10:00 AM - 3:00 PM PKT",
        responseTime: "Within 24 hours",
        preferredDuration: "4+ weeks",
      },
      contact: {
        preferredMethod: "EMAIL" as const,
        showEmail: true,
        showPhone: false,
        phone: "",
        showPortfolio: true,
        portfolioContactUrl: "https://github.com/bilal-uol-ai-lab",
      },
      skills: [
        { name: "Python", proficiency: "ADVANCED" as Proficiency, desc: "Research tooling, machine learning evaluation scripts, and data pipelines." },
        { name: "C++", proficiency: "ADVANCED" as Proficiency, desc: "High-performance simulation and microcontroller firmware." },
        { name: "Embedded Systems", proficiency: "ADVANCED" as Proficiency, desc: "Sensor telemetry, ESP32/STM32 lab prototypes." },
      ],
      portfolio: [
        {
          url: "https://github.com/bilal-uol-ai-lab/smart-lab-telemetry",
          title: "Smart Lab Telemetry Reference Repo",
          platform: "GITHUB" as const,
          status: "INSPECTED" as const,
          summary: "C++ and Python telemetry collector for university IoT lab benches.",
          detected: ["C++", "Python", "Embedded Systems"],
        },
      ],
    },
    {
      email: "saad.qureshi@cs.uol.edu.pk",
      fullName: "Saad Qureshi",
      department: "Computer Science",
      designation: "STUDENT" as const,
      bio: "Final-year CS student focused on Node.js APIs, TypeScript backends, and relational databases.",
      availability: {
        status: "BUSY" as const,
        availableDays: ["Sat", "Sun"],
        timeSlots: "6:00 PM - 10:00 PM PKT",
        responseTime: "Within 48 hours",
        preferredDuration: "2-4 weeks",
      },
      contact: {
        preferredMethod: "EMAIL" as const,
        showEmail: true,
        showPhone: false,
        phone: "",
        showPortfolio: true,
        portfolioContactUrl: "https://github.com/saad-cs-demo",
      },
      skills: [
        { name: "Node.js", proficiency: "ADVANCED" as Proficiency, desc: "REST APIs, authentication, and background task queues." },
        { name: "TypeScript", proficiency: "ADVANCED" as Proficiency, desc: "End-to-end strict TypeScript services with Zod." },
        { name: "SQL", proficiency: "ADVANCED" as Proficiency, desc: "Query optimization and Prisma/PostgreSQL migrations." },
        { name: "JavaScript", proficiency: "INTERMEDIATE" as Proficiency, desc: "Frontend integration and testing scripts." },
      ],
      portfolio: [
        {
          url: "https://github.com/saad-cs-demo/campus-api-starter",
          title: "Campus Event API Starter",
          platform: "GITHUB" as const,
          status: "INSPECTED" as const,
          summary: "Node.js, TypeScript, and SQL backend template for student society apps.",
          detected: ["Node.js", "TypeScript", "SQL"],
        },
      ],
    },
    {
      email: "mehwish.raza@student.uol.edu.pk",
      fullName: "Mehwish Raza",
      department: "Media & Mass Communication",
      designation: "STUDENT" as const,
      bio: "Media student experienced in event highlight reels, campaign copywriting, and university club outreach.",
      availability: {
        status: "AVAILABLE" as const,
        availableDays: ["Mon", "Wed", "Fri"],
        timeSlots: "3:00 PM - 8:00 PM PKT",
        responseTime: "Within 12 hours",
        preferredDuration: "1 week",
      },
      contact: {
        preferredMethod: "EMAIL" as const,
        showEmail: true,
        showPhone: true,
        phone: "+92-333-5550199",
        showPortfolio: true,
        portfolioContactUrl: "https://mehwish-media-demo.netlify.app",
      },
      skills: [
        { name: "Video Editing", proficiency: "ADVANCED" as Proficiency, desc: "Edited orientation aftermovies and short-form reels for UOL clubs." },
        { name: "Content Writing", proficiency: "ADVANCED" as Proficiency, desc: "Newsletter articles, event scripts, and technical documentation." },
        { name: "Digital Marketing", proficiency: "INTERMEDIATE" as Proficiency, desc: "Campus social media campaign scheduling and analytics." },
      ],
      portfolio: [
        {
          url: "https://mehwish-media-demo.netlify.app",
          title: "Campus Media Reel & Copy Archive",
          platform: "DEMO" as const,
          status: "INSPECTED" as const,
          summary: "Showcase of Video Editing, Content Writing, and Digital Marketing campaigns for campus events.",
          detected: ["Video Editing", "Content Writing", "Digital Marketing"],
        },
      ],
    },
    {
      email: "usman.farooq@uol.edu.pk",
      fullName: "Usman Farooq",
      department: "Electrical Engineering",
      designation: "STUDENT" as const,
      bio: "Electrical Engineering student working on microcontroller firmware, C++ drivers, and sensor data acquisition.",
      availability: {
        status: "UNAVAILABLE" as const,
        availableDays: [],
        timeSlots: "Exam prep until next month",
        responseTime: "Within 72 hours",
        preferredDuration: "2-4 weeks",
      },
      contact: {
        preferredMethod: "EMAIL" as const,
        showEmail: true,
        showPhone: false,
        phone: "",
        showPortfolio: false,
        portfolioContactUrl: "",
      },
      skills: [
        { name: "Embedded Systems", proficiency: "ADVANCED" as Proficiency, desc: "Arduino, ESP32, and PCB sensor interfacing." },
        { name: "C++", proficiency: "INTERMEDIATE" as Proficiency, desc: "Firmware libraries and serial communication." },
        { name: "Python", proficiency: "INTERMEDIATE" as Proficiency, desc: "Serial data logging and plotting." },
      ],
      portfolio: [],
    },
  ];

  const createdUsers = new Map<string, string>();
  const userSkillLookup = new Map<string, Map<string, string>>();

  for (const spec of usersSpec) {
    const user = await prisma.user.create({
      data: {
        email: spec.email,
        passwordHash: demoPasswordHash,
        fullName: spec.fullName,
        department: spec.department,
        designation: spec.designation,
        bio: spec.bio,
        emailVerifiedAt: now,
        onboardingCompleted: true,
      },
    });
    createdUsers.set(spec.email, user.id);

    await prisma.availability.create({
      data: {
        userId: user.id,
        status: spec.availability.status,
        availableDaysJson: JSON.stringify(spec.availability.availableDays),
        timeSlots: spec.availability.timeSlots,
        responseTime: spec.availability.responseTime,
        preferredDuration: spec.availability.preferredDuration,
        isVisible: true,
      },
    });

    await prisma.contactPreference.create({
      data: {
        userId: user.id,
        preferredMethod: spec.contact.preferredMethod,
        showEmail: spec.contact.showEmail,
        showPhone: spec.contact.showPhone,
        phone: spec.contact.phone,
        showPortfolio: spec.contact.showPortfolio,
        portfolioContactUrl: spec.contact.portfolioContactUrl,
      },
    });

    const usMap = new Map<string, string>();
    for (const sk of spec.skills) {
      const skillId = skillMap.get(sk.name);
      if (!skillId) continue;
      const us = await prisma.userSkill.create({
        data: {
          userId: user.id,
          skillId,
          proficiency: sk.proficiency,
          experienceDesc: sk.desc,
          relatedLinksJson: JSON.stringify(spec.portfolio.map((p) => p.url)),
        },
      });
      usMap.set(sk.name, us.id);
    }
    userSkillLookup.set(spec.email, usMap);

    for (const p of spec.portfolio) {
      await prisma.portfolioLink.create({
        data: {
          userId: user.id,
          url: p.url,
          title: p.title,
          platform: p.platform,
          inspectionStatus: p.status,
          extractedSummary: p.summary,
          detectedSkillsJson: JSON.stringify(p.detected),
          lastInspectedAt: now,
        },
      });
    }
  }

  // Add realistic CV documents & AI-style assessments for Ayesha, Hamza, and Zainab
  const ayeshaId = createdUsers.get("ayesha.tariq@student.uol.edu.pk")!;
  const ayeshaSkills = userSkillLookup.get("ayesha.tariq@student.uol.edu.pk")!;
  const ayeshaCv = await prisma.cVDocument.create({
    data: {
      userId: ayeshaId,
      originalName: "ayesha-tariq-cv.pdf",
      storagePath: "storage/cvs/seed-ayesha.pdf",
      mimeType: "application/pdf",
      sizeBytes: cvAssets.ayeshaSize,
      extractedText: cvAssets.ayeshaText,
      extractionStatus: "EXTRACTED",
    },
  });
  const ayeshaAssessment = await prisma.cVAssessment.create({
    data: {
      userId: ayeshaId,
      cvDocumentId: ayeshaCv.id,
      providerUsed: "seed-baseline",
      status: "COMPLETED",
      overallSummary:
        "Strong alignment between declared frontend skills and CV project evidence. React, JavaScript, HTML, CSS, and TypeScript are supported across academic projects and GitHub repositories.",
      extractedSkillsJson: JSON.stringify(["JavaScript", "TypeScript", "React", "Next.js", "HTML", "CSS", "SQL"]),
      extractedProjectsJson: JSON.stringify([
        { name: "UOL Computing Society Portal", summary: "Responsive event and registration portal.", technologies: ["React", "TypeScript", "HTML", "CSS"] },
        { name: "Campus Timetable Planner", summary: "Interactive schedule builder.", technologies: ["JavaScript", "Next.js"] },
      ]),
      extractedEducationJson: JSON.stringify(["B.S. Computer Science, University of Lahore"]),
    },
  });
  for (const name of ["JavaScript", "React", "HTML", "CSS", "TypeScript"]) {
    await prisma.evidenceItem.create({
      data: {
        userId: ayeshaId,
        assessmentId: ayeshaAssessment.id,
        userSkillId: ayeshaSkills.get(name),
        claimText: `${name} proficiency`,
        category: "SUPPORTED",
        rationale: `${name} is explicitly demonstrated in the UOL Computing Society Portal and Campus Timetable Planner listed in the CV and portfolio.`,
        sourceType: "COMBINED",
      },
    });
  }

  // Hamza: demonstrates transparent flagging for Advanced React without React CV/portfolio evidence
  const hamzaId = createdUsers.get("hamza.siddiqui@student.uol.edu.pk")!;
  const hamzaSkills = userSkillLookup.get("hamza.siddiqui@student.uol.edu.pk")!;
  const hamzaCv = await prisma.cVDocument.create({
    data: {
      userId: hamzaId,
      originalName: "hamza-siddiqui-cv.pdf",
      storagePath: "storage/cvs/seed-hamza.pdf",
      mimeType: "application/pdf",
      sizeBytes: cvAssets.hamzaSize,
      extractedText: cvAssets.hamzaText,
      extractionStatus: "EXTRACTED",
    },
  });
  const hamzaAssessment = await prisma.cVAssessment.create({
    data: {
      userId: hamzaId,
      cvDocumentId: hamzaCv.id,
      providerUsed: "seed-baseline",
      status: "COMPLETED",
      overallSummary:
        "Python, SQL, and Data Analysis claims are strongly supported by the Lab Attendance Analytics project. The declared Advanced React skill currently lacks supporting project evidence in the CV or portfolio.",
      extractedSkillsJson: JSON.stringify(["Python", "Data Analysis", "SQL", "HTML", "CSS", "JavaScript"]),
      extractedProjectsJson: JSON.stringify([
        { name: "Lab Attendance Analytics", summary: "Python & SQL semester analytics dashboard.", technologies: ["Python", "SQL"] },
        { name: "Society Landing Page", summary: "Static robotics club website.", technologies: ["HTML", "CSS", "JavaScript"] },
      ]),
      extractedEducationJson: JSON.stringify(["B.S. Software Engineering, University of Lahore"]),
    },
  });
  await prisma.evidenceItem.createMany({
    data: [
      {
        userId: hamzaId,
        assessmentId: hamzaAssessment.id,
        userSkillId: hamzaSkills.get("Python"),
        claimText: "ADVANCED Python",
        category: "SUPPORTED",
        rationale: "Supported by Lab Attendance Analytics project in both CV and GitHub repository.",
        sourceType: "COMBINED",
      },
      {
        userId: hamzaId,
        assessmentId: hamzaAssessment.id,
        userSkillId: hamzaSkills.get("Data Analysis"),
        claimText: "INTERMEDIATE Data Analysis",
        category: "SUPPORTED",
        rationale: "Demonstrated through semester attendance analytics workflow.",
        sourceType: "COMBINED",
      },
      {
        userId: hamzaId,
        assessmentId: hamzaAssessment.id,
        userSkillId: hamzaSkills.get("JavaScript"),
        claimText: "INTERMEDIATE JavaScript",
        category: "PARTIALLY_SUPPORTED",
        rationale: "Mentioned in Robotics Club static website; linking the live repository would strengthen evidence.",
        sourceType: "CV",
      },
      {
        userId: hamzaId,
        assessmentId: hamzaAssessment.id,
        userSkillId: hamzaSkills.get("React"),
        claimText: "ADVANCED React",
        category: "INSUFFICIENT_EVIDENCE",
        rationale:
          "Advanced React is declared on the profile, but the uploaded CV and portfolio show HTML, CSS, JavaScript, and Python projects with no visible React project yet. Consider adding a React project link or adjusting proficiency.",
        sourceType: "CV",
      },
    ],
  });

  // Zainab: DOCX CV with blocked Behance link handled neutrally
  const zainabId = createdUsers.get("zainab.mansoor@student.uol.edu.pk")!;
  const zainabSkills = userSkillLookup.get("zainab.mansoor@student.uol.edu.pk")!;
  const zainabCv = await prisma.cVDocument.create({
    data: {
      userId: zainabId,
      originalName: "zainab-mansoor-cv.docx",
      storagePath: "storage/cvs/seed-zainab.docx",
      mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      sizeBytes: cvAssets.zainabSize,
      extractedText: cvAssets.zainabText,
      extractionStatus: "EXTRACTED",
    },
  });
  const zainabAssessment = await prisma.cVAssessment.create({
    data: {
      userId: zainabId,
      cvDocumentId: zainabCv.id,
      providerUsed: "seed-baseline",
      status: "COMPLETED",
      overallSummary:
        "UI/UX Design, Figma, and Graphic Design are supported by academic design case studies in the CV and personal portfolio site. Behance could not be automatically inspected and is not penalized.",
      extractedSkillsJson: JSON.stringify(["UI/UX Design", "Figma", "Graphic Design", "HTML", "CSS"]),
      extractedProjectsJson: JSON.stringify([
        { name: "UOL Research Symposium Identity", summary: "Brand kit and Figma library.", technologies: ["Figma", "Graphic Design"] },
      ]),
      extractedEducationJson: JSON.stringify(["B.F.A. Visual Communication Design, University of Lahore"]),
    },
  });
  for (const name of ["UI/UX Design", "Figma", "Graphic Design"]) {
    await prisma.evidenceItem.create({
      data: {
        userId: zainabId,
        assessmentId: zainabAssessment.id,
        userSkillId: zainabSkills.get(name),
        claimText: `ADVANCED ${name}`,
        category: "SUPPORTED",
        rationale: `Supported by UOL Research Symposium Identity and Student Health Clinic Redesign in CV and portfolio.`,
        sourceType: "COMBINED",
      },
    });
  }

  // Project feedback (Ayesha & Hamza & Saad have feedback; Zainab intentionally has none to show neutral baseline)
  const bilalId = createdUsers.get("bilal.chaudhry@faculty.uol.edu.pk")!;
  const saadId = createdUsers.get("saad.qureshi@cs.uol.edu.pk")!;
  const mehwishId = createdUsers.get("mehwish.raza@student.uol.edu.pk")!;

  await prisma.projectFeedback.createMany({
    data: [
      {
        providerId: ayeshaId,
        authorId: bilalId,
        rating: 5,
        comment: "Delivered a clean, accessible React interface ahead of the symposium deadline.",
      },
      {
        providerId: hamzaId,
        authorId: bilalId,
        rating: 4,
        comment: "Accurate Python attendance scripts and clear documentation.",
      },
      {
        providerId: saadId,
        authorId: ayeshaId,
        rating: 5,
        comment: "Reliable Node.js API design and responsive collaboration.",
      },
    ],
  });

  // Recalculate consistent scores for all users
  for (const userId of createdUsers.values()) {
    await recalculateUserRankings(userId);
  }

  // Sample Tasks
  const task1 = await prisma.task.create({
    data: {
      creatorId: bilalId,
      title: "University Society Website",
      description:
        "Build a responsive informational website and event registration page for the University of Lahore Computing Society.",
      deliverables: "Responsive HTML/CSS/JS or React frontend, event schedule section, and mobile-friendly navigation.",
      deadline: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
      availabilityPref: "AVAILABLE",
      contactPref: "EMAIL",
      status: "OPEN",
      aiExtractedSkillsJson: JSON.stringify(["HTML", "CSS", "JavaScript", "React"]),
      requiredSkills: {
        create: [
          { skillId: skillMap.get("HTML")!, minProficiency: "INTERMEDIATE" },
          { skillId: skillMap.get("CSS")!, minProficiency: "INTERMEDIATE" },
          { skillId: skillMap.get("JavaScript")!, minProficiency: "INTERMEDIATE" },
        ],
      },
    },
  });

  await prisma.task.create({
    data: {
      creatorId: bilalId,
      title: "AI Course Lab Attendance Analyzer",
      description:
        "Create a Python and SQL utility to parse semester lab CSV exports and highlight students needing attendance support.",
      deliverables: "Python script, SQL schema, and concise summary report.",
      deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      availabilityPref: "AVAILABLE",
      contactPref: "EMAIL",
      status: "OPEN",
      aiExtractedSkillsJson: JSON.stringify(["Python", "SQL", "Data Analysis"]),
      requiredSkills: {
        create: [
          { skillId: skillMap.get("Python")!, minProficiency: "INTERMEDIATE" },
          { skillId: skillMap.get("Data Analysis")!, minProficiency: "INTERMEDIATE" },
          { skillId: skillMap.get("SQL")!, minProficiency: "BEGINNER" },
        ],
      },
    },
  });

  await prisma.task.create({
    data: {
      creatorId: ayeshaId,
      title: "Spring Orientation UI Kit & Promo Video",
      description:
        "Design a Figma component kit for our orientation microsite alongside a 60-second highlight reel for student outreach.",
      deliverables: "Figma prototype link, brand graphics, and 1080p orientation promo video.",
      deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      availabilityPref: "ANY",
      contactPref: "EMAIL",
      status: "OPEN",
      aiExtractedSkillsJson: JSON.stringify(["UI/UX Design", "Figma", "Video Editing"]),
      requiredSkills: {
        create: [
          { skillId: skillMap.get("UI/UX Design")!, minProficiency: "INTERMEDIATE" },
          { skillId: skillMap.get("Figma")!, minProficiency: "INTERMEDIATE" },
          { skillId: skillMap.get("Video Editing")!, minProficiency: "INTERMEDIATE" },
        ],
      },
    },
  });

  // Pre-seed match results for Task 1 so /tasks/[id] immediately demonstrates matching
  await prisma.matchResult.createMany({
    data: [
      {
        taskId: task1.id,
        providerId: ayeshaId,
        matchScore: 93.4,
        skillMatchScore: 95,
        portfolioEvidenceScore: 96,
        cvEvidenceScore: 95,
        feedbackScore: 100,
        availabilityScore: 100,
        hasFeedback: true,
        matchedSkillsJson: JSON.stringify(["HTML", "CSS", "JavaScript"]),
        missingSkillsJson: JSON.stringify([]),
        providerUsed: "seed-baseline",
        explanation:
          "Strong match across HTML, CSS, and JavaScript with inspected GitHub and live demo projects, verified CV evidence, 5-star faculty feedback, and immediate availability.",
      },
      {
        taskId: task1.id,
        providerId: zainabId,
        matchScore: 76.2,
        skillMatchScore: 71,
        portfolioEvidenceScore: 90,
        cvEvidenceScore: 72,
        feedbackScore: 75,
        availabilityScore: 100,
        hasFeedback: false,
        matchedSkillsJson: JSON.stringify(["HTML", "CSS"]),
        missingSkillsJson: JSON.stringify(["JavaScript"]),
        providerUsed: "seed-baseline",
        explanation:
          "Matches HTML and CSS with a live portfolio demo and available schedule; neutral feedback baseline applied as no prior project feedback is recorded yet.",
      },
      {
        taskId: task1.id,
        providerId: hamzaId,
        matchScore: 74.8,
        skillMatchScore: 78,
        portfolioEvidenceScore: 52,
        cvEvidenceScore: 72,
        feedbackScore: 83,
        availabilityScore: 100,
        hasFeedback: true,
        matchedSkillsJson: JSON.stringify(["JavaScript"]),
        missingSkillsJson: JSON.stringify(["HTML", "CSS"]),
        providerUsed: "seed-baseline",
        explanation:
          "Matches JavaScript with CV mention of a static society website and positive feedback, though HTML/CSS skills are not explicitly added to his SkillBridge profile.",
      },
    ],
  });

  // Notifications
  await prisma.notification.createMany({
    data: [
      {
        userId: ayeshaId,
        type: "MATCH",
        title: "New Task Match: University Society Website",
        message: "You scored 93.4/100 as a top recommended provider for Dr. Bilal Chaudhry's task.",
        linkUrl: `/tasks/${task1.id}`,
      },
      {
        userId: hamzaId,
        type: "ASSESSMENT",
        title: "CV Assessment Ready",
        message:
          "Your CV analysis completed. Python and Data Analysis are supported; consider adding a React project link to strengthen your Advanced React claim.",
        linkUrl: `/profile/${hamzaId}`,
      },
      {
        userId: mehwishId,
        type: "OPPORTUNITY",
        title: "New Media Opportunity Posted",
        message: "Spring Orientation UI Kit & Promo Video is looking for Video Editing skills.",
        linkUrl: "/tasks",
      },
    ],
  });

  console.log("Seed completed successfully. Demo login password: DemoUser@2026");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
