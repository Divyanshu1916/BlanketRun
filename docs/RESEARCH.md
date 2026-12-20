# Why Blanket Run

Research and product decision · 20 December 2026

## Start with a specific winter problem

A student collecting donations may see an open request in a group chat even after somebody else has taken it. A second failure occurs when new donations arrive while a volunteer is driving. Reducing the count on the shelter screen cannot put a physical blanket back on the collection desk. These are scenarios to validate with volunteers, drawn from the organiser’s brief. They are not observations from interviews.

Delhi’s [Shelter Homes page](https://delhishelterboard.in/main/?page_id=3346) links a winter action plan, rescue teams and NGO occupancy reporting. Its [donation procedure, page 9](https://delhishelterboard.in/main/wp-content/uploads/2023/11/SOP-for-donation.pdf#page=9) describes usable items, a caretaker handoff, a donation slip and a stock register. This informed the usable-stock prompt, separate receiving identity, and printable internal record. The prototype cannot issue official DUSIB slips.

The [IFRC logistics publication, page 18](https://www.ifrc.org/sites/default/files/2023-09/20230913_GreenResponse_Logistics.pdf#page=18) discusses coordination of in-kind donations using information about outstanding needs and donations. That distinction matters here. A request can remain physically outstanding even after every item has been assigned. The dispatch queue should see only its unassigned portion.

## What the event rewards

The [Winter Hacks overview](https://www.wemakedevs.org/aws/winter) identifies five considerations. The [rulebook](https://www.wemakedevs.org/aws/winter/rules) places particular importance on what can actually be seen in the submission video. There are no published numerical weights used in this comparison.

| Consideration | Evidence in this build |
| --- | --- |
| Idea and impact | A volunteer avoids a duplicate pickup. Two caretakers share a changed delivery. |
| Use of AWS | The actual Cedar engine returns a deny with the policy names and current resource values. |
| Usability | The next action appears on the active run. A bilingual note and printed handoff record travel outside the app. |
| Execution | Reproducible concurrent HTTP requests, stale-plan checks, returns and full stock accounting. |
| Demo | A continuous example from one contested bundle through two independently acknowledged stops. |

The organiser’s [First Commit recap](https://www.wemakedevs.org/blogs/first-commit-hackathon-recap-and-whats-next) describes Suraksha, where the person operating the software differs from the person receiving help. It also describes Beacon’s approval step after a proposed fix. Those examples suggested two design choices here. A caretaker confirms the outcome, and a driver approves a proposed change before the new stop is assigned.

The [Environmental Hacks recap](https://www.wemakedevs.org/blogs/environmental-hacks-recap-what-india-built-for-the-planet) describes locally experienced problems and a large number of entries. The [Winter Hacks announcement](https://www.wemakedevs.org/blogs/announcing-winter-hacks) stresses showing an actual user flow and AWS in the recording. A recognizable failure and a visible recovery are more useful for this project than claiming a long list of services.

## Comparison of all six ideas

The following is a design judgment for this build window, independent of the organisers’ scoring.

| Project | Compelling demonstration | Main uncertainty in this build |
| --- | --- | --- |
| Fog Mode | Show how a delayed train changes a transfer decision. | Reliable delay updates, alternatives and platform-transfer assumptions need route-specific validation. The [Indian Railways schedule page](https://www.indianrail.gov.in/enquiry/SCHEDULE/TrainSchedule.html?locale=enINDIAN) has limits on train coverage. A static itinerary cannot substantiate live reliability. |
| Shaadi Seating Solver | Repair the smallest number of table assignments after a late family RSVP. | Strong second choice. [Wedding Charts](https://weddingcharts.com/help/auto-arrange-seating) already groups parties and separates pairs. An entry would need to demonstrate a measurable improvement in accessibility, warmth and seating stability at scale. |
| Clear Air Window | Show two grounds and explain why old data changes the recommendation. | [OpenAQ’s latest-reading documentation](https://docs.openaq.org/resources/latest) warns about out-of-order ingestion. Recommending a future practice time adds forecasting and calibration beyond the latest sensor sample. |
| Andaaz Se | Turn speech and a gesture into a recipe cue. | [Amazon Transcribe](https://docs.aws.amazon.com/transcribe/latest/dg/how-input.html) gives timed words. A genuine multimodal evaluation also needs consented cooking footage and a cook who can check the extracted cues. |
| **Blanket Run** | Two requests collide, then the outstanding need falls after collection. Reassign seven items and prove what happened to all 12. | Both failures can be reproduced with fictional data. The exact outcome can be tested. The main remaining question is whether a real volunteer team will maintain accurate inputs. |
| Secret Santa, Sorted | Remove one participant while preserving as many private assignments as possible. | [DrawNames](https://www.drawnames.com/features/never-draw-your-own-name) already handles exclusions. A strong entry would need to prove minimum disruption after a dropout and keep private notifications confidential. |

## Why this implementation

No one needs to wait for a live train feed, ask for a private family recording, or disclose a recipient’s identity. A group can replay its own handoff workflow with invented names. The central engineering question has a measurable answer, and a judge can see both the rejected claim and the stock balance in two minutes.

The specific contribution is the distinction between an uncollected reservation and a loaded item. A smaller request can release the former immediately. The latter remains in somebody’s custody until another handoff or a confirmed return. That distinction drives the data model, the route change and the video.

## What to check with a real team

1. Give two volunteers a sample pickup without coaching. Ask each to say whether they should leave. Count accidental second departures.
2. Change a request after collection. Ask the driver where the excess items are recorded. Check whether they can reassign or return them without help.
3. Have a caretaker count the physical items against the internal record. Measure discrepancies by item type and time to resolve them.
4. Ask which local handoff terms or languages are more useful. Never put beneficiary names, diagnoses, ID documents or home addresses in the demo.

No human study, deployment at a shelter, independent safety evaluation or field trial was conducted. These proposed measurements must not be reported as achieved outcomes.
