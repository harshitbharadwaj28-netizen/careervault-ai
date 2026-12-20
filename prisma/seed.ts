import { PrismaClient, ExperienceType, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const adminEmail = (
    process.env.ADMIN_SEED_EMAIL || "admin@careervault.local"
  )
    .trim()
    .toLowerCase();
  const adminPassword =
    process.env.ADMIN_SEED_PASSWORD || "AdminPassword123!";
  const adminHash = await bcrypt.hash(adminPassword, 12);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      role: Role.ADMIN,
    },
    create: {
      email: adminEmail,
      passwordHash: adminHash,
      role: Role.ADMIN,
      name: "System Administrator",
      headline: "CareerVault AI Administrator",
      location: "Noida, India",
    },
  });

  const demoEmail = "demo@careervault.local";
  const demoHash = await bcrypt.hash("DemoStudent123!", 12);

  const demoUser = await prisma.user.upsert({
    where: { email: demoEmail },
    update: {},
    create: {
      email: demoEmail,
      passwordHash: demoHash,
      role: Role.USER,
      name: "Aarav Sharma",
      headline: "Full-Stack Web Developer | React, Next.js, Node.js & PostgreSQL",
      phone: "+91 98765 43210",
      location: "Bengaluru, India",
      linkedinUrl: "https://linkedin.com/in/aarav-sharma-dev",
      githubUrl: "https://github.com/aarav-sharma-dev",
      portfolioUrl: "https://aaravsharma.dev",
    },
  });

  // Idempotent seed check for demo profile details
  const existingEdCount = await prisma.education.count({
    where: { userId: demoUser.id },
  });
  if (existingEdCount === 0) {
    await prisma.education.createMany({
      data: [
        {
          userId: demoUser.id,
          institution: "Amity University Online",
          degree: "Bachelor of Computer Applications (BCA)",
          fieldOfStudy: "Computer Applications & Software Engineering",
          startYear: 2023,
          endYear: 2026,
          grade: "8.9 CGPA",
        },
      ],
    });
  }

  const existingCertCount = await prisma.certification.count({
    where: { userId: demoUser.id },
  });
  if (existingCertCount === 0) {
    await prisma.certification.createMany({
      data: [
        {
          userId: demoUser.id,
          title: "Meta Front-End Developer Professional Certificate",
          issuer: "Coursera / Meta",
          issueDate: "Aug 2025",
          credentialUrl: "https://coursera.org/verify/demo-meta-fe",
        },
        {
          userId: demoUser.id,
          title: "PostgreSQL & Relational Database Design",
          issuer: "freeCodeCamp",
          issueDate: "Jan 2026",
          credentialUrl: "https://freecodecamp.org/certification/demo-sql",
        },
      ],
    });
  }

  const existingExpCount = await prisma.experience.count({
    where: { userId: demoUser.id },
  });
  if (existingExpCount === 0) {
    const internExp = await prisma.experience.create({
      data: {
        userId: demoUser.id,
        type: ExperienceType.INTERN,
        title: "Full-Stack Engineering Intern",
        organization: "Kinetix Cloud Labs",
        location: "Remote",
        startDate: "May 2025",
        endDate: "Aug 2025",
        isCurrent: false,
        url: "https://kinetixcloud.example.com",
      },
    });

    await prisma.workBullet.createMany({
      data: [
        {
          experienceId: internExp.id,
          actionText:
            "Built a role-based inventory analytics dashboard using React, TypeScript, and Tailwind CSS with real-time filter controls",
          metricText: "Reduced manual stock-checking time by 40% across 12 regional stores",
          skillTags: ["React", "TypeScript", "Tailwind CSS", "Frontend", "REST API"],
          embedding: [],
        },
        {
          experienceId: internExp.id,
          actionText:
            "Optimized slow PostgreSQL order-tracking queries using composite B-tree indexes and Prisma select projections",
          metricText: "Cut p95 API latency from 680ms to 145ms under 200 concurrent users",
          skillTags: ["PostgreSQL", "SQL", "Prisma", "Node.js", "Backend", "Performance"],
          embedding: [],
        },
        {
          experienceId: internExp.id,
          actionText:
            "Designed secure Node.js REST API endpoints with Zod schema validation and HttpOnly JWT session authentication",
          metricText: "Blocked 100% of unauthorized cross-tenant requests in internal QA audits",
          skillTags: ["Node.js", "REST API", "JWT", "Security", "Zod", "Backend"],
          embedding: [],
        },
        {
          experienceId: internExp.id,
          actionText:
            "Collaborated with design leads to create social media event banners and promotional slide decks for quarterly townhalls",
          metricText: "Delivered 18 visual assets ahead of schedule",
          skillTags: ["Canva", "Graphic Design", "Presentations"],
          embedding: [],
        },
      ],
    });

    const project1 = await prisma.experience.create({
      data: {
        userId: demoUser.id,
        type: ExperienceType.PROJECT,
        title: "ShopPulse — Multi-Vendor E-Commerce Platform",
        organization: "Academic Capstone Project",
        location: "Bengaluru, India",
        startDate: "Sep 2025",
        endDate: "Dec 2025",
        isCurrent: false,
        url: "https://github.com/aarav-sharma-dev/shoppulse",
      },
    });

    await prisma.workBullet.createMany({
      data: [
        {
          experienceId: project1.id,
          actionText:
            "Architected a full-stack Next.js App Router storefront with server-side rendering, responsive product grids, and accessible cart drawers",
          metricText: "Achieved 96 Lighthouse performance score and cut First Contentful Paint by 35%",
          skillTags: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Frontend", "Accessibility"],
          embedding: [],
        },
        {
          experienceId: project1.id,
          actionText:
            "Modeled a 3NF PostgreSQL database schema for orders, payouts, and inventory transactions using Prisma ORM",
          metricText: "Handled 5,000+ simulated checkout orders with zero stock race conditions",
          skillTags: ["PostgreSQL", "Prisma", "SQL", "Database Design", "Backend"],
          embedding: [],
        },
        {
          experienceId: project1.id,
          actionText:
            "Implemented automated unit and API integration test suites using Vitest across checkout and coupon workflows",
          metricText: "Reached 88% critical-path test coverage across 42 automated test cases",
          skillTags: ["Vitest", "Testing", "TypeScript", "QA", "CI/CD"],
          embedding: [],
        },
        {
          experienceId: project1.id,
          actionText:
            "Integrated GitHub Actions CI pipeline for automated linting, TypeScript checks, and preview deployments on Vercel",
          metricText: "Eliminated broken main-branch merges across 60+ pull requests",
          skillTags: ["Git", "GitHub Actions", "CI/CD", "Vercel", "DevOps"],
          embedding: [],
        },
      ],
    });

    const project2 = await prisma.experience.create({
      data: {
        userId: demoUser.id,
        type: ExperienceType.PROJECT,
        title: "FinTrack — Personal Expense & SQL Reporting Tool",
        organization: "Personal Open-Source Project",
        location: "Remote",
        startDate: "Jan 2026",
        isCurrent: true,
        url: "https://github.com/aarav-sharma-dev/fintrack",
      },
    });

    await prisma.workBullet.createMany({
      data: [
        {
          experienceId: project2.id,
          actionText:
            "Developed SQL aggregation queries and monthly cash-flow summary views with interactive drill-down charts in React",
          metricText: "Processed 10,000+ transaction rows in under 120ms per report",
          skillTags: ["SQL", "PostgreSQL", "Data Analysis", "React", "Reporting"],
          embedding: [],
        },
        {
          experienceId: project2.id,
          actionText:
            "Built RFC-4180 compliant CSV export endpoints with automated data validation and spreadsheet formula-injection protection",
          metricText: "Enabled one-click financial statement exports for 150+ beta testers",
          skillTags: ["Node.js", "TypeScript", "CSV", "Security", "Backend"],
          embedding: [],
        },
        {
          experienceId: project2.id,
          actionText:
            "Created responsive mobile-first budgeting forms with instant client-side validation and keyboard-accessible modals",
          metricText: "Improved mobile form completion rate by 28% during usability testing",
          skillTags: ["React", "Tailwind CSS", "UI/UX", "Accessibility", "Frontend"],
          embedding: [],
        },
        {
          experienceId: project2.id,
          actionText:
            "Coordinated weekly college tech-club coding workshops and mentored junior students on Git branching workflows",
          metricText: "Mentored 35+ first-year students across 6 hands-on sessions",
          skillTags: ["Mentoring", "Git", "Communication", "Leadership"],
          embedding: [],
        },
      ],
    });
  }

  console.log("Seed completed successfully (Admin + Demo Student ready).");
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
