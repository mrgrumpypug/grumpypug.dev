---
title: A mesh handoff on disk
description: Keep the coordinate convention and processing history beside an exported mesh.
date: 2026-12-08
updated: 2026-12-08
version: "0.1"
tags: [Geometry, Pipelines]
---

## Record the frame

Save the unit, up axis and handedness alongside the mesh. A millimetre part imported as metres can still look plausible when the viewer fits it to the window. Include one dimension with a known physical length so scale can be checked independently.

## Resume at the boundary

Keep the input and output of each destructive cleanup pass in separate files. Open the output in a fresh viewer and measure the reference dimension before handing it to the next stage.
