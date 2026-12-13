# RevenueOS – Universal AI-Powered Sales Operating System

## 1. Project overview

We are building an independent, universal, AI-powered sales and customer acquisition platform called RevenueOS (temporary working name).

The purpose is to build our own reusable sales infrastructure that can acquire customers for multiple businesses, products, SaaS platforms, AI agents and future startups.

This is not a product-specific sales tool. It must be designed from day one to support multiple independent businesses without requiring code changes for each new business.

Initially, it will be used internally by our founding team. Eventually, we may commercialize it as a standalone SaaS platform.

## 2. Primary objectives

- Automate repetitive sales and customer acquisition activities.
- Discover potential customers globally.
- Research and qualify prospective customers using AI.
- Generate personalized and relevant sales outreach.
- Manage leads, conversations, deals and customers.
- Assist with follow-ups and demo scheduling.
- Analyze sales performance and improve future campaigns.
- Reduce dependence on expensive third-party sales platforms.
- Build reusable infrastructure for all our future businesses.
- Help us acquire paying customers as quickly and cost-effectively as possible.

## 3. First business use case – PortVerity

Our first business using RevenueOS will be PortVerity, an AI-powered export document checking platform currently under development in a separate project.

PortVerity helps businesses identify errors, inconsistencies and discrepancies in export documentation.

Potential customers include:

- Exporters and importers
- Freight forwarders
- Customs brokers
- Trading companies
- Logistics companies
- Manufacturers involved in international trade
- Export documentation service providers

Our target market is global.

The first practical objective of RevenueOS is to help PortVerity acquire its first paying customers.

However, no PortVerity-specific business logic should be hardcoded into the core application. PortVerity must be configured through the same business onboarding process that any future business would use.

## 4. Universal multi-business architecture

Every business should have an independent workspace containing:

- Business name and description
- Product and service information
- Website and knowledge base
- Pricing and offers
- Ideal customer profiles (ICPs)
- Target industries
- Target countries and regions
- Customer pain points
- Value propositions
- Competitor information
- Brand voice
- Sales strategy
- Campaigns
- Leads and contacts
- Email accounts and sender identities
- CRM pipeline
- Sales analytics
- AI settings
- Budget and usage limits
- Compliance settings

A new business should be onboarded through configuration rather than requiring changes to the application code.

Business data must be isolated. Authorized founders should be able to manage multiple businesses through a centralized dashboard.

The underlying architecture should support multiple users, roles and organizations, allowing future commercialization without a complete rewrite.

## 5. Core AI agents and modules

### A. Business Intelligence Agent

Understands each business, its products, value propositions, competitors, customer pain points and target markets.

Maintains a business-specific knowledge base for other agents.

### B. Market Research Agent

- Identifies potential customer segments.
- Researches industries and geographical markets.
- Identifies possible market opportunities.
- Recommends customer acquisition strategies.

### C. Lead Discovery Agent

- Discovers relevant companies and prospects.
- Uses approved search APIs, business directories and permitted public data sources.
- Identifies company websites and relevant business information.
- Detects and prevents duplicate leads.
- Records the source of collected information.

### D. Lead Research Agent

- Researches individual companies.
- Understands their business operations.
- Identifies relevant decision-maker roles.
- Finds evidence of potential customer needs.
- Produces structured research reports.

Never invent prospect information, contact details or business facts.

### E. Lead Qualification Agent

Scores leads based on:

- Ideal customer profile fit
- Industry relevance
- Company characteristics
- Product relevance
- Evidence of customer pain points
- Geographic suitability
- Potential buying intent
- Available information and confidence

Every score should include an explanation and supporting evidence.

### F. Contact Discovery and Verification

- Identifies relevant professional contacts through permitted sources.
- Integrates email verification services when necessary.
- Maintains contact verification status.
- Prevents duplicate outreach.
- Avoids contacting suppressed or opted-out contacts.

### G. AI Outreach Agent

Generates:

- Personalized cold emails
- Follow-up emails
- LinkedIn message drafts
- Sales introductions
- Product pitches
- Responses to common objections
- Demo invitations

Messages must use verified research, reflect the business's brand voice and avoid fabricated personalization.

### H. Campaign Management

- Create and manage campaigns.
- Configure outreach sequences.
- Define audience segments.
- Control sending schedules and limits.
- Pause and resume campaigns.
- Manage approval queues.
- Stop follow-ups when prospects reply, opt out or otherwise become ineligible.

### I. Email Integration

Support integrations through authorized APIs or approved email infrastructure.

Features:

- Connect business-specific email accounts.
- Send approved outreach.
- Track message delivery and failures.
- Detect replies and bounces.
- Manage follow-ups.
- Maintain conversation history.
- Protect sender reputation.
- Support unsubscribe and suppression handling.

Email sending must be disabled by default until explicitly configured and authorized.

### J. AI Reply Agent

Classifies replies into categories such as:

- Interested
- Not interested
- Requesting information
- Requesting pricing
- Requesting a demo
- Objection
- Out of office
- Unsubscribe
- Wrong contact
- Other

Drafts appropriate responses for human approval.

### K. Built-in CRM

Manage the complete sales pipeline:

Discovered → Researched → Qualified → Contact verified → Outreach approved → Contacted → Replied → Interested → Demo booked → Negotiation → Won/Lost.

Include lead history, contact information, notes, tasks, conversation history and ownership.

### L. Meeting and Demo Agent

- Integrate calendars.
- Assist with scheduling product demonstrations.
- Track appointments.
- Generate prospect briefing notes.
- Assist with meeting follow-ups.

### M. AI Sales Analyst

Analyze:

- Leads discovered
- Lead qualification rates
- Outreach volume
- Delivery rates
- Reply rates
- Positive reply rates
- Demo bookings
- Conversion rates
- Revenue
- Customer acquisition cost
- AI and infrastructure costs
- Campaign performance

### N. AI Sales Strategist

Uses actual campaign results to recommend:

- Better customer segments
- Improved positioning
- Better outreach messages
- New geographical markets
- Campaign experiments
- Changes to qualification criteria

Recommendations should be evidence-based. The agent must not independently increase budgets, sending volumes or permissions.

## 6. Proposed technology stack

Prefer the following stack unless a documented technical reason justifies an alternative:

- Frontend: Next.js, TypeScript, Tailwind CSS
- Backend: Python, FastAPI
- Database: PostgreSQL
- ORM: SQLAlchemy
- Database migrations: Alembic
- Authentication: Clerk or suitable alternative
- Background processing: Redis with suitable task workers
- AI provider: OpenAI API initially
- AI architecture: Provider-independent abstraction
- AI responses: Validated structured outputs
- Version control: Git and GitHub
- Local development: Docker Compose where supported
- Backend testing: Pytest
- End-to-end testing: Playwright
- Deployment: Low-cost managed infrastructure

Avoid unnecessary microservices, expensive dependencies and complex infrastructure during the MVP.

Prefer a modular monolith with background workers and clear module boundaries.

## 7. AI architecture principles

The platform must be AI-powered but should not use AI unnecessarily.

Use deterministic programming for operations such as:

- Deduplication
- Database operations
- Scheduling
- Rate limiting
- Email validation
- Numerical calculations
- Permission checks
- Campaign state management
- Budget enforcement

Use AI for tasks involving research, interpretation, qualification, reasoning, content generation and strategy.

Every AI agent should have:

- A defined responsibility
- Structured inputs and outputs
- Output validation
- Error handling
- Retry limits
- Cost tracking
- Appropriate business-specific context
- Logging and traceability
- Clearly defined tool permissions

Treat external webpages, emails and documents as untrusted data. Prevent prompt injection from granting agents additional privileges or triggering unauthorized actions.

## 8. Automation and human control

The system should eventually support multiple automation levels.

Level 1 – Manual: AI generates recommendations and drafts.

Level 2 – Assisted: AI performs discovery, research and qualification automatically, while humans approve outreach.

Level 3 – Controlled automation: Approved campaigns operate within predefined limits and compliance rules.

Level 4 – Advanced automation: Multiple agents coordinate sales workflows under explicit policies, monitoring and spending limits.

The MVP should prioritize Level 2.

Do not build unrestricted autonomous agents that can send unlimited messages, spend money or modify critical settings.

## 9. Security, privacy and compliance

Because we intend to operate globally, security and responsible outreach are essential.

Implement:

- Business-level data isolation
- Role-based permissions
- Secure credential management
- Encrypted sensitive credentials
- Audit logs
- API rate limiting
- AI spending limits
- Email sending limits
- Unsubscribe and suppression lists
- Data retention and deletion controls
- Emergency campaign stop controls
- Source attribution for collected prospect information

Design for applicable international privacy and marketing requirements, including GDPR, CAN-SPAM and country-specific regulations where relevant.

Public availability of contact information does not automatically constitute permission to contact someone.

Do not bypass website access restrictions, CAPTCHAs, provider policies or platform anti-abuse controls.

## 10. Dashboard and application pages

The proposed application should eventually include:

- Global dashboard
- Business workspace selector
- Business onboarding
- Business knowledge base
- Ideal customer profiles
- Lead discovery
- Lead database
- Lead research
- Qualification
- Contacts
- Campaigns
- Outreach approval queue
- Unified inbox
- CRM pipeline
- Calendar and meetings
- AI agent activity
- Analytics
- Cost and usage monitoring
- Integrations
- Settings
- Audit logs

The UI should be professional, responsive, clean and suitable for eventual commercial use.

## 11. Development roadmap

### Phase 0 – Planning

- Finalize requirements.
- Define architecture.
- Create database schema.
- Define agent contracts.
- Establish development standards.
- Create the implementation roadmap.

### Phase 1 – Foundation

- Repository setup
- Frontend and backend
- Database and migrations
- Authentication
- Multi-business workspaces
- Permissions
- Business onboarding
- Knowledge base
- Basic dashboard

### Phase 2 – Lead Discovery

- Ideal customer profiles
- Search provider integrations
- Company discovery
- Source tracking
- Lead database
- Deduplication
- Research workflows

### Phase 3 – AI Intelligence

- AI provider abstraction
- Business intelligence
- Lead research
- Lead qualification
- Evidence-based scoring
- AI usage tracking

### Phase 4 – Outreach and CRM

- Contact management
- Personalized message generation
- Approval queues
- Campaign management
- CRM pipeline
- Outreach history

### Phase 5 – Live Customer Acquisition

- Email integration
- Contact verification
- Controlled sending
- Follow-up management
- Reply detection
- Opt-out handling
- First PortVerity pilot campaign

### Phase 6 – Advanced Sales Intelligence

- AI reply agent
- Calendar integrations
- Demo scheduling
- Advanced analytics
- Sales strategy recommendations
- Campaign experiments

### Phase 7 – Scaling and Commercialization

- Advanced automation
- Performance optimization
- Additional integrations
- Organization management
- Billing and subscriptions if commercialization is approved

## 12. MVP acceptance criteria

The MVP is considered operational when we can:

1. Create at least two independent business workspaces.
2. Configure different products and ideal customer profiles.
3. Discover relevant companies using an approved data source.
4. Research and qualify leads with supporting evidence.
5. Generate personalized outreach based on verified information.
6. Review and approve messages before sending.
7. Send a small, authorized pilot campaign.
8. Detect replies, bounces and opt-outs.
9. Track leads through the CRM.
10. View campaign performance and AI usage costs.
11. Demonstrate business-level data isolation.
12. Onboard a second business without changing core application code.

Our objective is not simply to produce a working demo. It is to build a system that can genuinely assist with acquiring paying customers.

## 13. Budget and resources

We are early-stage founders with limited financial resources.

Prioritize:

- Free and low-cost infrastructure
- GitHub Student Developer Pack benefits where eligible
- Complimentary API credits and legitimate developer offers
- Open-source technologies
- Local development
- Efficient AI model selection
- Caching and deduplication
- Strict spending controls

Do not subscribe to paid services or incur costs without founder approval.

The initial development spending target is as close to zero as practical.

## 14. Development working methodology

ChatGPT will act as:

- Technical architect
- Product manager
- Development planner
- Security reviewer
- Quality assurance reviewer
- Codex prompt engineer

Codex will act as:

- Software implementation engineer
- Repository maintainer
- Testing engineer
- Debugging assistant
- Documentation engineer

Work in small, controlled, independently verifiable stages.

For every stage:

1. Define scope and acceptance criteria.
2. Review existing repository state.
3. Prepare an implementation plan.
4. Implement only the approved scope.
5. Run relevant tests.
6. Review security implications.
7. Verify actual behavior.
8. Document results and limitations.
9. Create a Git checkpoint.
10. Proceed to the next stage only after review.

Never claim a feature is working unless it has been verified.

Do not hardcode secrets, commit API keys, fabricate test results, introduce unnecessary dependencies or make destructive changes without approval.

## 15. Project priorities

In order of importance:

1. Acquire real paying customers.
2. Build a reusable multi-business architecture.
3. Maintain accurate and reliable AI behavior.
4. Protect security, privacy and sender reputation.
5. Minimize development and operational costs.
6. Ensure maintainability and scalability.
7. Enable future commercialization.

Avoid feature creep. Do not spend months building advanced functionality before testing whether the system can generate qualified leads and genuine sales conversations.

## 16. Instructions for ChatGPT

Treat this as a serious software engineering and startup project, not a college demonstration.

Be proactive in identifying architectural problems, security vulnerabilities, unnecessary expenses and business risks.

Challenge poor technical decisions rather than automatically agreeing with them.

Break development into small stages and provide detailed, self-contained Codex implementation prompts.

Always distinguish between completed, verified, planned and proposed functionality.

Maintain project documentation, architectural decisions, milestones and outstanding tasks.

Our ultimate goal is to own a universal AI-powered customer acquisition infrastructure that compounds in value every time we launch a new business.