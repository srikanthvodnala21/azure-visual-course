import { lazy } from 'react'
import type { Course } from '../kit/types'

export const COURSE: Course = {
  id: 'azure-visual-course',
  title: 'Azure, Visually',
  highlight: 'Visually',
  tagline: 'Resource Manager, regions, identity, compute, messaging, storage, networking and cost, explained with live animations.',
  intro: 'Nine interactive simulations of how Microsoft Azure works: deploy a template and preview its changes, fail a zone or a region, follow a sign-in token, watch a scale set flap, swap deployment slots, dead-letter a poison message, and test network rules packet by packet.',
  heroScene: lazy(() => import('./scenes/Hero')),
  heroCaption: 'Paired regions replicate across the world while a template deploys a resource group, resource by resource.',
  disclaimer: 'Independent, unofficial learning project. Not affiliated with, endorsed by, or sponsored by Microsoft. Azure and related product names are trademarks of Microsoft Corporation. Prices shown are approximate and for illustration; check the official pricing pages.',
  facts: [{ value: '9', label: 'simulations' }],
  chapters: [
    {
      id: 'resource-manager',
      tag: 'ARM',
      title: 'Azure Resource Manager and Infrastructure as Code',
      summary: 'Management groups, subscriptions and resource groups; how every request is checked; and declarative templates.',
      minutes: 9,
      sceneTitle: 'How Azure organises and deploys everything',
      sceneHint: 'Toggle template changes, deploy to a blocked region, delete a resource group',
      scene: lazy(() => import('./scenes/Arm')),
      steps: [
        { title: 'The management hierarchy', body: '**Management groups** organise **subscriptions** (billing and quota boundaries). Subscriptions contain **resource groups**, and resource groups contain the **resources**: apps, VMs, databases.' },
        { title: 'One front door for every request', body: 'Portal, CLI, PowerShell, templates and SDKs all call the same API: **Azure Resource Manager (ARM)**. It authenticates the caller, checks **RBAC**, applies **Azure Policy**, then hands the request to a **resource provider** like Microsoft.Compute.' },
        { title: 'Declare it in a template', body: 'With **Bicep** (or ARM JSON) you describe the resources you want, and Resource Manager creates them, in the right order and in parallel where possible. The same file can create dev, test and production identically.' },
        { title: 'Preview with what-if, deploy idempotently', body: 'Change the plan SKU and add a storage account. **What-if** shows exactly what will happen: `~ modify`, `+ create`, `= nochange`. Deploy and only the differences are applied. Running it again changes nothing.' },
        { title: 'Guardrails with Azure Policy', body: 'An organisation policy only allows European regions. Deploying to **brazilsouth** is refused with `RequestDisallowedByPolicy`, even for subscription Owners. Switch to westeurope and it succeeds.' },
        { title: 'Resource groups share a lifecycle', body: 'Delete a resource group and **everything in it** is deleted, which is perfect for tearing down a test environment. Add a **delete lock** to protect important groups from accidents. Try both.' },
      ],
      deepDive: `**Azure Resource Manager (ARM)** is the deployment and management layer for Azure. Every create, update, delete or list call, from any tool, goes through it. That gives one consistent place for authentication (Microsoft Entra ID), authorization (Azure RBAC), auditing (Activity Log), policy enforcement, tagging and locks.

**Scopes** form a hierarchy: management group → subscription → resource group → resource. RBAC role assignments and policies set at a scope are **inherited** by everything below it.

**Subscriptions** are the unit of billing, limits (quotas) and often isolation between environments or teams.
**Resource groups** hold resources that share a lifecycle. A resource belongs to exactly one group, and a group lives in a region (for its metadata), though its resources can be in other regions.

**Infrastructure as code**: **Bicep** is a concise language that compiles to ARM JSON templates. Templates are **declarative** (you state the desired end state) and **idempotent**: deploying the same template twice leaves things unchanged. Useful features include parameters, modules, loops, conditions, outputs and \`existing\` references. **What-if** previews changes before you deploy. **Deployment stacks** can manage and clean up resources that are removed from a template. Terraform and Pulumi also work through ARM.

**Governance tools**:

**Azure Policy**: rules that audit, deny, modify or auto-remediate resources, e.g. allowed regions, required tags, mandatory encryption.
**Locks**: \`CanNotDelete\` or \`ReadOnly\` at any scope.
**Tags**: name/value metadata such as costCenter or environment, used for billing reports and automation.`,
      keyPoints: [
        'Hierarchy: **management groups → subscriptions → resource groups → resources**.',
        'Every request flows through **Resource Manager**: auth, RBAC, policy, provider.',
        '**Bicep/ARM templates** are declarative and idempotent; use **what-if** first.',
        '**Policy** sets guardrails; **locks** prevent accidental deletion.',
      ],
      quiz: [
        { q: 'What happens when you delete a resource group?', options: ['Only empty groups can be deleted', 'All resources inside it are deleted too', 'Resources move to the default group', 'Nothing until you restart'], answer: 1, explain: 'A resource group defines a shared lifecycle: deleting it deletes its contents (unless a lock blocks it).' },
        { q: 'You deploy the same Bicep template twice without changes. Result?', options: ['Duplicate resources are created', 'An error occurs', 'Nothing changes: deployments are idempotent', 'Everything is recreated'], answer: 2, explain: 'Resource Manager compares desired and actual state and applies only differences.' },
        { q: 'Which feature can stop anyone from creating resources outside approved regions?', options: ['A resource lock', 'Azure Policy', 'A tag', 'What-if'], answer: 1, explain: 'A policy with a deny effect on location blocks non-compliant deployments.' },
      ],
    },
    {
      id: 'regions-zones',
      tag: 'GLOBAL',
      title: 'Regions, Region Pairs and Availability Zones',
      summary: 'Where Azure runs, how zones isolate failures, and how paired regions protect against disasters.',
      minutes: 8,
      sceneTitle: 'Azure’s global footprint',
      sceneHint: 'Take a zone or a whole region offline',
      scene: lazy(() => import('./scenes/Zones')),
      steps: [
        { title: 'Regions worldwide', body: 'Azure has **60+ regions**, each a set of data centres in a geographic area such as **West Europe** (Netherlands) or **Central India** (Pune). You pick the region for every resource.' },
        { title: 'Region pairs', body: 'Many regions are **paired** with another in the same geography, usually hundreds of miles apart. Azure rolls out updates to one region of a pair at a time, prioritises recovering one of each pair, and geo-redundant storage replicates to the pair.' },
        { title: 'Availability zones', body: 'Inside supported regions are three or more **availability zones**: physically separate locations with independent power, cooling and networking, close enough for under 2 ms round trips.' },
        { title: 'Zonal: pinned to one zone', body: 'A **zonal** VM and its disk live in one zone. When zone 1 has an outage, this app goes down with it.' },
        { title: 'Zone-redundant: survives a zone', body: 'Spread VMs across all zones behind a **zone-redundant** load balancer, with **ZRS** storage. Zone 1 fails, zones 2 and 3 keep serving. This is the 99.99% VM SLA design.' },
        { title: 'Disaster recovery across regions', body: 'For the rare region-wide outage, replicate to the paired region. Data is copied **asynchronously**, so you may lose the last few minutes (**RPO**), and failover takes time (**RTO**). Watch West Europe go down.' },
      ],
      deepDive: `**Regions** are the basic placement choice in Azure. Consider latency to users, data residency laws, service and VM-size availability, and price, which differs between regions.

**Availability zones** are present in most major regions. Services come in three flavours:

**Zonal**: you pick a zone, e.g. a VM in zone 2. You get low latency between resources in the same zone but no automatic zone resilience.
**Zone-redundant**: the platform spreads the service across zones automatically, e.g. ZRS storage, zone-redundant Standard Load Balancer, App Service zone redundancy, zone-redundant SQL Database.
**Non-zonal / regional**: no zone guarantee.

VM SLAs reflect this: a single VM with premium storage gets 99.9%, VMs in an availability set 99.95%, and VMs across two or more zones 99.99%.

**Region pairs** (e.g. East US ↔ West US, North Europe ↔ West Europe, Central India ↔ South India) offer sequential platform updates, priority recovery in a broad outage, and are the default target for geo-redundant storage (GRS/GZRS). Some newer regions have no pair. They rely on availability zones and let you pick any region for cross-region replication.

**Disaster recovery** is described with two numbers:

**RPO** (recovery point objective): how much data you can afford to lose.
**RTO** (recovery time objective): how quickly you must be back.

Patterns range from backup-and-restore (hours) through warm standby (minutes) to active-active multi-region (seconds, with the most cost and complexity). Tools include **Azure Site Recovery**, geo-replicated databases with failover groups, and Front Door or Traffic Manager for routing users.`,
      keyPoints: [
        'A **region** is a geographic area; **zones** are isolated data centres inside it.',
        '**Zone-redundant** designs survive the loss of a whole zone.',
        '**Region pairs** get staggered updates and back geo-redundant storage.',
        'Cross-region DR is measured by **RPO** (data loss) and **RTO** (downtime).',
      ],
      quiz: [
        { q: 'Your VM is deployed to availability zone 1 only. Zone 1 has an outage. What happens?', options: ['It moves to zone 2 automatically', 'It is unavailable until zone 1 recovers', 'It keeps running from the paired region', 'Nothing, VMs are always zone-redundant'], answer: 1, explain: 'Zonal resources share the fate of their zone; you need instances in several zones to survive.' },
        { q: 'What does RPO measure?', options: ['How long recovery takes', 'How much data (time) you might lose in a disaster', 'The price of replication', 'Network latency'], answer: 1, explain: 'RPO is the acceptable data-loss window; RTO is the acceptable downtime.' },
        { q: 'A benefit of region pairs is…', options: ['Free bandwidth between all regions', 'Platform updates are rolled out to one region of the pair at a time', 'They share a single data centre', 'They remove the need for backups'], answer: 1, explain: 'Staggered updates reduce the chance that both regions are affected at once.' },
      ],
    },
    {
      id: 'entra-id',
      tag: 'IDENTITY',
      title: 'Microsoft Entra ID: Sign-in, Tokens and Managed Identities',
      summary: 'Follow a real sign-in: redirect, MFA, authorization code, JWT, API call, Conditional Access, and passwordless app identities.',
      minutes: 9,
      sceneTitle: 'A sign-in, step by step',
      sceneHint: 'Replay any step to watch the messages again',
      scene: lazy(() => import('./scenes/Entra')),
      steps: [
        { title: 'Redirect to the identity provider', body: 'Priya opens the admin app. It does not ask for her password itself: it **redirects** her browser to **Microsoft Entra ID**, where she enters her credentials. Only Entra ID ever sees the password.' },
        { title: 'Multi-factor authentication', body: 'Entra ID asks for a **second factor**: approve the sign-in on her phone, matching a number on screen. A stolen password alone is no longer enough.' },
        { title: 'Code → tokens', body: 'Entra ID sends the browser back to the app with a short-lived **authorization code**. The app exchanges it (with its own credential) for an **ID token** (who she is) and an **access token** for the API. Look at the decoded claims.' },
        { title: 'Calling an API with a bearer token', body: 'The app calls the orders API with `Authorization: Bearer <token>`. The API checks the **signature**, the **audience**, the **expiry** and the **role** claim, all without contacting Entra ID for each request.' },
        { title: 'Conditional Access', body: 'Next day, someone signs in as Priya from a new country on an unmanaged laptop. **Conditional Access** evaluates the signals (user, location, device, risk) and requires a compliant device. Access is **blocked**.' },
        { title: 'Managed identities: no secrets in code', body: 'Apps need identities too. A VM with a **managed identity** asks the local metadata endpoint for a token, with no password stored anywhere, and uses it to read a secret from **Key Vault**, authorised by RBAC.' },
      ],
      deepDive: `**Microsoft Entra ID** (formerly Azure Active Directory) is Azure's cloud identity service. It holds users, groups, applications (app registrations and service principals) and devices, and it issues tokens using open standards: **OAuth 2.0** for authorization and **OpenID Connect** for sign-in.

The flow shown is the **authorization code flow** (with PKCE for public clients), the recommended pattern for web and mobile apps. Tokens are **JWTs**: a header, a payload of claims and a signature. The API validates them locally using Entra ID's published signing keys. Access tokens are short-lived (around an hour). Refresh tokens let apps obtain new ones without asking the user again, until policy or revocation stops them.

Two separate permission systems often confuse people:

**Entra ID roles** (Global Administrator, User Administrator…) manage the directory itself.
**Azure RBAC roles** (Owner, Contributor, Reader, Key Vault Secrets User…) manage Azure resources at a scope.

**Conditional Access** is Entra ID's policy engine: *if* these conditions (user or group, app, location, device platform or compliance, sign-in risk), *then* grant with requirements (MFA, compliant device, terms of use) or block. It is the core of a **Zero Trust** approach: verify explicitly, use least privilege, assume breach.

**Managed identities** give Azure resources an automatically managed identity in Entra ID. A *system-assigned* identity is tied to one resource's lifecycle; a *user-assigned* identity is a standalone resource that several resources can share. Code obtains tokens from the local endpoint (or through the Azure SDK's \`DefaultAzureCredential\`). There are no secrets to store, rotate or leak. Pair this with **Key Vault** for the secrets that third parties still require.`,
      keyPoints: [
        'Apps **redirect** to Entra ID; only the identity provider handles passwords.',
        'Sign-in yields signed **JWT** tokens that APIs validate locally.',
        '**Conditional Access** decides by user, device, location and risk.',
        '**Managed identities** let workloads authenticate with **no stored secrets**.',
      ],
      quiz: [
        { q: 'In the authorization code flow, what does the app receive first from the browser redirect?', options: ['The user’s password', 'A short-lived authorization code', 'An admin role', 'A database connection string'], answer: 1, explain: 'The app exchanges that code for tokens directly with Entra ID.' },
        { q: 'How does an API trust an access token without calling Entra ID each time?', options: ['It trusts any token', 'It verifies the token’s signature and claims (audience, expiry)', 'It asks the user', 'It checks the IP address only'], answer: 1, explain: 'JWTs are signed; the API validates them with Entra ID’s public keys.' },
        { q: 'What is the main benefit of a managed identity?', options: ['Faster VMs', 'No credentials stored in code or config', 'Free Key Vault', 'Automatic backups'], answer: 1, explain: 'Azure manages the credentials; code just requests tokens.' },
      ],
    },
    {
      id: 'vm-scale-sets',
      tag: 'COMPUTE',
      title: 'VMs, Fault Domains and Scale Sets',
      summary: 'How Azure spreads VMs to survive rack failures and maintenance, and how scale sets autoscale without flapping.',
      minutes: 9,
      sceneTitle: 'Placing and scaling virtual machines',
      sceneHint: 'Switch the autoscale rules, try Spot VMs',
      scene: lazy(() => import('./scenes/Vmss')),
      steps: [
        { title: 'Fault domains and update domains', body: 'In an availability set, Azure places VMs across **fault domains** (racks with separate power and network switches) and **update domains** (groups rebooted together during maintenance).' },
        { title: 'A rack fails', body: 'Fault domain 0 loses power. Its 4 VMs stop, but the other 6 are on different racks and keep running. **No single hardware failure** takes out the app.' },
        { title: 'Planned maintenance', body: 'When hosts need updates, Azure reboots **one update domain at a time**, waiting between them. At most 20% of the VMs are down at once.' },
        { title: 'Virtual machine scale sets', body: 'A **scale set** manages identical VMs from one model. Autoscale rules: **add a VM when average CPU > 70% for 5 minutes**, remove one when CPU < 30% for 10 minutes. Watch a whole day play out.' },
        { title: 'Flapping: the classic mistake', body: 'Now the rules use instant checks with thresholds only 10 points apart. Adding a VM drops CPU below the scale-in line, removing one pushes it back up: dozens of pointless actions. Toggle sensible rules back on and compare.' },
        { title: 'Spot VMs', body: 'Mix in **Spot VMs**, Azure’s spare capacity at a deep discount. When Azure needs the capacity back they are **evicted** with 30 seconds’ notice. Fine for interruptible work, risky for anything that must stay up.' },
      ],
      deepDive: `**Azure Virtual Machines** come in series for different needs: B (burstable), D (general purpose), E (memory-optimised), F (compute-optimised), L (storage-optimised), N (GPU) and M (very large memory). Sizes are named like **D4s_v5**: family D, 4 vCPUs, *s* = premium-SSD capable, version 5.

**Availability options:**

**Availability set**: spreads VMs over up to 3 fault domains and up to 20 update domains in one data centre. 99.95% SLA.
**Availability zones**: spread VMs across zones. 99.99% SLA.
**Virtual Machine Scale Sets (VMSS)**: manage many VMs as one resource. They can spread across zones and fault domains automatically.

VMSS **Flexible orchestration** (recommended) lets you mix VM sizes, and even Spot and regular VMs, in one set. **Uniform** mode is optimised for large numbers of identical instances.

**Autoscale** rules work on metrics (CPU, memory, queue length, custom metrics) or schedules, or use *predictive autoscale* from historical patterns. To avoid **flapping**:

Use a **time window** (sustained over N minutes, not instant).
Leave a **wide gap** between scale-out and scale-in thresholds.
Use a **cooldown** after each action.
Scale out quickly and scale in slowly.

Azure also estimates the post-scale-in load to avoid immediately scaling back out.

**Cost tools**: **Spot VMs** (up to ~90% off, evictable), **Reserved Instances** and **savings plans** (1 or 3-year commitments), **Azure Hybrid Benefit** for existing Windows Server/SQL licences, and **auto-shutdown** for dev/test machines. **Automatic OS image upgrades** and **automatic instance repairs** (from health probes) keep fleets patched and healthy.`,
      keyPoints: [
        '**Fault domains** = separate racks; **update domains** = separate reboot groups.',
        '**Scale sets** manage identical VMs and autoscale them with rules.',
        'Avoid **flapping**: sustained windows, wide threshold gaps, cooldowns.',
        '**Spot VMs** are cheap but evictable: use them for interruptible work.',
      ],
      quiz: [
        { q: 'What does a fault domain protect against?', options: ['Software bugs', 'A single rack’s power or network failure', 'A region outage', 'Wrong RBAC roles'], answer: 1, explain: 'VMs in different fault domains don’t share power supplies or top-of-rack switches.' },
        { q: 'A scale set keeps adding and removing a VM every few minutes. Most likely cause?', options: ['Too many fault domains', 'Thresholds too close together with no duration or cooldown', 'Using Spot VMs', 'Premium SSDs'], answer: 1, explain: 'That is flapping; fix it with sustained windows, a wider gap and cooldowns.' },
        { q: 'Which workload is a good fit for Spot VMs?', options: ['The primary database', 'Overnight batch rendering that can resume', 'A domain controller', 'The only web server'], answer: 1, explain: 'Spot capacity can be reclaimed; use it for fault-tolerant work.' },
      ],
    },
    {
      id: 'app-service-functions',
      tag: 'PAAS',
      title: 'App Service and Azure Functions',
      summary: 'Host web apps without managing servers, deploy with zero downtime, and run code on events.',
      minutes: 9,
      sceneTitle: 'Platform services for code',
      sceneHint: 'Scale the plan, swap slots, push the queue',
      scene: lazy(() => import('./scenes/AppService')),
      steps: [
        { title: 'App Service plans', body: 'An **App Service plan** is the set of managed machines your web apps run on. Several apps can share a plan: each app runs on **every instance** of the plan, and you pay for the plan.' },
        { title: 'Scale up vs scale out', body: '**Scale up** picks bigger machines (more CPU and memory per instance, more features). **Scale out** adds more instances, manually or with autoscale. Try both and watch the price.' },
        { title: 'Deployment slots', body: 'Deploy v2 to a **staging slot**, a live copy of the app with its own URL. Customers still use v1 in production while you warm up and test v2.' },
        { title: 'Swap with zero downtime', body: 'A **swap** exchanges the slots’ routing: v2 becomes production instantly, already warm, with no restarts for users. If something is wrong, **swap back** to roll back in seconds.' },
        { title: 'Functions scale with the backlog', body: 'An **Azure Function** triggered by a queue scales its instances with the **number of waiting messages**. When the backlog grows, more instances join; when it drains, they go away. Push the peak rate up.' },
        { title: 'Triggers and bindings', body: 'Each function has exactly one **trigger** (HTTP, queue, timer, blob, event…) and any number of **bindings** that read or write data declaratively: here a Cosmos DB input, a queue output and a blob output.' },
      ],
      deepDive: `**Azure App Service** is a PaaS for web apps and APIs: .NET, Java, Node.js, Python, PHP or custom containers on Linux and Windows. The platform handles OS patching, load balancing, TLS certificates, custom domains, autoscale, authentication ("Easy Auth"), VNet integration and deployment from GitHub Actions, Azure DevOps, ZIP or containers.

**Plan tiers** set the features and machine sizes:

**Free/Shared**: for experiments.
**Basic**: dedicated VMs, manual scale.
**Standard / Premium v3**: autoscale, deployment slots, zone redundancy (Premium), more memory.
**Isolated v2**: App Service Environment in your own VNet.

**Deployment slots** (Standard and above) are live apps with their own hostnames. A swap first applies the target slot's settings to the source, **warms up** the instances (optionally hitting a custom path), and only then switches routing, so users never hit a cold app. Settings marked "slot setting" (e.g. a production connection string) stay with their slot. **Swap with preview**, **auto-swap** and **testing in production** (routing a percentage of traffic to a slot) are available.

**Azure Functions** runs event-driven code on several hosting plans: **Flex Consumption** (scale to zero, fast scale, per-execution billing, VNet support), the classic **Consumption** plan, **Premium** (pre-warmed instances, no cold start) or a dedicated App Service plan. A **scale controller** watches trigger sources (queue length, event-hub lag, HTTP rate) to decide the instance count.

**Durable Functions** add stateful orchestrations in code: function chaining, fan-out/fan-in, human approval, timers. Its checkpointing and replay let workflows run for days.`,
      keyPoints: [
        'A **plan** = the machines; apps in a plan share them.',
        'Scale **up** (bigger) vs scale **out** (more instances).',
        '**Slots + swap** give warmed-up, zero-downtime releases and instant rollback.',
        'Functions: one **trigger**, many **bindings**, scaled by event backlog.',
      ],
      quiz: [
        { q: 'You add 3 more instances to an App Service plan. This is…', options: ['Scaling up', 'Scaling out', 'A slot swap', 'A region pair'], answer: 1, explain: 'More instances = scale out; bigger instances = scale up.' },
        { q: 'Why does a slot swap avoid downtime?', options: ['It restarts all servers faster', 'The new version is already running and warmed up; only routing changes', 'It pauses traffic', 'It uses a CDN'], answer: 1, explain: 'Instances are warmed before the routing switch.' },
        { q: 'A queue-triggered function on a consumption plan has 10,000 waiting messages. What happens?', options: ['It processes them one at a time forever', 'The scale controller adds instances based on the backlog', 'Messages are deleted', 'The queue is converted to a topic'], answer: 1, explain: 'Functions scale out with the trigger’s backlog.' },
      ],
    },
    {
      id: 'messaging',
      tag: 'MESSAGING',
      title: 'Messaging: Service Bus, Event Grid and Event Hubs',
      summary: 'Queues, competing consumers, dead-lettering, topics, push events and event streams, and when to use which.',
      minutes: 9,
      sceneTitle: 'Messages in motion',
      sceneHint: 'Each step shows a different messaging pattern',
      scene: lazy(() => import('./scenes/Messaging')),
      steps: [
        { title: 'A queue with peek-lock', body: 'The order API sends messages to a **Service Bus queue**. A worker **locks** the next message, processes it, then **completes** it, and only then is it removed. If the worker crashes, the lock expires and the message comes back.' },
        { title: 'Competing consumers', body: 'Add three workers to the same queue. Each message goes to **exactly one** of them, so throughput triples. This is the easiest way to scale background processing.' },
        { title: 'Dead-lettering poison messages', body: 'Some messages always crash the worker (red). After the maximum **delivery count** (3 here) Service Bus moves them to the **dead-letter queue**, so they stop blocking everything else and can be inspected later.' },
        { title: 'Topics and subscriptions', body: 'A **topic** is a queue with many **subscriptions**. Each subscription gets its own copy of every message that passes its **filter**: EU orders to the EU warehouse, US orders to the US warehouse, all orders to analytics.' },
        { title: 'Event Grid: push “something happened”', body: '**Event Grid** routes discrete events (a blob was created, a VM was stopped) and **pushes** them to handlers such as functions, webhooks and Logic Apps, with filtering and retries. Nothing polls.' },
        { title: 'Event Hubs: a stream of millions', body: '**Event Hubs** ingests huge streams into **partitions**, an append-only log. Each **consumer group** reads at its own **offset**: the dashboard is live, the archiver is a few events behind. Compare all three in the table.' },
      ],
      deepDive: `Messaging decouples parts of a system so they can scale, fail and deploy independently. Azure offers three services that are often confused:

**Service Bus** is an enterprise **message broker**. Messages are valuable **commands or jobs** that must not be lost: "process order 123". Features: queues and topics/subscriptions with SQL-like filters, **peek-lock** with complete, abandon and dead-letter; **sessions** for FIFO ordering per key; **duplicate detection**; **scheduled** and deferred messages; transactions. Delivery is at-least-once, so make handlers **idempotent**.

**Event Grid** is an **event router**. Events are lightweight notifications that "something happened". Sources include Azure services (Storage, Resource Manager, Key Vault…) and your own topics. Delivery is **push** to handlers (Functions, webhooks, Service Bus, Event Hubs, Storage queues) with retries and dead-lettering. It also supports MQTT and pull delivery for IoT and other scenarios. Events use the **CloudEvents** schema.

**Event Hubs** is a **big-data streaming** platform (and Kafka-compatible). Producers append events to **partitions**. Consumers in a **consumer group** read independently and track their own **offsets/checkpoints**, so many applications can read the same stream at their own pace and **replay** within the retention period. **Capture** can write the stream to Blob Storage or Data Lake automatically.

Rules of thumb:

**Must not lose it and someone must act on it** → Service Bus.
**React to a change in state** → Event Grid.
**Telemetry, logs or clickstream by the millions** → Event Hubs.

Storage Queues are a simpler, cheaper option for basic queuing.`,
      keyPoints: [
        '**Service Bus**: reliable commands; peek-lock, dead-letter, topics with filters.',
        '**Competing consumers** scale processing; make handlers **idempotent**.',
        '**Event Grid**: push discrete events to handlers.',
        '**Event Hubs**: partitioned streams; consumer groups read at their own offsets.',
      ],
      quiz: [
        { q: 'A message keeps crashing every worker that processes it. What does Service Bus do after the max delivery count?', options: ['Deletes it silently', 'Moves it to the dead-letter queue', 'Sends it to every subscriber', 'Retries it forever'], answer: 1, explain: 'Dead-lettering removes poison messages from the main queue for later inspection.' },
        { q: 'You need to ingest 2 million telemetry events per second and let two apps read them independently.', options: ['Service Bus queue', 'Event Grid', 'Event Hubs with two consumer groups', 'A storage account tag'], answer: 2, explain: 'Event Hubs handles high-volume streams; consumer groups read independently.' },
        { q: 'With competing consumers on one queue, each message is processed by…', options: ['Every consumer', 'Exactly one consumer', 'No consumer until a filter matches', 'The dead-letter queue first'], answer: 1, explain: 'Consumers compete for messages; each message goes to one of them.' },
      ],
    },
    {
      id: 'storage',
      tag: 'STORAGE',
      title: 'Storage Tiers, Redundancy and Cosmos DB Consistency',
      summary: 'Access tiers, LRS vs ZRS vs GRS vs GZRS against real failures, and the five consistency levels.',
      minutes: 10,
      sceneTitle: 'Where the copies live',
      sceneHint: 'Pick a tier, simulate failures, move the consistency slider',
      scene: lazy(() => import('./scenes/Redundancy')),
      steps: [
        { title: 'Access tiers and rehydration', body: 'Blobs can be **Hot**, **Cool**, **Cold** or **Archive**. Colder is cheaper to store but costs more to read. **Archive is offline**: before reading it must be **rehydrated**, which can take hours. Try each tier.' },
        { title: 'LRS: three copies, one data centre', body: '**Locally redundant storage** keeps three synchronous copies in **one data centre**. It survives a disk or rack failure, but a zone or data-centre outage makes the data unavailable (or worse).' },
        { title: 'ZRS: three copies, three zones', body: '**Zone-redundant storage** writes synchronously to three **availability zones**. A whole zone can go down and your data stays readable and writable.' },
        { title: 'GRS: a second region', body: '**Geo-redundant storage** adds three more copies in the **paired region**, replicated asynchronously. Even a region outage doesn’t lose your data (apart from the last few minutes not yet copied).' },
        { title: 'GZRS: both', body: '**Geo-zone-redundant storage** combines ZRS in the primary region with a copy in the secondary region: the highest durability and availability. Try each failure and check the table.' },
        { title: 'Cosmos DB consistency', body: 'In a globally distributed database, reads in a far-away region can lag behind writes. **Cosmos DB** lets you choose: **Strong** always returns the latest (slower), **Eventual** is fastest but may be stale. Slide through the five levels.' },
      ],
      deepDive: `**Azure Storage accounts** (general-purpose v2) provide Blob, Files, Queue and Table storage behind one endpoint, all with encryption at rest by default.

**Blob access tiers** can be set per blob and changed automatically with **lifecycle management** rules. Hot, Cool and Cold are online (millisecond access). Cool, Cold and Archive have minimum retention periods (30, 90 and 180 days) and early-deletion charges. Rehydrating from Archive uses *standard priority* (up to ~15 hours) or *high priority* (typically under an hour for small objects).

**Redundancy options**:

**LRS**: 3 copies in one data centre. Eleven nines of durability per year; vulnerable to a data-centre disaster.
**ZRS**: 3 copies across zones. Twelve nines; survives a zone outage with no failover needed.
**GRS / RA-GRS**: LRS plus 3 asynchronous copies in the paired region. Sixteen nines; the RA- variant allows reading the secondary at any time.
**GZRS / RA-GZRS**: ZRS plus the geo copy. The recommended option for critical data.

With geo-redundancy you can trigger a **customer-managed failover** to the secondary. The **Last Sync Time** property tells you your RPO at any moment.

**Azure Cosmos DB** is a globally distributed NoSQL (and PostgreSQL) database with turnkey multi-region replication, single-digit-millisecond reads, automatic indexing and several APIs (NoSQL, MongoDB, Cassandra, Gremlin, Table). Its five **consistency levels** trade correctness guarantees against latency and throughput:

**Strong**: linearizable; reads always see the latest committed write.
**Bounded staleness**: lag is bounded by K versions or T time.
**Session**: the default; a client always reads its own writes and its reads are monotonic.
**Consistent prefix**: reads never see out-of-order writes.
**Eventual**: replicas converge eventually; lowest latency.

Most apps choose **Session**.`,
      keyPoints: [
        'Tiers: **Hot / Cool / Cold** online; **Archive** offline and needs rehydration.',
        '**LRS** (one DC) < **ZRS** (zones) < **GRS** (paired region) < **GZRS** (both).',
        'Geo replication is **asynchronous**: some recent writes can be lost.',
        'Cosmos DB: **Strong → Eventual** trades freshness for latency; Session is the default.',
      ],
      quiz: [
        { q: 'Which redundancy option survives a full availability-zone outage without any failover?', options: ['LRS', 'ZRS', 'Archive tier', 'None'], answer: 1, explain: 'ZRS writes synchronously to three zones.' },
        { q: 'You need to read a blob in the Archive tier right now. What must happen first?', options: ['Nothing, it is instant', 'It must be rehydrated to an online tier', 'It must be copied to another region', 'The account must be deleted'], answer: 1, explain: 'Archive is offline; rehydration can take hours.' },
        { q: 'Which Cosmos DB consistency level guarantees a user always sees their own writes, with good performance?', options: ['Eventual', 'Session', 'Consistent prefix', 'None'], answer: 1, explain: 'Session consistency provides read-your-writes within a session; it’s the default.' },
      ],
    },
    {
      id: 'networking',
      tag: 'NETWORK',
      title: 'VNets, NSG Rules, Hub-and-Spoke and Private Endpoints',
      summary: 'Private networks, rule evaluation by priority, connecting networks safely, and keeping PaaS off the internet.',
      minutes: 10,
      sceneTitle: 'Packets meet Azure networking',
      sceneHint: 'Test different packets and swap rule priorities',
      scene: lazy(() => import('./scenes/Nsg')),
      steps: [
        { title: 'Virtual networks and subnets', body: 'A **VNet** is a private network in **one region**, with an address space such as 10.0.0.0/16, carved into **subnets** for each tier: web, app and data. Resources in a VNet talk privately.' },
        { title: 'Network security groups', body: 'An **NSG** holds inbound and outbound rules. They are checked from the **lowest priority number** up, and the **first match wins**. Test different packets: HTTPS from a customer, SSH from the office, a scanner, RDP, SQL from the app tier.' },
        { title: 'Priority decides', body: 'Now the deny-all-SSH rule has priority **200** and the office allow has 300. The deny matches first, so even the office is blocked. Order matters more than intent: **lower number, higher priority**.' },
        { title: 'Hub-and-spoke', body: 'Connect VNets with **peering**. In a **hub-and-spoke** design, shared services (firewall, VPN gateway to on-premises) live in the hub. Spoke-to-spoke traffic is routed **through the hub firewall**, because peering is not transitive.' },
        { title: 'Private endpoints', body: 'A **private endpoint** gives a PaaS service like a storage account a **private IP inside your VNet**. With public access disabled, the internet can’t even reach it, while your app connects privately through private DNS.' },
        { title: 'Choosing a load balancer', body: '**Load Balancer** (layer 4, regional), **Application Gateway** (layer 7 with WAF, regional), **Front Door** (layer 7, global edge with caching and WAF) and **Traffic Manager** (DNS-based, global). They are often combined.' },
      ],
      deepDive: `**Virtual networks** are regional. Each subnet gets a range from the VNet's address space, and Azure reserves 5 addresses per subnet. **System routes** let all subnets in a VNet talk by default. **User-defined routes (UDRs)** override them, e.g. to force traffic through a firewall. Plan non-overlapping address spaces up front if you will ever peer VNets or connect to on-premises.

**Network security groups** contain prioritised rules (100–4096 for yours; defaults at 65000+) with 5-tuple matching: source, source port, destination, destination port and protocol. They can use **service tags** (Internet, VirtualNetwork, AzureLoadBalancer, Storage.WestEurope…) and **application security groups** instead of IPs. NSGs are **stateful**: return traffic for an allowed flow is allowed automatically. You can attach them to subnets, network interfaces, or both (both must allow).

**Connectivity**:

**VNet peering**: low-latency, private, works across regions (global peering); not transitive.
**VPN Gateway**: encrypted tunnels over the internet to on-premises or other clouds.
**ExpressRoute**: private dedicated circuits.
**Virtual WAN**: a managed hub-and-spoke at scale.
**Azure Firewall**: managed, stateful firewall with threat intelligence and FQDN filtering, typically in the hub.

**Private Link / private endpoints** map a specific PaaS resource into your VNet with a private IP. That removes exposure to the public internet and data-exfiltration paths. **Service endpoints** are an older, simpler mechanism that keeps the service's public IP but restricts access by subnet.

**Load balancing**: Azure Load Balancer for any TCP/UDP; Application Gateway for HTTP routing, TLS offload and WAF in a region; Front Door for global HTTP acceleration, caching and WAF at Microsoft's edge; Traffic Manager for DNS-level global routing of any protocol.`,
      keyPoints: [
        'A **VNet** is regional; split it into **subnets** per tier.',
        'NSG rules: **lowest number first, first match wins**; defaults deny inbound from the internet.',
        '**Peering** is non-transitive: route spoke-to-spoke via a hub firewall.',
        '**Private endpoints** put PaaS services on private IPs in your VNet.',
      ],
      quiz: [
        { q: 'An NSG has “Allow 22 from office” at priority 300 and “Deny 22 from Any” at 200. Can the office SSH in?', options: ['Yes, allow always wins', 'No, priority 200 is evaluated first and denies it', 'Only on weekends', 'Yes, if the VM is in a scale set'], answer: 1, explain: 'Lower numbers are evaluated first and the first match decides.' },
        { q: 'Spoke A and spoke B are each peered to a hub. Can A talk to B directly by default?', options: ['Yes, peering is transitive', 'No, peering is not transitive: route through the hub', 'Only with public IPs', 'Only in the same subnet'], answer: 1, explain: 'You need routing through a hub appliance or gateway, or a direct peering.' },
        { q: 'What does a private endpoint give a storage account?', options: ['A faster disk', 'A private IP address inside your VNet', 'Free egress', 'A new region'], answer: 1, explain: 'It maps the service into your network so traffic stays private.' },
      ],
    },
    {
      id: 'monitor-cost',
      tag: 'OPERATE',
      title: 'Monitoring, Alerts and Cost Management',
      summary: 'Metrics, logs and traces; alerts that page the right people; KQL; budgets; and paying less.',
      minutes: 9,
      sceneTitle: 'Running Azure day to day',
      sceneHint: 'Move the hours slider to compare pricing models',
      scene: lazy(() => import('./scenes/Monitor')),
      steps: [
        { title: 'Three kinds of signals', body: '**Metrics** are numbers over time (CPU %). **Logs** are timestamped records (each request, each error). **Traces** follow one request across services and reveal the slow part. **Azure Monitor** and **Application Insights** collect all three.' },
        { title: 'An alert rule fires', body: 'Rule: **average CPU > 80% over 5 minutes**. A spike begins, and after five minutes above the line the alert **fires** and its **action group** emails on-call, sends a push, posts to Teams and runs an automation.' },
        { title: 'Asking questions with KQL', body: 'Logs are queried with **Kusto Query Language**: each `|` pipes the result into the next step. 1.28 million requests → the last hour → failures only → counted per 5 minutes → a chart that shows the incident.' },
        { title: 'Budgets and forecasts', body: 'Set a monthly **budget** with alerts at 50%, 80% and 100%. Someone left a new service running on day 12; the slope changes, the **forecast** predicts an overspend, and alerts arrive before the bill does.' },
        { title: 'Paying for compute', body: 'Pay-as-you-go bills only running time. **Reservations** and **savings plans** discount committed usage; **Spot** is cheapest but evictable. Slide the hours: commitments only pay off for **always-on** workloads.' },
        { title: 'Advisor recommendations', body: '**Azure Advisor** spots waste: oversized VMs, idle dev machines, orphaned disks, data in the wrong tier. Each fix is small, but together they add up every month.' },
      ],
      deepDive: `**Azure Monitor** is the umbrella for observability:

**Metrics**: lightweight numeric time series, near real time, retained for 93 days, great for dashboards and fast alerts.
**Logs**: stored in a **Log Analytics workspace**: resource logs, activity log, VM data via the Azure Monitor Agent, and application telemetry. Queried with **KQL**.
**Application Insights**: application performance monitoring, now built on **OpenTelemetry**. It covers requests, dependencies, exceptions, distributed traces, availability tests and live metrics.

**Alerts** come as metric alerts, log-search alerts and activity-log alerts (including Service Health). Each has a condition, a frequency and window, a severity, and **action groups** (notifications plus actions like webhooks, Logic Apps, Functions and automation runbooks). **Alert processing rules** suppress noise during planned maintenance. Good alerts are *actionable*: if nobody needs to do anything, it should be a dashboard, not a page.

**KQL** reads top to bottom like a pipeline: \`where\`, \`project\`, \`extend\`, \`summarize … by bin()\`, \`join\`, \`render\`. Filter early and on time first to keep queries fast and cheap.

**Microsoft Cost Management** provides cost analysis by subscription, resource group, tag or service; **budgets** with alerts and action groups; **anomaly detection**; and exports. Make costs visible to the team that causes them by tagging (costCenter, environment, owner).

**Saving money**:

**Right-size** (Advisor) and **shut down** non-production at night.
Use **autoscale** and **serverless** for spiky workloads.
Take **reservations or savings plans** for steady, always-on usage.
Use **Spot** for interruptible work and **Hybrid Benefit** for existing licences.
Apply **lifecycle tiering** for storage.
Delete orphaned resources: disks, public IPs, snapshots.`,
      keyPoints: [
        '**Metrics** for fast numbers, **logs** for details, **traces** for request paths.',
        'Alerts = condition + window + **action group**; keep them actionable.',
        '**KQL** pipes data through filters and aggregations.',
        '**Budgets + forecasts** catch overspend; commitments suit **always-on** workloads.',
      ],
      quiz: [
        { q: 'What is an action group?', options: ['A set of RBAC roles', 'The notifications and actions an alert triggers', 'A group of VMs', 'A KQL function'], answer: 1, explain: 'Alerts call action groups: email, SMS, webhook, Logic App, runbook…' },
        { q: 'A dev VM runs only 160 hours a month. Which pricing is usually cheapest (excluding Spot)?', options: ['3-year reservation', 'Pay-as-you-go', '1-year reservation', 'They are the same'], answer: 1, explain: 'Reservations bill every hour of the term; part-time use favours pay-as-you-go.' },
        { q: 'In KQL, what does `summarize count() by bin(timestamp, 5m)` do?', options: ['Deletes old rows', 'Counts rows in 5-minute time buckets', 'Sorts by timestamp', 'Joins two tables'], answer: 1, explain: 'bin() groups timestamps into fixed buckets; summarize aggregates per bucket.' },
      ],
    },
  ],
}
