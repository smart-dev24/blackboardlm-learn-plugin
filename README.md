# BlackboardLM learn

A Claude Code plugin that opens the BlackboardLM learning window. The window is the app from `~/blackboardlm-localhost`: Claude runs out of sight on your own Claude login, asks what you want to learn, maps it, and probes what you understand with question cards and a knowledge map.

For personal use on your own login for now. Needs Node.js 18 or newer and Claude Code signed in.

## Use it

Type `/blackboardlm-learn:start` in any Claude Code session. It starts the server if needed and opens the window. The window keeps working after the chat closes.

Add a topic to have it waiting in the box on the home screen: `/blackboardlm-learn:start binary search`. Press Enter in the window to start. If another session is open, the window goes home first.

In a session, **← Home** (top left) goes back to the home screen. The session is saved and reopens from Recent.

Before the probe, a slider asks how deeply to probe. Under it is **Skip the probe**, marked not recommended: press it twice (the second press confirms). Claude still reads the material and draws the map, asks nothing, and the course starts from the very beginning, since nothing is known about what you already understand.

There is nothing to stop. The server saves the session and turns itself off 5 minutes after the last window closes, once Claude has finished writing. Set `BLACKBOARDLM_IDLE_EXIT_MS` to change the wait. Run by hand (`node app/server.mjs`), it stays up until Ctrl+C.

The window is at http://localhost:4318. The original app uses 4317, so both can run at once.

If a file comes before the command in the message (drop a PDF in, then type
`/blackboardlm-learn:start`), Claude Code does not treat it as a command. A hook
(`hooks/hooks.json`, `bin/hook-start.mjs`) looks for the command anywhere in a message and opens
the window all the same, with the file attached, before any model sees the message.

## The map

The map panel shows one map, in two looks. It opens as the night sky; the Parts button, top right, swaps to the map in parts, and the choice is kept. Both fill in while Claude writes the map, and both take your colours as you answer.

- **The night sky.** A picture to look at while you answer, and to share. Each idea is a star with its name beside it, and each part a named constellation, in the material's order from the top left. A star the probe has not reached is small and dim; when Claude judges an answer it takes its size and colour, with one ring spreading out from it. Every line is a real connection from the map: straight inside a constellation, a faint curve between two, and brighter once both ideas are known. A name that would cover a star or another name is left off and shows under the pointer instead.
- **Rebuild sky.** For the look of it only: the sky forms out of nothing. The stars come out of the middle one after another, each turning slowly around it as it drifts to its place; a name appears as its star arrives, and a line is drawn once both of its stars are there. Nothing about the map changes.
- **Full screen and Save picture.** When the probe ends the sky fills the window once and forms the same way (the Full screen button replays it any time). Save picture writes a 1080 by 1920 PNG, with the names, the title and the counts, to the Downloads folder. It is drawn on this computer; nothing is sent anywhere.
- **The big picture.** Claude splits the material into 3 to 7 parts, in its own order, each with one sentence and where it is in the source (a section or pages). The parts are glass cards; reading them in order tells the whole subject.
- **One part opened.** Its ideas are laid out from foundations on the left to what is built from them on the right. Every line has a kind (built from, a version of, easy to mix up, an example or picture) and a sentence saying how the two ideas connect. Click an idea or a line to read it. Buttons at the bottom jump to the parts this one links to.
- **Your colours.** An idea the probe has tested turns green (known), yellow (partly known) or red (missed); untested ideas stay plain. Each part card gets a bar of its colours, and the line at the top counts them. A line you hold the wrong way turns red, with your wrong rule in the idea's card; one whose two ideas you have but have not joined is dotted.
- **Older maps.** A map written before parts existed, or a practice bank, is drawn as one part.

About one question in three tests a connection directly. Claude's judgements are saved in `knowledge-graph.json` on each edge as `held` (`held`, `missing` or `wrong`) and `claim`.

## Files

| Path | What it is |
|---|---|
| `app/` | The app copied from `~/blackboardlm-localhost` (server, page, KaTeX) plus the two map scripts from `~/blackboardlm-plugin`. |
| `bin/start.mjs` | Starts the server detached and opens the window. |
| `skills/start` | The command. |

Sessions are saved in `~/BlackboardLM-courses/web-<date-time>/`. The server's log is `~/BlackboardLM-courses/.learn/server.log`.

## Keystones

Some ideas hold up many others: miss one and nothing after it lands. `app/keystones.mjs` finds
them from the map each time a lesson is about to be written. An idea is a keystone when it is
rated core and at least 3 ideas rest on it through "needed" connections (followed as far as
they go), or when at least 5 rest on it whatever its rating. The list is written to
`keystones.json` in the session folder.

The writer is told to keep them where the material has them and to give them more room when
their turn comes. The map in the window draws a ring around each one.

## Hesitations

The map has three colours: known, partly known, missed. A lot falls between them. A right
answer said with "I think it's this, maybe" is green on the map, and the learner has still said
they are not sure.

`app/hesitations.mjs` reads every answer word for word (the probe's in `probe-log.jsonl`, and
each finished lesson's in `course/answers-chapter-<n>.json`) and writes `hesitations.json`:
every idea on which the learner showed any doubt. Nothing in it is Claude's judgement. An
answer counts if it was wrong, if they said they did not know, if they rated their confidence
below "Certain", or if their words carried doubt ("I think", "maybe", "not sure", "no wait").
Each entry is `missed`, `unsure` or `hedged`, and keeps what they said.

When the course is written, Claude is told to settle every entry plainly in the video that
teaches its idea. Courses of videos are not sent back over this any more (the old
`course/settled.json` bookkeeping belonged to the long board lessons). The order of teaching is
not changed, and no lesson tells the learner they were unsure.

## The glass look

The window's buttons, sliders, map tabs and question card are the Liquid Glass kit
(liquidglass.onemorethink.dev). The kit is React and the window is one plain HTML page, so
`glass/bridge.tsx` wraps the kit's components in four custom tags the page can write:
`<glass-btn>`, `<glass-card>`, `<glass-tabs>` and `<glass-range>`. Nothing of the kit is
rewritten; it is read from the site's copy at `src/components/liquid-glass`.

Green is not a button colour in this window: the main button is white, and green is kept for
"right" and "known".

When an answer changes an idea on your map, a small ripple spreads from it, drawn in the map's
own canvas. The rings button at the top of the map plays that ripple without changing anything.

`app/vendor/glass.js` and `app/vendor/glass.css` are built files. After changing
`glass/bridge.tsx`, `glass/glass.css` or the kit in the site, build them again:

```bash
node glass/build.mjs
```

It looks for the site at `~/blackboardlm`; set `BLACKBOARDLM_SITE` if it is somewhere else.

## Install

From GitHub, in a terminal:

```bash
claude plugin marketplace add smart-dev24/blackboardlm-learn-plugin
```

```bash
claude plugin install blackboardlm-learn@blackboardlm-learn-local
```

Then restart Claude Code and run `/blackboardlm-learn:start`. To get a newer version later:

```bash
claude plugin marketplace update blackboardlm-learn-local
```

```bash
claude plugin update blackboardlm-learn@blackboardlm-learn-local
```

To work on the plugin itself, add a folder on your own computer instead (`claude plugin marketplace add ~/blackboardlm-learn`). Claude Code then reads the plugin straight from that folder, so edits take effect in the next new session. A server that is already running keeps the old code until it turns itself off.

## Sign-in

Claude behind the window uses the Claude Code command-line login, not the desktop app's. The start command checks it first. If this computer is signed out, it opens the Claude sign-in page in the browser, waits up to 5 minutes for you to approve, then opens the window. That should be needed only once in a long while.

If a login runs out while the window is open, the window says so and points back to `/blackboardlm-learn:start`.

## Building on earlier sessions

Every session folder keeps its map, coloured by the probe, and the profile written from it. A new
session starts from them instead of from nothing. `app/earlier.mjs` lists the learner's earlier
sessions that were really probed (at least three ideas tested; several on the same title count
once, the most tested), and the window adds that list to the session's first message. Once the
subject and goal are clear, Claude asks **Build on it / Start fresh** when one of them covers the
same material or what it rests on, such as chapter 3 before chapter 4.

On **Build on it** the window copies each chosen session's knowledge base into `earlier/` (its
ideas with state, level, note and the learner's words, the connections held or missed, lesson
answers, and `understanding.md`). The new map then has a first part, **From before**, with the
earlier ideas this material rests on, still coloured, and every idea marked with `carried`. The
probe spends its questions on what is new: a known carried idea gets at most one quick check, a
missed one is tested again. Lessons recall a known carried idea in one step instead of teaching it
again.

## After the probe: the course, as short videos

A course is a list of lessons, one per part of the map, and **a lesson is two to four short
blackboard videos, one idea each** (the format of the chapter 3 test videos at
`/board-test/rl3` on the site). Every video has three chapters: *The idea* (about a minute and a
half: a hook, the thing shown happening on the board, a short explanation, one line), *Watch one* (a problem card is put up and solved) and *Your turn* (a new
card, a simple extension of the one just solved; the video stops and the learner solves it with
the pen). At that stop the learner can press **Submit**: the site checks a picture of their board
against the teacher's solution, and a right answer goes green and lets them finish the video
there. If they just press play, the teacher solves it and the player asks **Did you get it?**.
Either way, that answer is what the next lesson is written from. `app/video-guide.md` is the guide Claude follows, with the
exact format: plain board moves plus card moves that name a part of a card ("ring cell 1, 2",
"write on answer line 0") instead of a position. `app/videos.mjs` reads lessons of videos back.

When the probe ends, the window shows a **Build my course** card. Beside the button is a choice of which Claude writes the course: **Opus** (the usual one) or **Fable**. It is remembered, and it applies to later lessons and to a rebuild too. The scoping, the probe and the chat always run on the usual model (`PROBE_MODEL`, `opus` unless set). To change model, the window closes its Claude process and starts one on the chosen model that resumes the same conversation. Clicking the button:

1. Asks the same Claude that ran the probe (your credits) to write `course/outline.json` (every
   planned lesson, with the titles of its videos) and `course/chapter-1.json` (lesson 1's
   videos) in the session folder, reading the pages lesson 1 covers again first.
2. Sends the probe, the outline and lesson 1 to BlackboardLM (`POST /api/courses`).
3. BlackboardLM checks the lesson: right shape, every card move pointing at a real part of its
   card, nothing off the board, nothing on top of something else. If it
   finds problems it saves nothing and sends the list back; Claude fixes them and the window
   sends again, up to 3 rounds. The problems of each round are kept in `course/check-log.txt`.
4. Once saved, the card becomes an **Open course** link to the course on BlackboardLM.

### Where it is sent, and whose account

Courses go to **https://blackboardlm.com**. The first time, the window shows a **Connect to
BlackboardLM** card:

1. Press it. A BlackboardLM page opens in the browser.
2. Sign in there (Google or GitHub) if it asks.
3. Check the page shows the same four-character code as the window, and press **Connect this
   computer**.

That is done once per computer. What happens underneath: the plugin makes a long random key and
keeps it in `~/.blackboardlm/account.json` (readable by this user only). Pressing Connect tells
the site "this key is mine", and the plugin sends the key with every request from then on. The
site stores only a hash of it. Deleting that file disconnects the computer.

To send somewhere else, such as a BlackboardLM running on this computer for development, either
set the `BLACKBOARDLM_URL` environment variable or put this in `~/.blackboardlm/config.json`:

```json
{ "site": "http://localhost:3000" }
```

A site run locally with `npm run dev` needs no connecting: it treats everyone as its local
learner.

## Later lessons

Watching a lesson on BlackboardLM saves each "got it" or "not quite" and, at the end of its last
video, marks the lesson finished.
The page then shows one line to paste into **any** Claude Code chat:

```
/blackboardlm-learn:next fdc20660
```

The id is the first characters of the course's id. With no id, the command picks the one course
that is waiting for a chapter. It does not need the chat or the window the course was made in,
because BlackboardLM holds everything. That chat then:

1. **Pulls** (`bin/next.mjs pull`): the outline, every chapter so far, the learner's answers and
   their knowledge map, written into `~/BlackboardLM-courses/course-<id>/`. If the last chapter
   is not finished, it says so and stops.
2. **Writes** the next lesson's videos following `app/video-guide.md`, and updates
   `knowledge-graph.json` from the answers. A connection's history (`uses`, `misses`,
   `lastUsedAt`) has no ceiling.
3. **Pushes** (`bin/next.mjs push`): `POST /api/courses/<id>/chapters`. BlackboardLM checks the
   lesson, and if it finds problems the chat fixes them and pushes again, up to four times. Once
   saved, the old map is kept as a version and the page the learner left shows the new chapter.

The probe window's course card has the same thing as a **Write chapter N** button.

## The material, read again for every chapter

Each chapter is written from the learner's own material, not only from Claude's notes on it
(`source-notes.md`). Before planning a chapter, Claude finds its pages from the `where` of the
ideas it teaches, reads them again, and takes a few strong pieces: the material's explanation,
worked examples, figures and exercises. A book often has far more examples than a chapter can
use, so it picks rather than uses them all, and makes a new example only where nothing fits.

What each chapter took is written to `course/used.json` (piece, where it is, and its role:
explained, worked, question or figure). Later chapters are shown that list and pick new pieces;
a figure may be shown again. The next-chapter command brings the list over from the session the
course was made in. The instructions are in `figureHelp` in `bin/figures.mjs`, which both the
window and the next-chapter command include.

Every number in a lesson is worked out before it is written in: `figures.mjs calc '<script>'`
(`next.mjs figure-calc <folder> '<script>'`) runs a short JavaScript script in a separate Node
with the permission model on, so it cannot read or write files or start programs, and stops it
after 10 seconds. It needs Node 20 or newer.

## Figures from uploaded material

When the learner uploaded a book or notes, a lesson can show a real figure from it (a map, a
chart, a diagram) and draw on top of it.

- `bin/figures.mjs` is the tool: `page <file> <page>` turns a PDF page into a picture to look
  at, and `crop <file> <page> <left> <top> <right> <bottom> <id> [what it shows]` cuts a figure
  out. Boxes are 0 to 1000 across and down the page. Figures are saved in the session's
  `course/figures/` and listed in `course/figures.json`. It needs poppler (`pdftoppm`) or
  Python with PyMuPDF on the computer.
- In the probe window, Claude may run that one program and nothing else: any other shell
  command is refused. The next-chapter command reaches the same tool through
  `next.mjs figure-page` and `next.mjs figure-crop`, and finds the book in the folder of the
  session the course was made in.
- A lesson shows a figure with an `image` item, and places marks on it with `on`, `u` and `v`
  (0 to 1000 across and down the picture). BlackboardLM turns those into board positions,
  checks the lesson, and gives marks on a picture a dark edge so they read on any colour.
- The lesson is sent first, with the names and sizes of its figures. Their files are uploaded
  just after (`PUT /api/courses/<id>/figures/<name>`), stored privately, and only ever shown
  to the course's owner.

## Files dropped into the chat

`hooks/hooks.json` runs `bin/hook-start.mjs` the moment `/blackboardlm-learn:start` is entered,
before the model sees the message. It takes the topic and any file paths out of what was typed
(`@"..."`, quoted or plain paths), opens the window with them through `bin/start.mjs --file`,
and blocks the message, so an attached file is never read in the chat. If Claude is signed out
or the window cannot start, it steps aside and the command runs the normal way.

`bin/start.mjs` also checks whether the background server is the current build and restarts an
out-of-date one, unless Claude is mid-answer in it.
