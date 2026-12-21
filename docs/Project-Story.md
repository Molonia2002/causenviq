## The two minutes that made me suspicious

At 02:14:05, someone changes a firewall rule. At 02:16:12, two routers stop exchanging routing information. By 02:18, Finance has lost connectivity.

I know which ticket I would open first. I also know what I would dread hearing on the incident call five minutes later.

**“Who confirmed that rule was blocking the traffic?”**

I built Causenviq around the gap between those two questions. In network engineering, the last change is a sensible place to start. In cybersecurity, a string of failed administrator logins deserves attention too. The difficult part is deciding how much weight to give each clue while people are waiting for service to return.

## What happens inside Jira

Causenviq opens alongside a Jira issue. It brings together records the analyst can access, shows the evidence behind competing explanations and lets the analyst take a record out of the investigation to see what changes.

In the simulated campus outage, rule 14 mentions the affected network. That gives us a reason to inspect it. We still need to check whether it matched the traffic in question. A healthy optical link at 02:22 weakens the case for a continuing physical fault, but it tells us very little about a brief interruption six minutes earlier.

## My favourite test is removing evidence

An older ticket describes a similar firewall incident. With that ticket included, configuration regression scores **7 out of 7**. Remove **INC-8821**, and the score drops to **5 out of 7**. It still ranks first.

That small drop is the part I want the next engineer to see. Two points came from a resemblance to the past. The current incident still needs its own proof.

## How I built it

I used Atlassian Forge Custom UI, JavaScript and the Jira REST API. The panel ranks related records by shared terms. A separate rules engine weighs supporting and contradictory signals. Repeating the same signal across tickets does not earn extra points.

I connected the same analysis logic to a read-only Rovo action. The analyst can copy a brief into Rovo and ask for a second review. The handover keeps the issue keys beside the findings and leaves the decision to post a Jira comment with the reviewer.

## What went wrong and what I learned

In an early test, the agent suggested an MTU mismatch. Its own explanation said both routers had moved to 9000, and several cited links would not open. I could follow the reasoning, but I could not verify the premise. I needed the effective settings at both ends of the link.

That experience changed how I judge a useful handover. When the next engineer opens it, they should be able to challenge the leading explanation without starting the investigation again.

## What comes next

I want to check every cited issue against the analyst’s Jira permissions before it enters a handover, flag references that cannot be verified, and show exactly which new observation would change the ranking.
