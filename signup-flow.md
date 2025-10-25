# Zenith ERP Signup Flow & Tenant Management

This document explains the distinction between the **App Owner** (the entity deploying and managing the Zenith ERP instance) and a **Tenant Admin** (a customer using the application), and details the ideal user flow for a new tenant to onboard themselves onto the platform.

## 1. Role Distinction: App Owner vs. Tenant Admin

It is crucial to distinguish between the two primary administrative roles in this multi-tenant SaaS application.

### 1.1. The App Owner (You)

The App Owner is responsible for the entire infrastructure and core configuration of the Zenith ERP service.

*   **Responsibilities:**
    *   Deploying the application code.
    *   Setting up and managing the Supabase database.
    *   Configuring the core API keys (Supabase URL and Anon Key) via the initial **`Setup` Page**. This is a one-time setup for the entire application instance.
*   **Control Level:** Infrastructure. The App Owner has complete control over the database, can add or remove tenants manually if needed, and manages the application's global settings.
*   **Visibility:** The App Owner is the only user who should ever see the initial `Setup` page.

### 1.2. The Tenant Admin (Your Customer)

A Tenant Admin is the primary user for a specific company that has signed up to use Zenith ERP (e.g., 'SEVEN STARS', 'Innovate Corp').

*   **Responsibilities:**
    *   Managing their own company's data (clients, projects, etc.).
    *   Configuring settings specific to their company (name, logo, theme color).
    *   Inviting, managing roles for, and removing their own team members from the **Company Settings -> Members** page.
*   **Control Level:** Application (scoped to their own company).
*   **Visibility:** A Tenant Admin **will never** see the core Supabase API key configuration. Their administrative access is strictly limited to the data and users within their own company, enforced by the database's Row-Level Security.

## 2. New Tenant Onboarding Flow

To evolve Zenith ERP into a scalable, self-service product, the following onboarding flow should be implemented. The current database schema is already built to support this process.

---

### Step 1: Public "Sign Up" Page

*   **Current State:** The app currently only has a "Login" page.
*   **Required Change:** A new "Sign Up" page needs to be created. This page will be publicly accessible to any new potential customer.

### Step 2: Create the User Account

*   A new user (e.g., `ceo@newcompany.com`) enters their email and a password on the Sign Up page.
*   **System Action:** This creates a new entry in the `auth.users` table and a corresponding profile in our `public.users` table.
*   **Result:** At this point, the user exists in the system but is not yet associated with any company.

### Step 3: Create the Company Record

*   **User Flow:** Immediately after successfully signing up, the user is redirected to a "Create Your Company" page.
*   The user enters their company's name (e.g., "Innovate Corp").
*   **System Action:** This creates a new record in the `public.companies` table.

### Step 4 (Optional): Subscription Selection

*   **User Flow:** This is the ideal point to integrate a subscription model. The user could be presented with different plans ('Free', 'Pro', 'Enterprise').
*   **System Action:** The chosen plan is saved in the new company's record in the `subscription_tier` column. This step would typically involve integration with a payment provider like Stripe.

### Step 5: Link User and Company (The Crucial Step)

*   **System Action:** Once the company is created, the system performs the most critical step automatically and in the background. It creates a new record in the `public.company_members` table.
*   This new record links the `user_id` from Step 2 to the `company_id` from Step 3.
*   The user's `role` in this new record is set to **'Admin'**.

### Step 6: First Login & Onboarding

*   **User Flow:** The user is now fully set up and is automatically logged in and redirected to the main application layout.
*   **System Action:** The application queries the `company_members` table, sees that the user is an 'Admin' for "Innovate Corp," and loads the dashboard for their brand-new, empty company.
*   **Result:** The new Tenant Admin can immediately begin using the application, starting with navigating to **Company Settings -> Members** to invite their team.

This flow provides a seamless, professional, and scalable way to onboard new customers without requiring any manual intervention from the App Owner.