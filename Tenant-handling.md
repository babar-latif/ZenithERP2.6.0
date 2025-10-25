# Multi-Tenancy and Subscription Handling in Zenith ERP

This document outlines the architecture and strategy for implementing multi-tenancy and subscription management within the Zenith ERP application. This is a critical step in evolving a single-user application into a scalable, enterprise-ready platform.

Handling multi-tenancy and subscriptions is fundamental to serving multiple distinct customers (or internal companies) from a single instance of your application while ensuring their data remains completely separate and secure.

## 1. The "Know": How the System Identifies Tenants

The foundation of multi-tenancy is data architecture. We need a way to stamp every piece of data with an "owner" identifier.

*   **New `companies` Table:** A new primary table, `companies`, acts as our tenant directory. This table stores information about each distinct company using the ERP, including their subscription details.
*   **New `company_id` Column:** A `company_id` column has been added to every major data table (`clients`, `projects`, `staff`, `tasks`, etc.). This foreign key links every single record back to a specific tenant in the `companies` table. This is how we "know" who owns what.
*   **New `company_members` Table:** A user might belong to more than one company. A new join table, `company_members`, now manages this many-to-many relationship, defining which users have access to which tenants and what their role is (e.g., 'Admin' or 'Member').

## 2. The "Handle": How the System Enforces Tenancy

Knowing who owns the data isn't enough; we must rigorously enforce separation. This is handled at multiple layers:

### Database Layer (The Most Secure)

*   **Row-Level Security (RLS):** RLS policies have been implemented in the Supabase (PostgreSQL) schema. RLS is a powerful feature that acts as a gatekeeper at the database level.
*   The policy essentially states: "A user can only see, edit, or delete a row if that row's `company_id` matches one of the companies they are a member of."
*   This is the most critical security measure, as it makes it **impossible** for one tenant's data to leak to another, even in the case of a bug in the frontend application.

### Application Layer (The User Experience)

*   **Scoped Login:** When a user logs in, the application now fetches not only their user profile but also the list of companies they are authorized to access.
*   **Company Context:** The application maintains a `currentCompany` in its global state. All data displayed is filtered to belong only to this currently selected company.
*   **Company Switcher:** A new dropdown menu has been added to the main header, allowing users who belong to multiple companies to seamlessly switch between their different tenant contexts.
*   **Scoped Data Creation:** When a new record (like a client or project) is created, the application automatically injects the `company_id` of the currently active company, ensuring all new data is correctly owned.

## 3. Handling Subscriptions

The new `companies` table is designed to manage subscriptions:

*   **Subscription Tiers:** The table includes `subscription_tier` ('Free', 'Pro', 'Enterprise') and `subscription_status` ('active', 'past_due') columns.
*   **Feature Gating:** The application can now use this information to enable or disable features. For example, an admin from a company on a "Pro" subscription might see the "Financial Reporting" module, while a "Free" tier user would not. This logic can be easily extended to control access to any feature based on the tenant's subscription plan.

## 4. Onboarding Process

The multi-tenant architecture directly supports a self-service onboarding flow for new customers (tenants). The process is as follows:

1.  **Sign Up:** A new user creates an account on a public-facing page. This creates an entry in `auth.users` and a corresponding profile in `public.users`.
2.  **Company Creation:** The user is then prompted to create their company. This action inserts a new record into the `public.companies` table.
3.  **Linking User to Company:** Crucially, a new record is then created in the `public.company_members` table. This record links the new user's ID to the new company's ID and assigns them the `role` of **'Admin'**.

This process ensures that the first user for a new company automatically becomes its administrator, capable of managing the company's data and inviting other team members.

By implementing this architecture, Zenith ERP is transformed into a true multi-tenant, subscription-aware platform, ready for scalable and secure growth.