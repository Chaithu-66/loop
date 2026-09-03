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

  // Create demo workspace
  const workspace = await prisma.workspace.create({
    data: {
      name: "LOOP Demo Workspace",
    },
  });

  console.log("Created workspace:", workspace.name);

  // Create three demo users
  const users = await prisma.user.createMany({
    data: [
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
    ],
  });

  console.log("Created users:", users.count);

  // Create 150 realistic feedback records
  const feedbackData = [];

  for (let i = 0; i < 150; i++) {
    const template = feedbackTemplates[i % feedbackTemplates.length];

    const [feedbackText, channel, sentiment, theme] = template;

    const variation = Math.floor(i / feedbackTemplates.length);

    feedbackData.push({
      customerName: `Demo Customer ${i + 1}`,
      feedback:
        variation === 0
          ? feedbackText
          : `${feedbackText} This was feedback from customer group ${variation + 1}.`,
      sentiment,
      theme,
      channel,
      status:
        i % 5 === 0
          ? "ACTIONED"
          : i % 3 === 0
            ? "REVIEWED"
            : "NEW",
      workspaceId: workspace.id,
      createdAt: new Date(Date.now() - (150 - i) * 24 * 60 * 60 * 1000),
    });
  }

  const feedback = await prisma.feedback.createMany({
    data: feedbackData,
  });

  console.log("Created feedback records:", feedback.count);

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