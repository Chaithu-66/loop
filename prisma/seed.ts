import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({
  adapter,
});

const feedbackTemplates = [
  ["The onboarding process was smooth and easy to understand.", "Website", "Positive", "Onboarding"],
  ["I had trouble understanding the first setup screen.", "Website", "Negative", "Onboarding"],
  ["The dashboard is clean and easy to navigate.", "Web App", "Positive", "Dashboard"],
  ["The dashboard takes too long to load sometimes.", "Web App", "Negative", "Performance"],
  ["Customer support responded very quickly.", "Support", "Positive", "Support"],
  ["I waited too long for a response from support.", "Support", "Negative", "Support"],
  ["The mobile experience is excellent.", "Mobile", "Positive", "Mobile Experience"],
  ["The mobile layout needs improvement.", "Mobile", "Negative", "Mobile Experience"],
  ["The new export feature saves me a lot of time.", "Community", "Positive", "Export"],
  ["Exporting reports failed on my first attempt.", "Community", "Negative", "Export"],
  ["The pricing is reasonable for the features.", "Survey", "Positive", "Pricing"],
  ["The pricing is too expensive for small teams.", "Survey", "Negative", "Pricing"],
  ["I love how quickly pages load.", "Website", "Positive", "Performance"],
  ["Pages become slow when there is a lot of data.", "Web App", "Negative", "Performance"],
  ["The search feature works really well.", "Web App", "Positive", "Search"],
  ["Search results were not relevant to my query.", "Web App", "Negative", "Search"],
  ["Adding feedback is very simple.", "Web App", "Positive", "Feedback"],
  ["The feedback form could be more intuitive.", "Web App", "Negative", "Feedback"],
  ["The reports give useful insights.", "Survey", "Positive", "Reports"],
  ["The reports need more detailed information.", "Survey", "Negative", "Reports"],
];

async function main() {
  console.log("Starting LOOP database seed...");

  const passwordHash = await bcrypt.hash("Demo@12345", 10);

  // Find existing demo workspace or create it
  let workspace = await prisma.workspace.findFirst({
    where: {
      name: "LOOP Demo Workspace",
    },
  });

  if (!workspace) {
    workspace = await prisma.workspace.create({
      data: {
        name: "LOOP Demo Workspace",
      },
    });

    console.log("Created workspace:", workspace.name);
  } else {
    console.log("Using existing workspace:", workspace.name);
  }

  // Create demo users only if they do not already exist
  const demoUsers = [
    {
      name: "Demo Admin",
      email: "admin@loopdemo.com",
      password: passwordHash,
      role: "ADMIN",
      workspaceId: workspace.id,
    },
    {
      name: "Demo Analyst",
      email: "analyst@loopdemo.com",
      password: passwordHash,
      role: "ANALYST",
      workspaceId: workspace.id,
    },
    {
      name: "Demo Viewer",
      email: "viewer@loopdemo.com",
      password: passwordHash,
      role: "VIEWER",
      workspaceId: workspace.id,
    },
  ];

  let createdUsers = 0;

  for (const user of demoUsers) {
    const existingUser = await prisma.user.findUnique({
      where: {
        email: user.email,
      },
    });

    if (!existingUser) {
      await prisma.user.create({
        data: user,
      });

      createdUsers++;
      console.log("Created user:", user.email);
    } else {
      console.log("User already exists:", user.email);
    }
  }

  console.log("New users created:", createdUsers);

  // Check how many feedback records already exist
  const existingFeedbackCount = await prisma.feedback.count({
    where: {
      workspaceId: workspace.id,
    },
  });

  // Only create demo feedback if this workspace has less than 150 records
  if (existingFeedbackCount < 150) {
    const feedbackData = [];

    const recordsToCreate = 150 - existingFeedbackCount;

    for (let i = 0; i < recordsToCreate; i++) {
      const templateIndex =
        (existingFeedbackCount + i) % feedbackTemplates.length;

      const template = feedbackTemplates[templateIndex];

      const [feedbackText, channel, sentiment, theme] = template;

      const variation = Math.floor(
        (existingFeedbackCount + i) / feedbackTemplates.length,
      );

      feedbackData.push({
        customerName: `Demo Customer ${existingFeedbackCount + i + 1}`,
        feedback:
          variation === 0
            ? feedbackText
            : `${feedbackText} This was feedback from customer group ${variation + 1}.`,
        sentiment,
        theme,
        channel,
        status:
          (existingFeedbackCount + i) % 5 === 0
            ? "ACTIONED"
            : (existingFeedbackCount + i) % 3 === 0
              ? "REVIEWED"
              : "NEW",
        workspaceId: workspace.id,
        createdAt: new Date(
          Date.now() -
            (150 - (existingFeedbackCount + i)) *
              24 *
              60 *
              60 *
              1000,
        ),
      });
    }

    const feedback = await prisma.feedback.createMany({
      data: feedbackData,
    });

    console.log("Created new feedback records:", feedback.count);
  } else {
    console.log(
      "Demo workspace already has 150 or more feedback records. No new feedback created.",
    );
  }

  console.log("");
  console.log("=================================");
  console.log("LOOP SEED COMPLETED SUCCESSFULLY");
  console.log("=================================");
  console.log("");
  console.log("Demo Admin:");
  console.log("Email: admin@loopdemo.com");
  console.log("Password: Demo@12345");
  console.log("");
  console.log("Demo Analyst:");
  console.log("Email: analyst@loopdemo.com");
  console.log("Password: Demo@12345");
  console.log("");
  console.log("Demo Viewer:");
  console.log("Email: viewer@loopdemo.com");
  console.log("Password: Demo@12345");
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });