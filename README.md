# LOOP – AI Customer Feedback Intelligence Platform

LOOP is a corporate-style AI-powered customer feedback intelligence platform that helps organizations collect, analyze, classify, and understand customer feedback from multiple channels.

The platform provides role-based access, feedback management, AI-powered insights, theme analysis, Ask LOOP conversational analytics, and Voice-of-Customer reporting.

---

## 🚀 Live Demo

Live Application:

https://loop-1lqfyqes2-loop-project1.vercel.app

GitHub Repository:

https://github.com/Chaithu-66/loop

---

## 📌 Key Features

### 1. Authentication & Role-Based Access Control

LOOP supports three user roles:

- **Admin**
  - Full access to the platform
  - Manage workspace members
  - Manage user roles
  - Manage feedback
  - Generate reports

- **Analyst**
  - View and analyze feedback
  - Add feedback
  - Upload CSV feedback
  - Simulate feedback channels
  - Use AI analytics
  - Generate Voice-of-Customer reports

- **Viewer**
  - Read-only access
  - View dashboard and feedback
  - Cannot modify feedback
  - Cannot manage workspace members

---

## 📊 Dashboard

The dashboard provides an overview of customer feedback including:

- Total feedback
- Positive feedback
- Negative feedback
- Neutral feedback
- Feedback trends
- Theme distribution
- Recent feedback

---

## 📥 Feedback Ingestion

LOOP supports multiple feedback ingestion methods:

### Single Feedback

Users can manually submit individual customer feedback.

### CSV Bulk Upload

Multiple feedback records can be uploaded using a CSV file.

### Simulated Channel

A simulated feedback channel is provided to demonstrate automated feedback ingestion.

New feedback can be classified using the AI analysis workflow.

---

## 📋 Feedback Inbox

The Feedback Inbox provides:

- Feedback search
- Pagination
- Sentiment filtering
- Status filtering
- Feedback status management
- Customer feedback viewing

Feedback statuses include:

- NEW
- REVIEWED
- ACTIONED

---

## 🤖 AI Features

### AI Feedback Classification

LOOP analyzes customer feedback and identifies:

- Sentiment
- Theme
- Feedback category

The platform uses Google's Gemini model for AI-powered analysis with fallback logic for reliable operation.

### Theme Trends

Theme Trends analyzes recurring customer concerns and provides:

- Theme counts
- Theme percentages
- Sentiment distribution
- Recent theme activity
- Theme drill-down

### Ask LOOP

Ask LOOP is a conversational AI feature that allows users to ask questions about customer feedback.

Example questions:

- What are the main customer complaints?
- What are customers saying about support?
- Which themes are most common?
- What are the major negative feedback areas?

Answers are grounded in the feedback data available within the user's workspace.

### Voice of Customer

The Voice-of-Customer module generates an AI-assisted summary of customer feedback.

Reports include customer insights and can be saved for later reference.

Reports can also be exported as PDF documents.

---

## 🔐 Security & Multi-Tenancy

LOOP follows workspace-based data isolation.

Each feedback record is associated with a workspace.

API routes verify:

- Authentication
- User role
- Workspace scope
- Authorization before performing protected operations

This prevents users from accessing data belonging to another workspace.

---

## 🛠️ Technology Stack

### Frontend

- Next.js
- React
- TypeScript
- Tailwind CSS
- Recharts

### Backend

- Next.js App Router
- Next.js API Routes
- TypeScript
- Prisma ORM

### Database

- PostgreSQL
- Neon PostgreSQL

### AI

- Google Gemini
- Gemini API
- AI-powered sentiment and theme classification
- Grounded feedback analysis

### Authentication & Security

- Custom authentication
- bcrypt password hashing
- Role-Based Access Control
- Workspace-level authorization

### Deployment

- Vercel
- Neon PostgreSQL

### Other Libraries

- jsPDF
- bcryptjs
- Prisma PostgreSQL adapter

---

## 🗄️ Database Models

The application uses Prisma with PostgreSQL.

Main models include:

- Workspace
- User
- Feedback
- Report

Feedback records contain information such as:

- Customer name
- Feedback text
- Sentiment
- Theme
- Channel
- Status
- Workspace
- Creation date

---

## 👥 Demo Credentials

The deployed application contains demo users for testing.

### Admin

Email:

admin@loopdemo.com

Password:

Demo@12345

### Analyst

Email:

analyst@loopdemo.com

Password:

Demo@12345

### Viewer

Email:

viewer@loopdemo.com

Password:

Demo@12345

---

## 🌱 Demo Data

The demo database contains:

- 1 demo workspace
- 3 demo users
- 150 customer feedback records
- Multiple feedback channels
- Multiple sentiments
- Multiple themes
- Different feedback statuses

---

## 💻 Local Development

### 1. Clone the repository

```bash
git clone https://github.com/Chaithu-66/loop.git