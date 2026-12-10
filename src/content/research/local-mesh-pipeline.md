---
title: A replayable local mesh pipeline
description: A proposed artifact format records mesh units, coordinate transforms and cleanup passes. The draft sketches a replay test for comparing two exports on a consumer workstation.
year: 2026
authors: [grumpypug]
type: Whitepapers / PoCs
venue: Engineering notebook
status: Sample whitepaper
pdf: /research-files/local-mesh-pipeline.pdf
---
## Proposed check

Export the generated mesh, its transform and its unit convention as a single revision. Reopen the revision in a fresh process and measure a reference edge before running the next cleanup pass.
