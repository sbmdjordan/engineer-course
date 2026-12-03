# Engineer Course

A phone app that teaches someone with no experience how to write software in 20-minute sessions, and works without an internet connection.

I built it so learning could fit into spare moments on a phone, with practice that sticks.

## What it does

- Short lessons, one idea each. You type and run real code on your phone and are told straight away if it works.
- Questions from past lessons come back after one day, then two, four, eight and so on, so they're remembered.
- "Job tryouts": short scenarios from nine kinds of software job. You rate how each felt, and later stages are ordered around the one that suits you.
- Each stage ends with a laptop project matched to that job.
- Progress moves between phone and laptop with a short code. No account needed.

## What goes wrong without it

Most coding courses need a laptop and a steady connection, so practice waits until both are free. Without spaced repeats, most of a lesson is forgotten within days.

## How it's built

- Plain HTML, CSS and JavaScript, installable on a phone and fully offline
- Python runs inside the browser (Pyodide), in a background process so a stuck program can be stopped
- A small Cloudflare Worker keeps progress in step across devices
- Automated tests run before every release, including a browser test of every exercise
- Published on GitHub Pages

## How to view it

Visit https://sbmdjordan.github.io/engineer-course/ on a phone.
