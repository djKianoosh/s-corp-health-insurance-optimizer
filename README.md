# S-Corp Health Insurance Optimizer (2027 Rules)

[![Live Web App](https://img.shields.io/badge/Live_App-AI_Studio_Cloud_Run-2563eb?style=for-the-badge&logo=googlecloud&logoColor=white)](https://ais-pre-su4ghorqufbaxhjw3dqqi2-22665826049.us-west2.run.app)
[![Open in Google AI Studio](https://img.shields.io/badge/Open_in-Google_AI_Studio-4285F4?style=for-the-badge&logo=google&logoColor=white)](https://aistudio.google.com)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-emerald?style=for-the-badge)](LICENSE)

> A modern financial modeling engine designed for S-Corporation owners (>2% shareholders) and CPAs to evaluate and optimize health insurance funding strategies under **Tax Year 2027 statutory guidelines**.

---

## 📸 2027 Application Preview

![S-Corp Health Insurance Optimizer 2027 Dashboard Preview](./screenshot.png)

---

## 🚀 Quick Launch

| Environment | Link / Action | Description |
| :--- | :--- | :--- |
| 🌐 **Live Web Application** | [**Launch Optimizer App**](https://ais-pre-su4ghorqufbaxhjw3dqqi2-22665826049.us-west2.run.app) | Instant access to the hosted production applet on Google Cloud. |
| ⚡ **Open in Google AI Studio** | [**Open in AI Studio Build**](https://aistudio.google.com) | Fork, customize, or build upon this applet in your own Google AI Studio project. |
| 💻 **Local Development** | [**Developer Setup Guide**](#-local-developer-setup) | Clone and run locally using Vite and Node.js. |

---

## 🎯 Purpose & Core Decision

For S-Corp owners (2% shareholders), health insurance coverage offers two distinct paths that are frequently in conflict:

1. **Scenario 1: S-Corp Deduction Path (SEHI)**
   * Premium is paid or reimbursed by the S-Corporation.
   * Reported as taxable compensation in **Box 1 of Form W-2**, but exempt from FICA/Medicare under **IRS Notice 2008-1**.
   * Claimed as an above-the-line deduction on **Form 1040 Schedule 1 (Line 17)**, limited to S-Corp Medicare wages.
   * *Primary benefit:* Effectively pays premiums with 100% income-tax-free dollars without ACA eligibility risk.

2. **Scenario 2: ACA Subsidies Path (PTC)**
   * Premium is paid personally with after-tax funds (foregoing the SEHI deduction).
   * Qualifies for the **Premium Tax Credit (PTC) via Form 8962** based on household Modified Adjusted Gross Income (MAGI).
   * *Primary benefit:* Subsidies can dramatically reduce net premium costs if household MAGI remains safely below statutory thresholds.

---

## ✨ 2027 Key Features

* **2027 HHS Federal Poverty Guidelines (All 50 States & D.C.):** Accurate baseline calculations based on official 2027 coverage year guidelines ($15,960 base + $5,680/person in the 48 contiguous states & D.C., plus Alaska and Hawaii schedules).
* **Dynamic Form 8962 PTC Sliding-Scale Engine + Manual Override:** Dynamically computes expected household contribution percentages and Premium Tax Credits against the Benchmark Silver Plan (SLCSP) under both the **Strict 400% FPL Cliff** and **Extended Subsidies (8.5% cap)** scenarios.
* **IRS Rev. Proc. 2014-41 Combined ACA + SEHI Solver:** Iterative circular solver allowing S-Corp >2% shareholders on an individual ACA Marketplace policy to claim *both* the Premium Tax Credit (Form 8962) and the Self-Employed Health Insurance (SEHI) deduction (Form 7206 / Schedule 1) on the net unsubsidized premium.
* **S-Corp Schedule K-1 Profit, 25% Employer 401(k) Profit Sharing & QBI (§ 199A) Modeling:** Accurately models Form 1120-S officer compensation deductions, Form 7206 Medicare wage caps, Federal + State marginal tax savings, and the 20% Section 199A Qualified Business Income (QBI) deduction interaction.
* **Spouse Attribution (IRC § 318) & Employer Coverage (ESI) Firewall:** Enforces IRC § 318 constructive ownership rules when a spouse is employed by the S-Corp, and warns when an outside spouse's employer health plan triggers the IRC § 162(l)(2)(B) SEHI bar and ACA § 36B subsidy firewall.
* **One-Click MAGI Cliff Optimizer & Interactive Cliff Curve:** Calculates exact remaining 2027 contribution room across Household HSA ($4,500/$9,000), Employee 401(k) ($24,500), S-Corp 25% Employer 401(k), and Capital Loss Harvesting ($3,000) to drop MAGI below 400% FPL with a single click.
* **Versioned JSON Input Schema (`v1.0`) & Import/Export:** Export scenarios or validate and import JSON profiles generated offline from W-2s, Schedule K-1, 1099s, and Marketplace quotes.
* **AI Financial Advisor with Search Grounding:** Powered by **Google Gemini 2.5 Flash** with live Google Search grounding to cite IRS Notice 2008-1, Form 7206, Form 8962, and Rev. Proc. 2014-41 rules.

---

## 📥 JSON Input Schema & Import/Export

Rather than manually typing every figure into the UI, you can review your financial reports (W-2s, Form 1120-S Schedule K-1, 1099s, and ACA Marketplace quotes) separately, produce a validated JSON profile, and load it directly via **JSON Profile → Import** in the inputs card.

* **JSON Schema (Draft 2020-12):** [`schemas/financial-inputs.v1.schema.json`](./schemas/financial-inputs.v1.schema.json)
* **Annotated Example Profile:** [`schemas/financial-inputs.example.json`](./schemas/financial-inputs.example.json)

```json
{
  "$schema": "https://raw.githubusercontent.com/djKianoosh/s-corp-health-insurance-optimizer/main/schemas/financial-inputs.v1.schema.json",
  "schemaVersion": "1.0",
  "taxYear": 2027,
  "metadata": {
    "label": "2027 Baseline Profile",
    "notes": "Generated from payroll + K-1 review"
  },
  "inputs": {
    "sCorpOwner": { "grossPay": 85000, "preTax401k": 6000, "hsaNonTaxable": 3500 },
    "marginalTaxRate": 24,
    "annualPremium": 16500,
    "householdSize": 3
  }
}
```

Only `sCorpOwner.grossPay`, `marginalTaxRate`, `annualPremium`, and `householdSize` (plus `acaPlan` when `useSeparateAcaPlan` is `true`) are required; any omitted optional fields default safely to zero/baseline settings, and unknown keys or invalid types are flagged inline before applying.

---

## 🛠️ Open in Your Own Google AI Studio Project

Anyone can import and run this repository in their own Google AI Studio project to modify prompts, add features, or connect their own Google Cloud environment:

1. Visit [Google AI Studio](https://aistudio.google.com).
2. Click **Create New Applet** or **Import**.
3. Select **Import from GitHub** and enter this repository URL:
   ```
   https://github.com/djKianoosh/s-corp-health-insurance-optimizer
   ```
4. AI Studio will automatically build the container and deploy the app to your private development environment.
5. In **Settings > Secrets**, your `GEMINI_API_KEY` is automatically provisioned for the AI Financial Advisor.

---

## 💻 Local Developer Setup

If you prefer to run and develop the application locally:

### 1. Prerequisites
* **Node.js**: v20 or higher
* **Package Manager**: npm, pnpm, or bun

### 2. Clone the Repository
```bash
git clone https://github.com/djKianoosh/s-corp-health-insurance-optimizer.git
cd s-corp-health-insurance-optimizer
```

### 3. Install Dependencies
```bash
npm install
```

### 4. Configure Environment (Optional)
To use the Gemini AI Advisor locally, create a `.env.local` file:
```bash
GEMINI_API_KEY=your_gemini_api_key_here
```

### 5. Start the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 6. Build for Production
```bash
npm run build
```

---

## 🔒 Privacy & Security

* **100% Client-Side Calculations:** All mathematical computations and tax simulations run entirely within your local browser runtime.
* **Zero Database Storage:** This application does not connect to an external database to store or track user inputs or financial records.
* **Secure AI Processing:** When invoking the AI Financial Advisor, only the anonymized numeric inputs visible on screen are sent to the Gemini API for qualitative synthesis.

---

## 📄 License

This project is open-source under the [MIT License](LICENSE).