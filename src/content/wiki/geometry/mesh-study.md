---
title: Sampling a torus knot
description: Build the homepage wireframe from a closed curve and a ring of vertices at each sample.
date: 2026-12-08
updated: 2026-12-08
tags: [Geometry, Rendering]
version: "0.1"
---

## Trace the centerline

The drawing on the homepage follows a (2, 3) torus knot. The centerline winds twice around the torus axis while circling its tube three times. Sampling the parameter at 72 equally spaced angles produces a closed chain.

## Give the curve a surface

At each sample, estimate the tangent from the neighboring points. Construct two perpendicular directions in the plane normal to that tangent. Place twelve equally spaced vertices on a small circle in that plane.

## Close the seams

Connect neighboring rings with quadrilaterals. The final vertex in each ring connects back to its first vertex, and the final ring connects back to the first ring. These wraparound connections make the two seams explicit.

## Draw without a renderer

Project the vertices into two dimensions, sort faces by depth and draw their edges over a solid face fill. This small drawing uses an orthographic view and painter ordering. The static SVG is generated during the site build. Its 864 faces need no client-side graphics runtime.
