# Azure, Visually

Resource Manager, regions, identity, compute, messaging, storage, networking and cost, explained with live animations.

Nine interactive simulations of how Microsoft Azure works: deploy a template and preview its changes, fail a zone or a region, follow a sign-in token, watch a scale set flap, swap deployment slots, dead-letter a poison message, and test network rules packet by packet.

**Live site:** https://srikanthvodnala21.github.io/azure-visual-course/

![Home page](docs/screenshots/home.png)

## What is inside

- **9 animated chapters**, each built around one large interactive scene.
- **54 narrated steps**: press *Auto-play* and each step re-poses the animation to show exactly what the text describes, or step through at your own pace.
- **Hands-on controls** in every scene (sliders, toggles, clickable diagrams) to experiment freely.
- A **deep dive** and **key points** for every chapter, plus **27 quiz questions** with explanations.
- **Progress tracking** saved in your browser (no account, no tracking), **dark and light themes**, keyboard-friendly controls, reduced-motion support and a responsive layout for phones and tablets.

## Chapters

| # | Chapter | What you will see |
|---|---|---|
| 1 | **Azure Resource Manager and Infrastructure as Code** | Management groups, subscriptions and resource groups; how every request is checked; and declarative templates. |
| 2 | **Regions, Region Pairs and Availability Zones** | Where Azure runs, how zones isolate failures, and how paired regions protect against disasters. |
| 3 | **Microsoft Entra ID: Sign-in, Tokens and Managed Identities** | Follow a real sign-in: redirect, MFA, authorization code, JWT, API call, Conditional Access, and passwordless app identities. |
| 4 | **VMs, Fault Domains and Scale Sets** | How Azure spreads VMs to survive rack failures and maintenance, and how scale sets autoscale without flapping. |
| 5 | **App Service and Azure Functions** | Host web apps without managing servers, deploy with zero downtime, and run code on events. |
| 6 | **Messaging: Service Bus, Event Grid and Event Hubs** | Queues, competing consumers, dead-lettering, topics, push events and event streams, and when to use which. |
| 7 | **Storage Tiers, Redundancy and Cosmos DB Consistency** | Access tiers, LRS vs ZRS vs GRS vs GZRS against real failures, and the five consistency levels. |
| 8 | **VNets, NSG Rules, Hub-and-Spoke and Private Endpoints** | Private networks, rule evaluation by priority, connecting networks safely, and keeping PaaS off the internet. |
| 9 | **Monitoring, Alerts and Cost Management** | Metrics, logs and traces; alerts that page the right people; KQL; budgets; and paying less. |

## Screenshots

| | |
|---|---|
| ![Chapter scene](docs/screenshots/chapter-a.png) | ![Chapter scene, light theme](docs/screenshots/chapter-b.png) |

## Run it locally

Requires Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check and build into dist/
npm run preview    # serve the production build
```

## How it is built

- **React + TypeScript + Vite**, styled with **Tailwind CSS**, page transitions with **Motion**.
- Every scene is hand-drawn on an HTML **canvas** with a small animation kit (`src/kit`): a DPR-aware `Canvas` that pauses when off screen, a step clock that replays a scene when the narration step changes, and an animated sequence-diagram renderer.
- Course content lives in `src/course/index.ts` (chapters, narration, deep dives, quizzes); scenes live in `src/course/scenes/` and load on demand.
- Hash-based routing, so the static build works on GitHub Pages without any server configuration.

## Deployment

Pushing to `main` runs `.github/workflows/deploy.yml`, which type-checks, builds and publishes `dist/` to GitHub Pages.

## Contributing

Ideas, corrections and new scenes are welcome. Fork the repository, create a branch, run `npm run build` to make sure everything type-checks, and open a pull request with a screenshot of any visual change.

## Note

Independent, unofficial learning project. Not affiliated with, endorsed by, or sponsored by Microsoft. Azure and related product names are trademarks of Microsoft Corporation. Prices shown are approximate and for illustration; check the official pricing pages.

## License

[MIT](LICENSE)
