# Angular + Google ADK Workshop — Personal Finance Agent

A hands-on workshop project for building an AI-powered personal finance assistant using **Google ADK (TypeScript)** and **Angular 21**, featuring **generative UI** — where agent tool responses drive dynamic component rendering in the frontend.

## Architecture

```
┌──────────────────────┐     SSE / POST      ┌──────────────────────┐     REST      ┌──────────────┐
│   Angular Frontend   │ ──────────────────►  │   Express + ADK      │ ───────────►  │  json-server  │
│   localhost:4200     │ ◄──────────────────   │   localhost:8000     │ ◄───────────  │  localhost:3001│
│                      │   streaming events   │   (Gemini 2.0 Flash) │   JSON data  │  (mock DB)    │
└──────────────────────┘                      └──────────────────────┘              └──────────────┘
```

- **Frontend** — Angular 21 app with a chat interface. Tool responses from the agent are rendered as dynamic Angular components (generative UI).
- **Backend** — Custom Express server wrapping the Google ADK `Runner`. Handles CORS, session management, and SSE streaming. The agent has tools that call json-server for data.
- **Mock DB** — json-server serving `db.json` with 100 transactions and 11 categories.

## Prerequisites

- Node.js 20+
- A Google Gemini API key ([get one here](https://aistudio.google.com/apikey))

## Getting Started

### 1. Clone and install dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Set up your API key

Create a `backend/.env` file:

```
GOOGLE_GENAI_USE_VERTEXAI=FALSE
GOOGLE_GENAI_API_KEY=your_api_key_here
```

### 3. Run the backend (Terminal 1)

```bash
cd backend
npm start
```

This starts two processes concurrently:
- **json-server** on port `3001` — mock transaction database
- **Express + ADK agent** on port `8000` — agent server with SSE streaming

### 4. Run the frontend (Terminal 2)

```bash
cd frontend
ng serve
```

Open http://localhost:4200 and start chatting with the agent.

## What's Already Built

- **One working tool** — `list_transactions` fetches all transactions and renders them as a table in the chat
- **Generative UI pipeline** — tool name → component registry → dynamic Angular component rendering via `NgComponentOutlet`
- **`TransactionTable` component** — renders the `list_transactions` tool response as an HTML table
- **`DynamicCard` component** — a pre-built freeform renderer that supports three visualization types (`table`, `bar-chart`, `pie-chart`) using pure CSS. **Not wired up yet** — that's your job.
- **SSE streaming** — agent responses stream in real-time to the chat UI
- **100 mock transactions** spanning Dec 2025 – Feb 2026, with intentional patterns to discover (duplicate subscriptions, spending trends, anomalous charges, uncategorized items)

## Project Structure

```
backend/
├── agent.ts          # ADK agent definition + tools (YOUR MAIN WORKSPACE)
├── server.ts         # Express server wrapping ADK Runner
├── db.json           # Mock database (100 transactions, 11 categories)
├── package.json
└── .env              # API key (not committed)

frontend/src/app/
├── models/types.ts                           # TypeScript interfaces
├── services/agent.service.ts                 # SSE client service
└── components/
    ├── chat/                                 # Chat UI component
    ├── transaction-table/                    # Renders list_transactions results
    ├── dynamic-card/                         # Pre-built chart/table renderer (UNUSED)
    └── component-registry.ts                 # Tool name → Component mapping
```

## Data Model

**Transaction** — `id`, `date`, `merchant` (nullable), `categoryId`, `amount`, `type` (debit/credit), `description`

**Category** — `id`, `name`, `monthlyBudget` (nullable)

Built-in categories: `food`, `gas`, `electricity`, `rent`, `entertainment`, `shopping`, `healthcare`, `transport`, `subscriptions`, `income`, `other`

json-server supports full REST: `GET /transactions`, `GET /transactions/:id`, `POST`, `PUT`, `PATCH`, `DELETE`, and query params like `?categoryId=food&type=debit`.

---

## Workshop Tasks

### Task 1 — Add parameters to `list_transactions`

The current tool fetches **all** transactions with no filtering. Add Zod parameters so the agent can filter by category, date range, type, or merchant.

**Files to edit:** `backend/agent.ts`

<details>
<summary>Hints</summary>

- Add optional Zod fields: `categoryId`, `startDate`, `endDate`, `type`, `merchant`
- Build query params from the provided fields and append them to the json-server URL
- json-server supports `?categoryId=food&type=debit&date_gte=2026-01-01&date_lte=2026-01-31`
- Update the tool description so the agent knows what filters are available
</details>

### Task 2 — Add CRUD tools

Create new tools for managing transactions: `get_transaction`, `delete_transaction`, `edit_transaction`, and `clone_transaction`.

**Files to edit:** `backend/agent.ts`

<details>
<summary>Hints</summary>

- `get_transaction` — takes `id`, calls `GET /transactions/:id`
- `delete_transaction` — takes `id`, calls `DELETE /transactions/:id`
- `edit_transaction` — takes `id` + optional fields, calls `PATCH /transactions/:id`
- `clone_transaction` — takes `id` and optional `newDate`, fetches the transaction, strips the id, POSTs a copy
- Don't forget to add each new tool to the `tools` array in the agent definition
- Update the agent instruction to mention the new capabilities
</details>

### Task 3 — Build a `get_spending_summary` tool with generative UI

Create a tool that returns spending data as structured output, then wire it up to the `DynamicCard` component to render as a bar chart or pie chart.

**Files to edit:** `backend/agent.ts`, `frontend/src/app/components/component-registry.ts`

<details>
<summary>Hints</summary>

- The tool should fetch transactions, aggregate spending by category, and return a `DynamicCardData` object:
  ```ts
  {
    type: 'bar-chart',  // or 'pie-chart'
    title: 'Spending by Category',
    data: [
      { label: 'Food', value: 485.30 },
      { label: 'Rent', value: 1500.00 },
      ...
    ]
  }
  ```
- Register the tool in the component registry:
  ```ts
  import { DynamicCard } from './dynamic-card/dynamic-card';
  // ...
  'get_spending_summary': DynamicCard,
  ```
- The `DynamicCard` component is already built and handles `bar-chart`, `pie-chart`, and `table` types — you just need to feed it the right data shape
</details>

### Task 4 — Build an anomaly detection tool with generative UI

Create a `detect_anomalies` tool that analyzes transactions and flags suspicious patterns (duplicate subscriptions, unusual amounts, uncategorized transactions), returning results through the `DynamicCard` component.

**Files to edit:** `backend/agent.ts`, `frontend/src/app/components/component-registry.ts`

<details>
<summary>Hints</summary>

- Fetch all transactions and look for: duplicate subscriptions (Spotify + Apple Music), unusually large charges, transactions with `categoryId: "other"` or null merchant
- Return a `DynamicTableData`:
  ```ts
  {
    type: 'table',
    title: 'Anomalies Detected',
    columns: ['Issue', 'Transaction', 'Amount', 'Date'],
    rows: [
      ['Duplicate subscription', 'Apple Music', 10.99, '2026-01-05'],
      ...
    ]
  }
  ```
- Register it: `'detect_anomalies': DynamicCard`
</details>

### Bonus — Create your own tool and component

Build something new. Ideas:
- A `budget_vs_actual` tool that compares spending to `monthlyBudget` from categories
- A `monthly_trend` tool that shows spending over the 3-month period as a bar chart
- A completely custom Angular component for a tool you design
