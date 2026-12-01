/* Chapter durations are the run of show, including demos and audience reflection. */
window.FLOW_CHAPTERS = [
  {
    title: "The invitation", label: "A DIFFERENT KIND OF PRODUCTIVITY", duration: 180, mood: "invitation", scene: "city",
    heading: 'From friction<br>to <em>flow.</em>',
    description: "Less noise. More intention.<br>A more human way to build with AI.",
    thought: "What if the biggest gains weren't about typing faster?",
    script: {
      full: "Welcome to From Friction to Flow. Think about a day when you felt busy, but not satisfied. An editor, a ticket, a chat thread, a failing build. Every switch took a little more attention. What if the biggest gains were not about typing faster, but about removing those invisible interruptions? A river does not make progress by fighting every rock. Its course matters. Today we will follow a small software change from understanding to implementation, debugging, documentation, and collaboration. Copilot is part of that journey, but the engineer remains accountable. This is a story about making room for the work that matters.",
      brief: "What if productivity were less about typing faster and more about protecting attention? We will follow one software change through context, code, debugging, and collaboration. Copilot helps with the work. Human judgment gives it direction.",
      closing: "Less friction. More intention. Keep the human at the helm."
    },
    notes: [
      "Welcome. Before we talk about AI, think about the last time you finished a working day feeling busy, but not satisfied. You moved between an editor, a ticket, a chat thread, a failing build, and a document that no longer matched the code. You did a lot. But how much of it felt like the work you came here to do?",
      "This talk starts with a different question. What if the biggest productivity gains in software development were not about typing faster, but about reducing the invisible friction that breaks our focus every day? Today, water is our metaphor. A river does not get further by trying harder at every rock. Its course matters. The conditions around it matter.",
      "We will follow one small change through understanding, coding, debugging, documentation, and collaboration. GitHub Copilot is part of that story, but it is not the hero. The hero is an engineer with enough context and enough confidence to make a good decision.",
      "Use the opening minute to introduce your own role and a real moment of fragmentation. Then ask the room to remember one interruption that cost more attention than time. Leave a breath. This is a story about flow, but also about trust, and why responsible AI adoption creates more value than speed alone."
    ],
    cue: "00:00–03:00 · Welcome, personal context, and one audience reflection."
  },
  {
    title: "The hidden friction", label: "01 / NOTICE THE ROCKS", duration: 240, mood: "friction", scene: "city",
    heading: 'Busy is not<br>the same as <em>flow.</em>',
    description: "The work between the work is still work.<br>Context switching is where our attention leaks.",
    cards: [["Context", "Where does this behavior live?"], ["Confidence", "What might this change break?"], ["Coordination", "Who needs to know?"]],
    script: {
      full: "Busy is not the same as flow. Some of the hardest engineering work is invisible: reconstructing intent, finding the right test, and recovering a thought after an interruption. There are three kinds of friction here. Context is knowing where to start. Confidence is knowing whether a change is safe. Coordination is getting the work and its reasoning to the next person. Faster code generation alone does not solve all three. Our rehearsal example is a fictional river-level alert service. Retried requests sometimes create duplicate notifications. We need a small fix, tests, an operational note, and a review. Which part would slow you down first? Name that friction before choosing the tool.",
      brief: "Context, confidence, and coordination all consume attention. Our fictional river-alert service sends duplicate notifications on retries. The task is not only to write a fix. It is to understand it, verify it, and hand it over clearly.",
      closing: "Name the friction before you choose the tool."
    },
    notes: [
      "We often measure the visible part of engineering: commits, tickets, pull requests. The difficult part is what those counts cannot see. Reconstructing intent. Finding the right test. Remembering why a decision was made. Recovering a thought after an interruption.",
      "Split friction into three kinds. Context friction is not knowing where to start. Confidence friction is not knowing whether a change is safe. Coordination friction is getting the work, and the reasoning behind it, to the next person. Faster code generation alone does not remove all three. Sometimes it creates more code to understand and review.",
      "For our running example, imagine a small river-level notification service. Operators receive the same alert twice when an upstream request is retried. We need an idempotency fix, tests, a short operational note, and a review. This is a fictional rehearsal scenario, not a claim about a production incident.",
      "Ask the audience which part would slow them down first. Allow a show of hands. Make the point that the constraint is not always implementation. The opportunity is to reduce the effort of getting back into a useful mental model. Before adopting any tool, name the specific friction you expect it to remove."
    ],
    cue: "03:00–07:00 · Map the three kinds of friction. Introduce the fictional river-alert service."
  },
  {
    title: "Find the current", label: "02 / UNDERSTAND BEFORE YOU CHANGE", duration: 240, mood: "context", scene: "surf",
    heading: 'Start with context.<br>Not a <em>blank prompt.</em>',
    description: "Give the work a destination, its boundaries,<br>and a definition of done.",
    demo: { tag: "DEMO 01 · CONTEXT → PLAN", feature: "Copilot Projects + Fusion", prompt: "Investigate duplicate river-level alerts on request retries. Map the request path and existing tests. Propose a minimal idempotency fix, risks, and acceptance criteria. Do not edit code yet.", steps: ["Show the goal and repository context in a Project.", "Ask for an evidence-linked plan before any changes.", "Choose an effort level; keep scope and approval human."] },
    script: {
      full: "Start with context, not a blank prompt. Copilot Projects bring goals, context, sessions, and results together. The destination here is deliberately small: understand one failure and propose a bounded plan. Before editing, ask for the request path, relevant tests, risks, and acceptance criteria. Then open the referenced code. A convincing explanation is not evidence by itself. Fusion can handle model choices at an effort level we select, but choosing execution effort is different from owning the decision. For this demonstration, the important output is shared understanding. Can we distinguish a repeated request from a genuinely new event? What remains unknown? Only when that is clear should implementation begin.",
      brief: "Give Copilot a destination, boundaries, and a definition of done. Ask Projects for a plan supported by repository evidence. Choose an appropriate Fusion effort level. Verify the referenced code before approving any implementation.",
      closing: "Understand the current before you change its course."
    },
    notes: [
      "A useful agentic workflow begins with intent. In the Copilot app, Projects bring goals, context, sessions, and results together, including work across repositories. For this demonstration, keep the scope small: one service, one failure, one definition of done.",
      "Show the prompt on screen. Ask Copilot to trace the request path and cite the relevant code and tests. Do not accept a plausible story as evidence. Open one of the files it references. Check whether retry handling actually matches the explanation. If it does not, correct the context before asking it to implement anything.",
      "Fusion lets you choose an effort level while it handles model selection or combination. That is a way to delegate execution choices, not a reason to delegate responsibility. Pick effort to match the task and your budget rather than assuming more is always better.",
      "The acceptance criteria should include repeated identical requests, independent alerts that must remain distinct, and the lifetime of an idempotency key. Ask what is still unknown. Spend the demonstration comparing the proposed plan with the code, not watching tokens arrive. The outcome of this chapter is shared understanding and a bounded plan, not a diff."
    ],
    cue: "07:00–11:00 · 1 minute setup, 2 minute live context demo, 1 minute review of the plan."
  },
  {
    title: "Make the small change", label: "03 / DELEGATE WITH INTENTION", duration: 300, mood: "build", scene: "surf",
    heading: 'Let agents do work.<br>Keep the <em>judgment.</em>',
    description: "A small, reviewable change beats<br>a spectacular, unexplainable diff.",
    demo: { tag: "DEMO 02 · PLAN → PATCH", feature: "Copilot app · scoped agent work", prompt: "Implement the agreed idempotency behavior using existing repository patterns. Add focused regression tests for retries and distinct events. Keep the public API unchanged. Report the diff, tests actually run, and remaining risks. Stop for review.", steps: ["Approve the bounded plan, then delegate implementation.", "Inspect the regression test and the smallest useful diff.", "Run the checks yourself. Reject unrelated changes."] },
    script: {
      full: "Let agents do work. Keep the judgment. A useful delegation specifies the goal, the boundaries, and a stopping point. In this example, the public API stays unchanged, the patch follows repository patterns, and the agent stops for review. Inspect the regression test before the implementation. Would it fail on the original behavior? Does it preserve two legitimate events while ignoring a repeated request? The local simulation lets us explore that distinction without sending anything. Then inspect the actual diff and run the focused checks. Report what really ran, not what the agent intended to run. A small, explainable change is more useful than a spectacular diff nobody feels confident approving.",
      brief: "Delegate a bounded patch, not an open-ended rewrite. Review the regression test, inspect the diff, and run the checks. Try the local retry simulation to see why repeated requests and genuinely new events must be treated differently.",
      closing: "Delegate execution. Keep the judgment and the approval."
    },
    notes: [
      "Now move from understanding to a bounded implementation. The instruction is not simply to fix a bug. It specifies existing patterns, unchanged public behavior, regression tests, an evidence-based handoff, and a stop point.",
      "While the agent works, explain the difference between delegation and abdication. Delegation has a goal, constraints, feedback, and accountability. Abdication is accepting an output because it looks complete. A human remains accountable for the change.",
      "Inspect the test before the implementation. Would it fail on the original behavior? Does it distinguish an identical retry from two legitimate events? Does it cover the boundary where deduplication stops? A test that restates the implementation is not the same as a regression test.",
      "Then inspect the diff. Did the agent change a shared dependency, rewrite adjacent code, or broaden the public API? Those might be reasonable changes in another task, but they are not free. Run the repository's focused checks. Report what actually ran, not what the agent intended to run.",
      "Use the remaining time for a real review decision: accept, request a narrower patch, or stop. If the live environment stalls, use a prepared diff and the same review questions. The transferable skill is setting a boundary and evaluating evidence, not making a demo look effortless."
    ],
    cue: "11:00–16:00 · 3 minute implementation demo, 2 minute human review. Keep a prepared diff as fallback."
  },
  {
    title: "Debug without the drift", label: "04 / FOLLOW THE EVIDENCE", duration: 300, mood: "debug", scene: "depths",
    heading: 'From “maybe”<br>to <em>“here’s why.”</em>',
    description: "Less speculative debugging.<br>More hypotheses you can actually test.",
    demo: { tag: "DEMO 03 · FAILURE → EVIDENCE", feature: "Copilot · debugging with context", prompt: "This retry regression test still fails. Use its actual output and the relevant code to rank possible causes. Propose the smallest experiment that distinguishes them. Do not change production code until the cause is demonstrated.", steps: ["Share a sanitized failure, not production credentials or data.", "Ask for competing hypotheses and a discriminating test.", "Reproduce the cause, then review the fix and rerun."] },
    script: {
      full: "Debugging asks us to go beneath the surface. A plausible explanation is not necessarily the actual cause. Instead of asking for more guesses, ask for competing hypotheses and the smallest experiment that distinguishes them. Our prepared failure generates a new retry key inside the retry loop. Sanitized test output and the relevant control flow are enough to investigate it. Check whether the proposed experiment really measures what we need. Reproduce the failure, make the minimal correction, and rerun the regression test. Keep observations separate from inferences. The test output is an observation. Our explanation is an inference. Trust grows when the evidence connects the two.",
      brief: "Go from plausible explanations to testable hypotheses. Share sanitized evidence, ask for a discriminating experiment, and reproduce the cause before changing production code. Trust the connection between evidence and explanation, not confident wording.",
      closing: "Less guessing. More evidence you can verify."
    },
    notes: [
      "Debugging is where a convincing explanation can be especially dangerous. A language model can describe a coherent cause that is not the actual cause. We want help designing experiments, not just generating explanations.",
      "Use a prepared failure in which a retry key is generated inside the retry loop rather than preserved across attempts. Let the audience see the failing assertion and the relevant control flow. Supply only sanitized fixture data. Ask for two plausible causes and the smallest test that tells them apart.",
      "Check the proposed experiment before running it. Does it observe the thing we need to know? Could a passing result still leave the hypothesis unproven? Reproduce the failure, make the minimal change, and rerun the original regression test as well as the nearest relevant checks.",
      "If you use a connector to bring in telemetry context, demonstrate least privilege and redaction. The Universe recap describes supported MCP connections across Copilot surfaces, but an integration does not make every piece of data appropriate to share. For a conference demo, local synthetic logs are enough.",
      "End by separating observation from inference. The test output is an observation. Our explanation is an inference. The fix earns trust when the evidence connects the two. That is a more durable gain than having an assistant make more guesses, faster."
    ],
    cue: "16:00–21:00 · Use a deliberately failing rehearsal fixture; spend at least 1 minute explaining the evidence."
  },
  {
    title: "Leave a clear wake", label: "05 / MAKE THE NEXT HANDOFF LIGHTER", duration: 300, mood: "collaborate", scene: "depths",
    heading: 'Good work flows<br>to the <em>next person.</em>',
    description: "The code is only part of the change.<br>Carry the reasoning with it.",
    demo: { tag: "DEMO 04 · DIFF → SHARED UNDERSTANDING", feature: "Copilot + issue artifacts", prompt: "Using only this reviewed diff and verified test results, draft a pull request summary and a short operator note. Explain behavior, limits, rollback, and remaining uncertainty. Clearly mark anything the evidence does not establish.", steps: ["Generate documentation from the actual reviewed change.", "Keep the plan and decision context with the issue.", "Edit the handoff for accuracy, not just fluency."] },
    script: {
      full: "Good work flows to the next person. Code is only part of the change. A reviewer needs to understand its limits, an operator needs to know what changed, and a future maintainer needs the reasoning. Ask Copilot to draft a handoff from the reviewed diff and actual test results. Then check every claim. A focused test passing does not mean every test passed. A fluent rollback instruction is not proof that the command exists. Issue artifacts can keep plans and decisions discoverable with the work. The goal is not more documentation. It is less reconstruction for the next person. Clear communication is an engineering output.",
      brief: "Carry the reasoning with the code. Draft documentation from the reviewed diff and verified results, then edit for accuracy. Keep decisions discoverable with the issue. Reduce the next person's reconstruction work.",
      closing: "Leave a clear wake for the next person."
    },
    notes: [
      "A change is not finished when it works on our machine. Someone needs to review it, operate it, or understand it six months from now. That is why documentation and collaboration belong inside the flow story, not after it.",
      "Give Copilot the reviewed diff and the actual check results. Ask for a pull request summary and an operational note. Read them critically. Did it claim all tests pass when only a focused test ran? Did it invent a rollback command? Did it turn an unresolved question into a confident statement?",
      "The Universe 2026 recap introduces issue artifacts as a way to keep plans, research, links, and other context with the work. Show how the bounded plan and the reason for the idempotency window stay discoverable. This is a platform capability that supports the Copilot workflow; it is not a claim that AI makes documentation automatically correct.",
      "Ask the audience to rewrite one sentence that sounds impressive but says little. Prefer: repeated requests with the same key are deduplicated for the configured window. Avoid: this robust solution seamlessly guarantees reliability.",
      "For larger changes, mention that linked, focused pull request stacks can make review easier, but do not add a stack to this deliberately small change. The principle is the same: reduce the next person's reconstruction work. Clear communication is an engineering output."
    ],
    cue: "21:00–26:00 · 3 minute documentation and handoff demo, 2 minute audience edit and discussion."
  },
  {
    title: "The banks make the river", label: "06 / TRUST IS PART OF THE SYSTEM", duration: 300, mood: "trust", scene: "river",
    heading: 'Guardrails don’t stop flow.<br>They <em>make it possible.</em>',
    description: "Security. Governance. Human accountability.<br>Not the fine print. The riverbanks.",
    cards: [["Least privilege", "Only the access the task needs."], ["Evidence, not assurance", "Review the diff. Verify the checks."], ["Named accountability", "A human owns the decision."]],
    script: {
      full: "The banks make the river. Without boundaries, more autonomy can become a flood. Responsible adoption starts with data, permissions, change control, and named accountability. Give an agent only the access its task needs. Respect organizational policies, protected branches, required checks, and human approval. The Universe recap describes a Security canvas, AI Scan, expanded push protection, and package firewall. These are complementary controls, not guarantees. Their availability and configuration matter. Review a sanitized finding, understand the proposed fix, and verify the resulting change. Never create a real secret for a conference demo. More autonomy should make it clearer who approves, who can stop the workflow, and who owns the outcome.",
      brief: "Guardrails make useful flow possible. Use least privilege, protect sensitive information, verify changes, and keep an explicit approval boundary. Security tools support those practices; they do not replace human accountability.",
      closing: "The banks do not stop the river. They make its flow possible."
    },
    notes: [
      "A river without banks is not faster flow. It is a flood. Responsible adoption means building conditions in which delegation is useful and recoverable.",
      "Start with data. Which repositories and services may the agent access? What must not enter prompts, logs, or demos? Check your organization's policies, product terms, and settings. Do not assume one product experience means the same retention or processing behavior everywhere.",
      "Next, permissions and change control. Use least privilege, protected branches, required checks, and human approval where your organization requires them. An agent should not be able to silently bypass the controls that apply to other contributors.",
      "The Universe recap describes a Security canvas for reviewing findings and proposed fixes, AI Scan, AI-powered push protection for unstructured secrets, and package firewall. Treat these as complementary controls, not guarantees. For example, both push protection and AI secret detection must be enabled for the described AI secret blocking. Availability and organization settings matter.",
      "Show a prepared sanitized finding in the Security canvas, or use its official documentation if the environment is unavailable. Ask Copilot to explain a finding and propose a fix. Then inspect the change and its evidence. Do not create a real secret to demonstrate blocking.",
      "Close this section with the human decision: who approves, who can stop the workflow, and who owns the outcome? More autonomy should make those answers clearer, not less clear."
    ],
    cue: "26:00–31:00 · Governance checklist and a 2 minute sanitized Security canvas walkthrough."
  },
  {
    title: "From reactive to agentic", label: "07 / BUILD A REPEATABLE CURRENT", duration: 240, mood: "agentic", scene: "river",
    heading: 'Don’t automate the chaos.<br>Design the <em>current.</em>',
    description: "Move from one-off prompts to bounded,<br>observable, repeatable workflows.",
    demo: { tag: "WALKTHROUGH · REPEATABLE, NOT UNATTENDED", feature: "Copilot Automations", prompt: "When a new bug issue is labeled needs-triage, summarize the report, identify missing reproduction details, and propose relevant tests. Do not modify code or close the issue. Escalate ambiguous or sensitive reports to a maintainer.", steps: ["Start with a low-risk, reviewable task.", "Define triggers, permissions, budget, and a stop condition.", "Review results before widening the automation's scope."] },
    script: {
      full: "Do not automate the chaos. Design the current. Once a bounded workflow is useful, repetition becomes the next source of friction. Copilot Automations can run reusable tasks on demand, on a schedule, or from triggers. Begin with a low-risk task such as summarizing a bug report and identifying missing reproduction details. Define the allowed actions, access, cost controls, and a stopping point. Ambiguous or sensitive reports go to a maintainer. A good automation is observable and recoverable. Review failures and noisy outputs as seriously as successes. A proposed improvement still needs an approval boundary. Expand the workflow only when real outcomes and the organization justify it.",
      brief: "Make useful workflows repeatable, not unaccountable. Start with low-risk triage. Define triggers, permissions, budget, ownership, and a stopping point. Review results before widening the automation's scope.",
      closing: "Start narrow. Observe the results. Expand with evidence."
    },
    notes: [
      "Once a bounded workflow is useful, repetition becomes the next source of friction. Copilot Automations can run reusable tasks on demand, on a schedule, or from triggers. The interesting question is not what we could automate. It is what we can safely observe, evaluate, and stop.",
      "Use issue triage as a low-risk example. Read a bug report, summarize what is known, identify missing reproduction details, and suggest relevant tests. Do not close the issue, label a person, or modify code. Ambiguous or sensitive reports go to a maintainer.",
      "Show a prepared automation configuration or the official documentation. Point out the trigger, access, allowed actions, expected output, spending controls, and ownership. This presentation provides a walkthrough prompt; it does not provision an automation.",
      "Review a sample result against a human-written expectation. Did it preserve uncertainty? Did it ask a useful question? Could repeated runs create noise? Track failed runs and low-quality outputs as seriously as successful runs.",
      "A learning or improvement loop still needs an approval boundary. An automation proposing a better workflow is different from silently granting itself wider authority. Begin narrow. Learn from real outcomes. Expand only when the evidence and the organization are ready."
    ],
    cue: "31:00–35:00 · Prepared configuration walkthrough; no live automation provisioning required."
  },
  {
    title: "Measure what matters", label: "08 / VALUE BEYOND VELOCITY", duration: 180, mood: "measure", scene: "surf",
    heading: 'Not more output.<br>More <em>meaningful impact.</em>',
    description: "Measure the friction removed.<br>And the trust you kept.",
    cards: [["Flow", "Time to regain context. Fewer avoidable handoffs."], ["Quality", "Review rework. Escaped defects. Recovery time."], ["Trust", "Policy adherence. Clear ownership. Developer confidence."]],
    script: {
      full: "Measure meaningful impact, not just output. More generated code can move cost downstream into review or operations. Choose one specific friction and establish a baseline. Look at time to regain context, review rework, escaped defects, recovery time, and developer confidence. Include the effort of prompting, waiting, correcting, reviewing, and running tools. Compare reasonably similar tasks and acknowledge uncertainty. Do not turn one successful demonstration into a universal productivity claim. A useful experiment might produce a faster change, a safer change, or a decision not to automate that task yet. No invented percentages are needed to make a credible case.",
      brief: "Measure the whole workflow: context, review, quality, cost, and confidence. Establish a baseline, compare similar tasks, and preserve uncertainty. More output is not necessarily more value.",
      closing: "Measure the friction removed and the trust you kept."
    },
    notes: [
      "We should be careful about declaring victory because a tool produced more code. More output is not necessarily more value, and speed can move cost downstream into review or operations.",
      "Measure a small before-and-after experiment around a specific friction. For context work, measure time to find the relevant code and form a verified plan. For review, look at rework and whether reviewers understand the change. For operations, consider escaped defects and recovery time. Include the developers' own experience of confidence and interruptions.",
      "Use a baseline and a comparable task. Note differences in task difficulty, familiarity, and environment. Do not generalize from one successful demo or use individual activity counts as a proxy for someone's value.",
      "Add the cost of prompting, waiting, correcting, reviewing, and running tools. A workflow is valuable when the entire system improves, not when one stage looks impressive.",
      "Invite everyone to choose one recurring source of friction to observe next week. Keep the experiment small enough to learn from. The right outcome might be a faster change, a safer change, or a decision not to automate that task yet. No invented percentages are needed to make a credible case."
    ],
    cue: "35:00–38:00 · Invite one small, measurable experiment. Avoid unsupported productivity claims."
  },
  {
    title: "Carry it forward", label: "09 / A LITTLE LESS FRICTION", duration: 120, mood: "closing", scene: "city",
    heading: 'Make room for<br>the work that <em>matters.</em>',
    description: "Start with one point of friction.<br>Keep the human at the helm.",
    thought: "Flow is not doing everything faster. It's moving with purpose.",
    script: {
      full: "Return to the interruption you remembered at the beginning. What would change if that moment took less effort? Not so you could squeeze another task into the day, but so you could stay with the hard, creative, human part of the work. We followed one small change through context, code, debugging, documentation, collaboration, and governance. The tools changed. The pattern did not: clear intent, bounded delegation, visible evidence, and human judgment. Choose one point of friction. Name the boundary. Define the evidence. Run a small experiment. Keep what helps, change what does not, and share what you learn. Thank you, DDD Brisbane. Flow is moving with purpose.",
      brief: "Choose one point of friction. Name its boundary, define the evidence, and run a small experiment. Keep the human at the helm. Thank you, DDD Brisbane. Flow is not doing everything faster. It is moving with purpose.",
      closing: "Thank you, DDD Brisbane. Make room for the work that matters."
    },
    notes: [
      "Return to the interruption you remembered at the beginning. What would change if that moment took less effort? Not so you could squeeze another task into the day, but so you could stay with the hard, creative, human part of the work.",
      "We followed one small change from context to code, from debugging to documentation, and from collaboration to governance. The tools changed across that journey. The pattern did not: clear intent, bounded delegation, visible evidence, and human judgment.",
      "GitHub Copilot can help us work in a more agentic way, but the useful shift is not surrendering attention. It is deciding where our attention matters most. Responsible AI adoption is not a brake on value. It is part of how value becomes sustainable.",
      "Choose one point of friction. Name the boundary. Define the evidence. Run a small experiment. Keep what helps, change what does not, and tell your team what you learned.",
      "Thank you, DDD Brisbane. Leave the final thought on screen. Use the remaining time for a breath, a final reflection, or one short question. The journey ends at forty minutes; the conversation can continue afterwards."
    ],
    cue: "38:00–40:00 · Final reflection and thanks. Reserve extended Q&A for after the timed talk."
  }
];
