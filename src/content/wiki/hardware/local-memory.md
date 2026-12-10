---
title: Measuring a local memory budget
description: Compare peak memory at model load, inference and mesh export.
date: 2026-12-08
updated: 2026-12-08
version: "0.1"
tags: [Hardware, Pipelines]
---

## Pick a repeatable scene

Use the same reference image, output resolution and model revision for each pass. Record the free system and graphics memory before loading the model.

## Separate the peaks

Sample memory while loading weights, generating geometry and extracting the final surface. Note which intermediate buffers survive a stage boundary. A peak that appears during export calls for a different change than a peak during inference.
