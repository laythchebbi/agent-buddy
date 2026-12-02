# Agent Buddy

A small robot that sits in a pane beside the Claude Code chat and reacts to what the agent is doing.

| What happens | What the buddy does |
| --- | --- |
| The model is reasoning | Thought bubble with moving dots |
| It writes the answer | Mouth moves |
| Read, Grep, Glob, web fetch | Holds a page or a magnifying glass, eyes scan |
| Edit, Write | `{ }` above its head, arms typing |
| Bash or an MCP tool | Spinning gear |
| A subagent is sent | Little mini-bots hop |
| AskUserQuestion | Big question mark |
| A tool fails | Shakes, wide eyes, sweat drop |
| A tool works after a failure | Star eyes, light bulb, sparkles |
| The turn ends | Jumps and waves, shows time and tool count |
| Interrupted, API error or tool denied | Droops with a tear |
| Nothing for 3 minutes | Falls asleep |

In the desktop app it sits on the top edge of the message box, at its right end, drawn as a small robot made of rounded boxes with a text face. `/buddy` opens a larger animated version in a pane. In a terminal session it draws a text face instead of the robot.

## Install

At the prompt of a terminal session:

```
/plugin install agent-buddy --marketplace laythchebbi/agent-buddy
```

From a shell:

```bash
claude plugin install agent-buddy --marketplace laythchebbi/agent-buddy
```

In the desktop app: click + next to the prompt box, then Plugins, Add marketplace with `laythchebbi/agent-buddy`, then Add plugin.

The repository is private, so the machine needs a git credential for github.com (`gh auth login` then `gh auth setup-git`).

## Files

- `hooks/register.tsx`: the event hooks (turn start, model stream, tool calls, turn end) and the pane.
- `hooks/art.ts`: the robot, one animated SVG per mood.
- `hooks/buddy.test.tsx`: tests, run with `claude plugin test .`
