# Product Requirements Document: Zenith ERP

**Author:** Gemini AI
**Status:** Living Document
**Version:** 2.6

---

## 1. Introduction & Problem Statement

### 1.1. Problem

Large enterprises with multiple subsidiaries or divisions (e.g., Zenith Holdings Group) struggle with fragmented operational management. Critical information about clients, ongoing projects, staff, and tasks is often siloed in disparate spreadsheets, legacy systems, or different departments. This leads to inefficiency, poor resource allocation, project delays, and increased operational costs. There is no single source of truth, performing bulk updates is manual and error-prone, and auditing changes is nearly impossible. Furthermore, there is no self-service way for new companies to join the platform.

### 1.2. Proposed Solution

**Zenith ERP** is a web-based, AI-enhanced platform designed to solve this problem. It provides a centralized, modular system for managing all core business operations. The system's core innovation is an **AI Copilot**, which allows users to perform complex data operations and strategic planning—such as bulk updates from a CSV file or breaking down a project into sub-tasks—using natural language commands, drastically reducing manual effort and errors. The platform will also support a public-facing, self-service onboarding flow for new tenants.

---

## 2. Goals & Objectives

*   **Centralize Operational Data:** Create a single, reliable source of truth for all clients, projects, staff, and tasks across the organization.
*   **Simplify Data Management:** Enable non-technical users to perform complex CRUD (Create, Read, Update, Delete) operations easily.
*   **Enable Self-Service Onboarding:** Allow new companies to sign up and start using the platform without manual intervention from the app owner.
*   **Enhance Efficiency:** Reduce the time and effort required to manage projects and allocate resources.
*   **Improve Decision Making:** Provide clear, up-to-date visibility into all aspects of the business, including financial performance.
*   **Ensure Accountability:** Implement a robust audit trail for all data modifications, including deletions.

---

## 3. User Personas

### 3.1. Admin (e.g., Alice, Operations Manager)

*   **Role:** Manages the overall resource pool and projects for a company. Responsible for data integrity and system configuration for her specific company.
*   **Goals:**
    *   Maintain an accurate record of all business activities.
    *   Quickly add new clients or projects, potentially by uploading spreadsheets.
    *   Invite and manage her own team members.
    *   Delegate tasks while maintaining oversight.
    *   Review audit logs to track all changes, including deletions.
    *   Analyze project profitability and overall financial health.
*   **Frustrations:** Wasting time consolidating spreadsheets; fixing data entry errors made by others; lack of visibility into who changed what; inability to easily see financial performance.

### 3.2. Member (e.g., Mark, Project Manager)

*   **Role:** A team member who needs to view and sometimes update information to plan projects or complete tasks within their assigned company.
*   **Goals:**
    *   Quickly find client information.
    *   Check the status of projects and tasks.
    *   View staff availability and assignments.
*   **Frustrations:** Working with outdated information; having to ask managers for simple data lookups.

---

## 4. Feature Requirements

### 4.1. Authentication & Authorization

*   **User Login:** Secure login page for users.
*   **Role System:** At least two roles: `Admin` and `Member`.
*   **Permissions:**
    *   Admins have full CRUD access to all data and can manage company settings for their own company.
    *   Members have read-only access to most data, with potential for limited write access on specific modules like Tasks.

### 4.2. Core ERP Modules

A unified dashboard with a clear navigation to access all core business modules.

*   **4.2.1. Clients:** A complete CRM module to manage all client information, including contacts, status, and history.
*   **4.2.2. Projects:** A project management module to track project bios, budgets, timelines, teams, and status.
*   **4.2.3. HR (Staff):** A human resources module to manage all staff member profiles, including personal, employment, and compensation details.
*   **4.2.4. Task Management:** A comprehensive task tracking system with features for assigning tasks, setting deadlines, monitoring progress, and linking tasks to projects.
*   **Multiple View Modes:** Within each module, users can switch between a `List` view, a `Grid` view, a `Kanban` board view, and a `Gantt` chart view (for projects/tasks).

### 4.3. AI Copilot

*   **Conversational Interface:** A chat modal for interacting with the AI.
*   **Natural Language Understanding:** Users can make requests in plain English.
*   **File Analysis:** The AI must be able to process uploaded files (starting with CSV, PNG, JPG) to understand data.
*   **CRUD Proposals:** The AI will analyze requests and generate a structured plan of CRUD operations for the user to review.
*   **Task Planning & Breakdown:** The AI can take a high-level task and propose a series of smaller, actionable sub-tasks.
*   **Action Confirmation:** Admins can approve the AI's proposed changes with a single click.

### 4.4. Multi-Company Dashboard

*   **Company Switcher:** Users belonging to multiple companies can easily switch between them.
*   **Scoped Data:** All data is scoped to the currently selected company.

### 4.5. Financials & Reporting Module

*   **Requirement:** A dedicated page for high-level financial reporting and auditing.
*   **4.5.1. Financial Overview:**
    *   Display key performance indicators (KPIs) like Total Potential Revenue, Total Payroll Expenses, and Net Potential.
    *   A visual chart to compare the profitability of each project (Budget vs. Actual Cost).
    *   A visual chart showing the total revenue generated per client.
*   **4.5.2. Audit Trail:**
    *   The system must log all create, update, and **delete** operations across Clients, Projects, Staff, and Tasks.
    *   Logs must be easily filterable and searchable.
    *   Logs must capture the timestamp, a human-readable description of the change, and the actor (e.g., `admin@zenith.com` or `AI (Approved by admin@zenith.com)`).

### 4.6. Tenant Onboarding

*   **Public Sign Up Page:** A publicly accessible page for new users to create an account.
*   **User Account Creation:** Users sign up with an email and password, which creates a new user record in the system.
*   **Company Creation Flow:** After signing up, the user is immediately prompted to create their company by providing a company name.
*   **Subscription Selection (Optional):** The flow should accommodate a step for selecting a subscription plan (e.g., Free, Pro).
*   **Automatic Admin Assignment:** Upon company creation, the creating user is automatically assigned as the 'Admin' for that new company in the `company_members` table.
*   **First Login Experience:** The new admin is logged in and directed to the dashboard for their new, empty company, ready to start configuring settings and inviting team members.

---

## 5. Non-Functional Requirements

*   **Security:** Data must be securely stored and accessed. All data access should be governed by Row-Level Security policies to ensure multi-tenancy.
*   **Performance:** The UI must be fast and responsive, capable of handling thousands of records without degradation. Expensive calculations and data processing should be optimized, and component rendering should be efficient.
*   **Usability:** The interface should be clean, modern, and intuitive.
*   **Scalability:** The application architecture and database schema must be designed to support a growing number of users, companies, and data without requiring significant re-engineering. The system follows an evolutionary architecture, starting as a modular monolith to ensure rapid development, with a clear path to adopt a microservices model for specific modules as scale demands. This phased approach ensures long-term scalability is built-in without introducing premature complexity.
*   **Data Integrity:** The database schema must enforce data consistency through the use of foreign keys, type constraints (enums), and non-null requirements where appropriate.

### 5.1. Design & UX Principles

*   **Iterative Development:** The application will be developed iteratively, with a primary focus on creating a clean, intuitive, and professional UI.
*   **Living Requirements:** UI/UX decisions will be discussed, refined, and documented as a core part of the development process. Requirements in this document can be updated to reflect design evolution.