---
title: "Sample AI Security Architecture Brief (Redacted Reference)"
subtitle: "Reference template showing the 2–4 page customer-facing deliverable included in every Tier 1 Agentic Architecture & Isolation Audit to unblock enterprise InfoSec reviews."
description: "A redacted, sanitized example of the executive and InfoSec-ready AI Security Architecture Brief delivered by Prominence Systems in Tier 1 audits."
publishedAt: "2026-12-18"
category: "Sample Deliverable"
readingTime: "5 min read"
artifactLabel: "Sample Brief"
order: 2
featured: false
---

> **Redaction Notice:** This is a sanitized structural reference using a fictional B2B SaaS platform (**AcmeOps AI**) to illustrate the format and depth of the customer-facing **AI Security Architecture Brief** delivered in a Tier 1 audit. Client engagements replace placeholders with verified, stack-specific diagrams, policy excerpts, and empirical CI/CD test results.

---

## Document Control

- **System Reviewed:** AcmeOps Autonomous Support & Triage Agent (Staging v2.4)
- **Prepared For:** Enterprise Customer InfoSec & Architecture Review Teams
- **Assessment Scope:** 4-Boundary Agentic Architecture & Isolation Audit (Tier 1)
- **Status:** Post-Remediation Reference Target *(replace with verified audit date and SHA in client delivery)*

## 1. Executive Summary

AcmeOps processes untrusted external content (inbound support emails, ticket attachments, and customer-uploaded knowledge-base documents) and invokes authenticated write tools across customer-authorized SaaS integrations. Because LLM prompt guardrails cannot provide hard security guarantees against indirect prompt injection, AcmeOps enforces **deterministic isolation, credential, egress, and audit boundaries outside the model loop**.

No customer API keys, OAuth refresh tokens, or database credentials reside inside the untrusted execution sandbox. All external requests traverse an identity-bound outer proxy with default-deny egress, and multi-tenant retrieval permissions are enforced at the database layer before content reaches the model context.

## 2. Trust Boundary Summary (4-Boundary Model)

| Boundary | Threat Class Mitigated | Target Production Control | Verification Artifact |
| :--- | :--- | :--- | :--- |
| **B1: Execution / Runtime** | Arbitrary code/parser escape, cross-task state carryover | Ephemeral per-task sandbox (`agent-sandbox` + Kata/gVisor), read-only rootfs, dropped capabilities, `RuntimeDefault` seccomp | Pod spec & admission policy check |
| **B2: Credential & Tool IAM** | Indirect prompt injection exfiltrating secrets or escalating writes | Zero ambient secrets in sandbox; outer-proxy injects short-lived, tenant- & action-scoped tokens; human approval gate for destructive write scopes | Outer-proxy route policy + negative IAM test trace |
| **B3: Tenant Data & Egress** | Cross-tenant RAG leakage, SSRF to cloud metadata, covert exfiltration | Row-level / namespace-enforced tenant ACLs in vector DB; L3/L4 default-deny egress blocking `169.254.169.254/32` and RFC1918 | NetworkPolicy manifest + cross-tenant canary test |
| **B4: Trajectory & Audit** | Multi-turn goal drift, silent security regressions across model swaps | Out-of-band proxy audit logs + OTel spans joined on `rollout_id`; CI/CD multi-turn adversarial suite with deterministic canary oracles | Immutable log export schema + CI regression report |

## 3. Data Handling & Credential Lifecycle

1. **Tenant Isolation:** Every request carries a cryptographically verified `tenant_id` issued by the API gateway—never parsed from user-supplied text or LLM tool arguments.
2. **Secret Storage & Injection:** Upstream OAuth refresh tokens remain in a KMS-encrypted secret store accessible only to the outer credential broker. The agent worker receives no raw bearer token.
3. **Destructive Action Controls:** High-impact write actions (e.g., bulk refunds, role elevation, external email dispatch) require out-of-band policy authorization or explicit human-in-the-loop approval outside model control.
4. **Ephemeral Teardown:** Sandbox scratch volumes are destroyed on task completion; no persistent customer data is retained on worker nodes.

## 4. Residual Risk & Planned Hardening Roadmap

Enterprise InfoSec teams value candid disclosure of open items alongside verified mitigations. Client briefs include an explicit table mapped to ticket-ready engineering issues:

| ID | Residual Risk / Gap | Severity | Target Milestone | Engineering Owner |
| :--- | :--- | :--- | :--- | :--- |
| `REM-01` | Browser-automation worker shares warm profile across low-risk retries | Medium | Pre-GA | Platform Infra |
| `REM-02` | Outbound MCP connector permits broad `repo:write` scope instead of path-scoped PR token | High | Immediate | Identity / Backend |
| `REM-03` | CI/CD adversarial eval suite runs nightly rather than blocking PR merges | Low | Next Sprint | AI Platform |

## 5. Continuous Verification

Prompt templates, MCP tool schemas, model checkpoints, and egress policies change frequently. AcmeOps gates production changes via:

- **Static policy checks** on sandbox specs, NetworkPolicies, and MCP permission manifests in pull requests.
- **Automated multi-turn adversarial evals** tracking Attack Success Rate (ASR) with Wilson score confidence intervals against deterministic tool and canary oracles.
- **Out-of-band audit trails** retaining correlated `rollout_id` records for incident triage and customer security reviews.

---

### How Teams Use This Artifact

During enterprise procurement, founding and engineering leads attach the completed, client-specific brief alongside their SOC 2 or pen-test summary. It answers the exact questions Fortune 500 InfoSec architects ask first—*where do credentials live, how is tenant data isolated, what stops SSRF/exfiltration, and how do you catch regressions?*—in under five minutes.
