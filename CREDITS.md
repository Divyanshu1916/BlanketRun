# Credits and AI disclosure

The Blanket Run brief is one of the [Winter Hacks prompts](https://www.wemakedevs.org/aws/winter) from WeMakeDevs in collaboration with AWS Builder Center. No organiser artwork or code is included. The map is an original schematic with invented road geometry and sample points. Names, quantities and handoffs are fictional. Domain research and links are in [the research notes](docs/RESEARCH.md).

OpenAI ChatGPT/Codex provided substantial assistance with idea evaluation, product design, software implementation, tests, research, documentation, the narration script and demo production. Anyone submitting the project should describe only their own verified human contributions.

## Distributed components

| Component | Use | License |
| --- | --- | --- |
| [Cedar contributors](https://github.com/cedar-policy/cedar) | Official Cedar WebAssembly engine and JavaScript bindings, version 4.16.0 | [Apache 2.0](licenses/Cedar-Apache-2.0.txt) |
| [Lucide](https://lucide.dev/) and Feather contributors | Selected SVG paths extracted into the icon module | [ISC and underlying notices](licenses/Lucide.txt) |
| [DM Sans](https://github.com/googlefonts/dm-fonts) via Fontsource | Latin UI font distributed in WOFF2 | [SIL OFL 1.1](licenses/DM-Sans-OFL.txt) |
| [Noto Sans Devanagari](https://github.com/notofonts/devanagari) via Fontsource | Hindi handoff note font | [SIL OFL 1.1](licenses/Noto-Devanagari-OFL.txt) |

## Tools and demo

Node.js 24 provides HTTP, the SQLite binding and the test runner. esbuild (MIT) bundles the browser edition. Prettier (MIT) formats the source. The lockfile records dependency versions.

The Indian English demo uses screen captures from 28 steps in the working offline application, with an overlaid pointer and explanatory highlights. The concurrency test card reproduces the local server test output from `npm run race`. The recording was assembled with Playwright, Chromium, @napi-rs/canvas (MIT), FFmpeg and an original synthesized musical cue. The video also uses [DM Mono](https://github.com/google/fonts/tree/main/ofl/dmmono) under SIL OFL 1.1. Voiceover was synthesized with [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) using the hm_omega preset and English phonemes, ONNX Runtime and kokoro-onnx. The model is published under Apache 2.0. No voice model or runtime is included in this source tree. No AWS managed service, live shelter data or third-party map tile provider was used.
