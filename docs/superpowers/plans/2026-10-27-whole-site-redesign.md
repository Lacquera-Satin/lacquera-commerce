# Lacquera Whole-site Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans for this tightly coupled design/copy/generator change. Steps use checkbox syntax for tracking.

**Goal:** Replace inconsistent customer presentation and generic copy across all80 customer routes with a coherent, factual Lacquera design, delivered in Figma and an unmerged GitHub PR.
**Architecture:** Keep static/Python-generated pages and vanilla JS. Introduce documented tokens plus a final deterministic design/copy generation stage; rebuild relevant layouts without changing functional selectors, pricing source or backend. All work uses an isolated copy and separate branch.
**Tech Stack:** HTML/CSS/JS, Python3, TypeScript Worker, Figma Plugin API, existing Node tooling.
**Spec:** docs/superpowers/specs/2026-10-27-whole-site-redesign-design.md

## Global Constraints
- All80 customer routes, English only, Cotton Cardstock primary; no invented facts.
- Retain APIs/auth/backend, price and business data, policy meaning and production configuration.
- USD49.99 design help once; free kit with shipping by destination; no trial prints.
- Separate branch/PR; no merge, production deploy, DNS change or production data writes.

## Review Focus
- Generated pages: rebuilding content must preserve the redesign and existing routes.
- Deep page types: apply styles to all families, not just showroom home.
- Configuration: zero/unknown price and sample/design contexts must retain behavior.
- Touch/keyboard/reduced motion: content and forms remain available without hover/animation.
- Legal and references: preserve policy content and competitor/AI/material evidence disclosures.

### Task1: Discovery and design
- [x] Verify Figma/GitHub access and production baseline; create isolated branch/copy.
- [x] Inventory80 routes and13 families; lock facts and contracts.
- [x] Obtain fresh builder review of this specification, resolve routine issues.
- [ ] Build new Figma foundations and import photos (done); complete desktop/mobile page-family mockups later, as expressly deferred by owner after the Starter MCP limit.

### Task2: Customer generation and presentation
Files: new scripts/redesign-content.json, scripts/build-redesign.py, public/redesign.css; targeted scripts/build-showroom.py; package.json content script. Test: scripts/verify-redesign.py.
- [x] Write meaningful regression checks for route/source-data parity, policy text and final design stage before implementation; see them fail for missing design layer.
- [x] Create responsive shared customer tokens/styles and distinct page-family layouts. Preserve functional classes/IDs and states.
- [x] Rewrite repetitive customer text using an explicit reviewed content map; preserve facts and policy bodies. Rebuild home/detail entry structures in the correct source generation step.
- [x] Add the final content stage to the existing build chain and generate all pages. Run checks and inspect representative pages at desktop/tablet/mobile.

### Task3: Functional validation and review
- [x] Run existing TypeScript, audit, design/artwork/carousel/project-flow/chat tests and20 disposable-local integration checks.
- [x] Check navigation, galleries/lens/filter, sample persistence/request, price context and49.99 once, form errors/success, chat/admin boundary in the local preview.
- [x] Verify route coverage80/80 and source regeneration idempotence; no modifications to backend/business/policy/production config.
- [x] Fresh whole-change review; fix concrete issues and repeat affected checks only.

### Task4: PR handoff
- [x] Synchronize source through GitHub to the separate branch without changing main.
- [x] Create and attach an unmerged PR with Figma nodes, screenshots, coverage and test evidence.
- [x] Deliver Figma, PR, local preview/artifacts, remaining limitations/facts, and explicit not-published status.

Handoff: draft PR https://github.com/Lacquera-Satin/lacquera-website/pull/1; local preview http://127.0.0.1:8795/. Full Figma screens remain owner-approved deferred scope. No merge or deployment.
