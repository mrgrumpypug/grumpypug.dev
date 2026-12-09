# How the overlay works

The sandbox keeps the model, annotation surface and tutorial guide in separate layers. Every tutorial step names a target in the viewport, explains the action and carries a shortcut hint.

## From mark to target

A circle or arrow records positions as fractions of the viewport. The browser uses the question and mark to choose a sample tutorial. It highlights one target at a time and advances when you select it.

## Shared components

AnnotationCanvas captures marks. HighlightLayer positions each target. StepCard presents the instruction and its rationale. FloatingBubble restores the session after you hide the guide.

## Local desktop scaffold

The companion Python server validates tutorial JSON and returns deterministic mock grounding over stdio. The Tauri scaffold separates the click-through canvas from the interactive HUD. The browser demo runs independently of both.
