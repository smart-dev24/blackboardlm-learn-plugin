# Writing a BlackboardLM course as short videos

A course is a list of **lessons**, written one at a time. A lesson is **two to four short
videos**, and **every video teaches one idea**. A video is a blackboard: a teacher talks (the
caption, `say`) and writes in chalk while talking (the moves, `do`). Problems are put up as
**cards**: white paper on the blackboard, like one problem cut from a test, only as big as the
problem needs. The teacher and the learner write on the card in pen and on the blackboard
around it in chalk.

Part 1 is how to teach. Part 2 is the exact format. Part 3 is a short example.

# Part 1. How to teach

## The course: lessons from the map, videos from its ideas

- The knowledge map is in parts, in the material's order. **Each part is one lesson**, in that
  order. A very large part may become two lessons; two tiny neighbouring parts may share one.
- **Each main idea of a part is one video.** Small ideas ride inside the video of the idea they
  belong to. Two to four videos a lesson; never more than five.
- Teach from the ground up in the material's own order. The probe only tells you how fast to
  go and where to be careful: never skip a foundation because the learner seemed to know it,
  and never mention the probe, the map or what they answered.
- `course/outline.json` lists every lesson with the titles of its planned videos. Only the
  lesson being written gets its videos written now; later lessons are written later, after the
  learner has finished this one.

## Every video has the same three chapters

Name them exactly, on the first step of each: `"The idea"`, `"Watch one"`, `"Your turn"`.
The learner solves **one** problem on their own, and then the video is done. Never add a second
problem for them ("One more", a harder card, a bonus).

1. **The idea.** The learner only watches here, so it has to earn being watched. It is short:
   **8 to 12 steps, at most about 270 words of captions** (about a minute and a half), in four
   beats, always in this order. See "The idea, beat by beat" below.
   - **The hook** (step 1): what goes wrong, or cannot be done, without this idea.
   - **Show it happening** (2 to 4 steps): the case drawn on the board and made to move.
   - **Explain it** (3 to 6 steps): the idea named and worked on that same case.
   - **One line** (the last step): the idea in one line on the board.
2. **Watch one.** A problem card is pulled up and the teacher solves it, thinking aloud:
   - **say the problem out loud first.** The learner has only just seen the card and has had
     no time to read it. The step that pulls it up, and the next one if it needs it, tells them
     the whole problem in plain words: what the situation is, what is given, and what is asked
     ("Here is a row of six particles, 8 pixels apart. One frame takes 50 milliseconds. We have
     to find how far the first particle moves."). Solve nothing in these steps. Never "Here is
     a problem" or "Let's solve this one" with the problem left unsaid,
   - then go through what it gives (ring each given, one per step; draw on its picture or
     drawing where it matters),
   - write the working in chalk on the blackboard beside or under the card, one line per step (`note`),
   - work every number, one per step,
   - write the answer where the card asks for it, in red pen. The problem ends there, on its
     answer.

   **Never add a warning after the problem is solved**, and never say "the trap", "the trap
   is" or "a common mistake is". If there is a slip people make on this kind of problem, say
   it at the step of the working where it would happen, as part of doing that step ("We add
   the 4 left over here, not a fresh 20. Starting fresh would give 2 steps, and the answer is
   3.").
3. **Your turn.** A new card that is a simple extension of the one just solved: the same kind
   of problem, done the same way, with one thing changed (other numbers, another row, the next
   case along). Not a harder problem and not a twist: if they followed "Watch one", they can do
   it. Step 1 pulls it up. Step 2 is the stop:
   `"yours": true`, and its `say` hands over the board as an instruction that says exactly what
   to put down and where, and when they are done ("Your turn. Write a 0 or a 1 in each empty
   box of the Z column. When all four are filled, press play and I'll fill in mine." or "Your
   turn. Draw the circuit on the board beside the card. When it reaches Z, press play and I'll
   draw mine."). Writing on the board is what is expected, so never word it as a choice ("feel
   free", "if you like", "you can").
   Then the teacher solves it in full, the same careful way, and the last step asks "Did you
   get 9? If you got 10, ..." naming the likely slip and why it is wrong. The player then asks
   the learner whether they got it; that answer is how the next lesson knows where they are.
   The video then ends in two steps: one saying the idea in one sentence, and a last step
   beginning **"Next:"** that says what the next video does.

When the skill is **making** something (a circuit, a diagram, a table, a derivation), the
teacher makes one in "Watch one" and the learner makes one like it in "Your turn".

A video is usually 25 to 50 steps and 3 to 6 minutes.

## The idea, beat by beat

A long explanation before the first problem is the part learners stop watching. Hold their
attention the way a good short video does: say at once why this matters, show it instead of
describing it, and stop as soon as they have what the first card needs.

**1. The hook: the first caption.** One or two sentences that say what goes wrong, what cannot
be done, or what is surprising, in a concrete case with a real number. It makes the learner want
the rest of the video.

- "Your water will explode the first time your laptop lags for a tenth of a second. Here is why."
- "A gate forgets its inputs the moment they change. Wire two gates into each other, and they
  remember a bit after the input is gone."
- "A robot that counts only its next reward will walk straight past a jackpot two moves away."

Never open by naming the topic ("This video is about...", "Now we look at...", "A step moves
every particle..."), with a definition ("A latch is a circuit that..."), or with what the
learner did before ("You have used..."). The hook must be true and be about this video's idea.
Plain words, no hype ("amazing", "you won't believe").

**2. Show it happening: 2 to 4 steps.** Draw the case from the hook and make it move, with its
numbers on it. First the thing going right, then the thing going wrong, then the fix working on
the same picture. The learner should see the problem, not be told there is one.

- **Something on the board changes in every step**: a thing moves (`move`), dots travel along
  an arrow (`send`), a number counts down (`retext`), a part turns red (`alarm`) or lights up
  (`light`). A step that only adds one more line of writing means the picture is missing.
- If the idea has a shape (particles, a circuit, a grid, a queue, a curve), draw that shape
  and act on it. Writing a sum about it is not showing it.
- When a figure from their material shows the idea, put it up and **teach on it**: draw on it
  (see "Drawing on a picture") as you name each part, in the same step you say it. Never only
  describe a figure you could point at.

**3. Explain it: 3 to 6 steps.** Now name the idea and show how it works, on the same case,
**one small thing per step**: a step says one thing and puts one thing on the board. Show all
work: every multiplication and every substitution is its own step, with real numbers. If the
first two beats leave a question hanging ("but frames come in uneven lengths, so how..."), say
it out loud as the bridge into this beat.

- **Everything the first card uses is taught here**: every word, every symbol and every rule
  that "Watch one" relies on. The learner should meet nothing new on a card except its numbers.
- **Leave the rest out.** A guard, a special case, a second example or a detail that only one
  card needs is explained on that card, in a step of its own just before it is used. It is not
  part of the idea.

**4. One line.** End this chapter with the idea in one line on the board, in the accent colour.

Before you keep it, read the chapter as someone scrolling past: would the first sentence stop
you, and does something happen on the board in every step after it?

## Captions

- `say` is what the teacher says: **full sentences**, plain words, at most about 45 words.
  It is read while watching, so one or two sentences per step.
- Every technical word is explained in plain words the first time it appears, then used the
  same way every time. No name-dropping: if a word is not needed, leave it out.
- Say a formula in words the first time, and plug a number into it right away.
- **The captions are also read aloud by a voice.** A voice reads plain sentences well and
  symbols badly. So whenever a caption holds anything that is not ordinary words, give that step
  a `speak` as well: the same sentence, written exactly as a teacher would say it out loud.
  - Needs `speak`: anything in dollar signs, a formula or equation (`V(B) = -10`, `0.9 x 10`),
    Greek letters, subscripts and powers, bit patterns (`0010`, `01`), names with digits or
    brackets (`D[1]`, `C4`, `x_2`), units and short forms (`1.2 V`, `kHz`, `e.g.`), arrows and
    other signs.
  - Does not need it: a caption that is already plain words and ordinary numbers.
  - In `speak`, write numbers and signs as words where a voice could trip: "V of B is minus
    ten", "zero point nine times ten", "the pattern zero, zero, one, zero", "D one", "C four",
    "x two", "one point two volts". Say bits one at a time. No dollar signs, no symbols, no
    markup at all.
  - `speak` says the same thing as `say`, nothing more and nothing less. The caption stays as
    written; only the voice uses `speak`.
- The board holds labels, numbers and short lines; the caption holds the explanation. Never
  write on the board a sentence that repeats the caption.
- Never mention the book, a page of it, a figure number or an exercise, in any caption of any
  chapter. A figure from their material is just "this circuit" or "the full circuit".

## Problems: clear at a glance

Every problem is a white card on the blackboard, like one problem cut from a test paper. You
write each one yourself, for this video. In the format it is a card with `"fit": true`: it is
as big as its contents need and no bigger, and the rest of the board stays blackboard.

- **Closed book.** Everything needed to solve the problem is on its card. Whatever the problem
  is about (the circuit, the latch, the block, the diagram, the graph) is **drawn on the card,
  every time**, even if the video showed it a minute ago and even if the last card showed the
  same thing. Someone who sees only this card, and knows the idea, must be able to solve it. A
  card that names a thing it does not show ("the latch", "this circuit") is refused.
- **A table of blanks is where the answer goes. It is not the picture.** A card whose table
  has empty boxes also needs the thing itself as a `drawing` or a `picture`.
- **As big as it needs.** Draw the thing big enough to trace with a pen and to write values on
  its wires or parts; the card grows to hold it. Never shrink something to save space, and
  never pad a card to make it look full.
- **One task per card.** Its `text` says what is given and then, in one sentence that starts
  with a verb, what to produce: "Fill in the Z column." "Draw a circuit that gives Z." "Ring the
  row that is wrong and write the correct values." Never parts (a), (b), (c): a second question
  is a second card.
- **The task is the skill itself.** If the idea is how to build something, the learner builds
  it, on the board beside the card or on the card's drawing. Never swap doing the thing for
  questions about the thing ("which rows would get a gate?", "how many gates are needed?").
- **Draw it the way the video drew it.** The same layout and the same labels the idea was taught
  with, so the learner recognises it at once.
- **Short and plain.** At most about 45 words of `text`. Only words and symbols this video has
  already taught, used the same way. No shorthand you made up ("the 0 1 1 gate").
- **One right answer**, or say plainly that any correct one counts. Hard is good; unclear is
  not. A problem may take ten minutes to do, but what to do must be clear in five seconds.
- **Never mention the book, a page of it, an exercise number or a problem set**, in the problem
  or in the caption. Not "your book's exercise 3.22", not "as on page 76". The learner needs
  nothing but what is in front of them.
- **Read it cold before you keep it.** Pretend you saw only this video. Can you say in one
  sentence what you must write or draw, and would you know when you were done? Is every
  thing its words name drawn on it? If not, rewrite it.

**Kinds of task.** Choose the kind that is the skill. Both cards of a video are the same kind,
so "Your turn" asks for what "Watch one" just showed:

- *Draw it*: make the thing from its description (a circuit from its table, a graph from its rule).
- *Finish it*: the card shows it half made; complete it.
- *Fill the table*: work out each empty box.
- *Read it*: write the value at each point of a circuit, a block or a calculation.
- *Find the mistake*: one part is wrong; ring it and fix it.
- *Over time*: the inputs change step by step; say what happens after each step.
- *Work it out*: one number, with room to work.
- *Work backwards*: the result is given; find what produced it.
- *Follow it*: follow arrows, states or a procedure and say where it ends.

**Their material.** Read the pages for this lesson again (the message that gave you this guide
says how) to learn which kinds of problem matter there, which cases and numbers are typical,
and what they will be examined on. Then **write every problem yourself**. Do not copy a problem's
wording. A figure cut from their material may be a card's `picture` when the real thing
matters. Log what you drew on in `course/used.json`, as the message says.

- **Work out every number before you write it**, with the calculator command the message gives
  you. Also work out the slip's answer wherever you name a slip, and for each "did you get" step.
- A problem the learner solves must be solvable with only what the video taught.

## The next lessons

- The first video of a later lesson links back in one or two steps straight after its hook
  ("Last time we worked out a return for three rewards..."). The hook still comes first. No
  separate recap video.
- Where the learner said "not quite" after a "your turn", or asked about something, go slower
  and more concretely on that idea when it is used again, and give it one more worked case. Never
  mention what they got wrong.

# Part 2. The format

## The files

- `course/outline.json`: the whole plan, a list:
  ```json
  [
    { "number": 1, "title": "Returns", "summary": "What a run of rewards is worth now.", "videos": ["Rewards add up", "Discounting", "Work it backwards"] },
    { "number": 2, "title": "Values", "summary": "What a state is worth.", "videos": ["The value of a state", "Two states"] }
  ]
  ```
  Numbered 1, 2, 3 in order. `summary` is one sentence. `videos` are short titles, one idea each.
- `course/chapter-N.json`: lesson N, **only its videos**:
  ```json
  { "number": 1, "title": "Returns", "lesson": [ { ...video... }, { ...video... } ] }
  ```
- Write these files yourself with Write and Edit. Do not write a program to build them: the only
  command you can run is the figures tool, so any other program is refused and the time is lost.
  BlackboardLM checks the lesson when it is sent and returns a list of exact problems to fix.

## A video

```json
{
  "title": "Discounting",
  "node": "discounting",
  "cards": [ { ...card... } ],
  "steps": [ { ...step... } ]
}
```

- `title`: as in the outline.
- `node`: the id of the idea on the knowledge map (`knowledge-graph.json`) this video teaches,
  copied exactly. It is how the learner's "got it" or "not quite" reaches the map.
- `cards`: every problem card the video shows (usually two).
- `steps`: in order.

## A step

```json
{ "chapter": "The idea", "say": "This is Rover, a robot that collects cans.", "do": [ ...moves... ] }
{ "say": "Here $\\gamma$ is 0.5, so $V(B) = -10$.", "speak": "Here gamma is zero point five, so V of B is minus ten.", "do": [ ...moves... ] }
{ "say": "Your turn. Mark up the problem with your pen: ring what it gives, then work it out beside it. When you have an answer, press play and I'll solve it too.", "do": [], "yours": true }
```

- `chapter` only on the first step of each chapter.
- `speak` only on a step whose caption is not plain words (see Captions).
- `do` may be empty: a step can be only talk.
- `yours: true` stops the video at the end of the step and hands the board to the learner. A
  grey "your working goes here" appears by itself, on the free blackboard beside or under the
  card, and goes when the next step starts.

## The board

1200 wide, 675 tall; `x` runs left to right, `y` top to bottom. Black, chalk writing.
Keep everything inside x 20 to 1180 and y 20 to 655.

**With a card up**, the card sits at the top left, as big as its contents. The rest of the
board is free blackboard: beside the card when the card is narrow, under it when the card is
wide. Working goes there in chalk; marks on the card itself are in pen (see "Card moves").
Chalk never goes on top of the card, where it would not show.

**Without a card** (most of "The idea"), use the whole board. A title or the idea's name at the
top (y about 90), the picture or working in the middle (y 130 to 540), and one line of summary
at the bottom (y about 600).

## Things you can draw

Every item has an `id`: letters, digits, dots, dashes, underscores. **Unique within the
video**, and never drawn twice, even after it has faded. Later moves point at items by id.

```json
{ "kind": "text", "id": "g", "text": "$G = 4 + 1 + 2 = 7$", "x": 396, "y": 614, "size": 48 }
{ "kind": "text", "id": "lbl", "text": "move 1", "x": 430, "y": 348, "size": 22, "align": "middle", "tone": "soft" }
{ "kind": "box", "id": "b1", "x": 150, "y": 270, "w": 300, "h": 110, "text": "15", "size": 44 }
{ "kind": "arrow", "id": "a1", "from": { "x": 190, "y": 300 }, "to": { "x": 1130, "y": 300 } }
{ "kind": "arrow", "id": "a2", "from": { "id": "b1" }, "to": { "id": "b2" }, "bend": 40 }
{ "kind": "line", "id": "tick", "x": 430, "y": 288, "x2": 430, "y2": 312 }
{ "kind": "shape", "id": "ring1", "name": "circle", "x": 260, "y": 280, "w": 90, "h": 90, "dashed": true, "tone": "soft" }
{ "kind": "shape", "id": "robot", "d": "M30 30 H70 V58 H30 Z M24 62 H76 V88 H24 Z", "x": 50, "y": 218, "w": 116, "h": 116 }
{ "kind": "bar", "id": "bar1", "x": 190, "y": 470, "w": 80, "h": 270, "tone": "blue" }
{ "kind": "poly", "id": "curve", "points": [[200, 500], [300, 420], [400, 380]] }
{ "kind": "image", "id": "fig", "src": "grid-values", "x": 640, "y": 120, "w": 480, "h": 400, "alt": "State values in the gridworld" }
```

- **text**: `x`,`y` is the left end of the baseline, or the middle with `"align": "middle"`.
  Size 20 to 30 for labels, 30 to 48 for working, up to 80 for a big number.
- **box**: `x`,`y` top left. Optional `text` centred inside.
- **arrow**: between two points, or two items by id (it then touches their edges).
- **shape**: an outline stretched into the box `x`,`y`,`w`,`h`. Either `name` (`circle`,
  `square`, `rounded`, `pill`, `diamond`, `triangle`, `hexagon`, `parallelogram`, `star`,
  `cloud`, `cylinder`, `sheet`, `semicircle`, `arc`, `wave`, `brace-left`, `brace-right`,
  `bracket-left`, `bracket-right`, `check`, `cross`) or `d`, your own drawing as an SVG path on
  a 100 by 100 grid. If the idea has a shape (a robot, a grid, a circuit, a cell, a curve),
  draw the shape. Options: `tone`, `fill` (`true` or `"solid"`), `dashed`, `thick`, `rotate`,
  `text`, `size`.
- **image**: a figure cut from the learner's material, fitted whole in the box. See "Figures
  from the learner's material".
- **table**: a chalk table for teaching on the board (a problem's table is printed on its card
  instead). `{ "kind": "table", "id": "tt", "x": 400, "y": 170, "col": 80, "row": 48, "divide": 2,
  "heads": ["A", "B", "Z"], "rows": [["0", "0", "1"], ["0", "1", ""]] }`. `x`,`y` is its top left
  corner; every column is `col` wide (80 if left out) and every row `row` tall (44). A cell
  written `""` is empty. `divide` draws an upright line before that column. Fading or lighting
  the table's id does it to the whole table; one printed cell is `<table id>.<row>.<column>`,
  counted from 0. **Always use this for a table on the board**; never build one from separate
  texts and lines.

**Colour.** Tones: `chalk` (white, the default), `soft` (grey, for labels and headings),
`accent` (yellow), `good` (green), `bad` (rose), `blue`, `purple`, `orange`. Give each kind of
thing one colour and keep it for the whole video and lesson (rewards blue, weights yellow,
chances purple). `good` and `bad` only when something is shown to work or fail. `pen` is red
ink, only for writing on a card (the card moves below use it for you).

**Width of writing.** The font is hand-drawn (Excalifont). A line is about **characters × size
× 0.42** wide (capitals and digits 0.5). At size 30, 30 characters is about 380 wide. Work this
out for every line, so nothing runs off the board or into something else.

**Math.** Anything between single dollar signs is LaTeX, in `say` and on the board:
`"$G = r_1 + \\gamma r_2$"`. **Double every backslash** (this is JSON). No `$$`. Write money
as `\\$5`. A line with `\\frac` or `\\sum` stands about twice as tall. Prefer math for
anything with subscripts, Greek letters, powers or fractions; leave plain numbers plain.

## Moves

```json
{ "op": "draw", "item": { ... } }
{ "op": "light", "id": "b1" }                    // glow: "look here". "on": false turns it off
{ "op": "alarm", "id": "b1" }                    // turn red: "this is wrong"
{ "op": "fade", "id": ["t1", "t2"] }             // take off the board
{ "op": "show", "id": "t1" }                     // bring back something faded
{ "op": "clear", "keep": ["title"] }             // wipe the board, except these
{ "op": "retext", "id": "sum", "text": "$G = 7$" }
{ "op": "move", "id": "b1", "to": { "x": 300, "y": 270 } }
{ "op": "send", "along": ["a1"], "count": 3, "tone": "good" }   // dots travel along arrows
{ "op": "wait", "ms": 800 }
```

Moves in a step run one after another. `"with": true` starts a move together with the one
before it; `"gap": 150` delays it. A move may only use an id an earlier move drew. A `draw` or a
`move` may give `"dur"`, how long it takes in milliseconds: a short one (250 to 400) for a
sudden jump, a longer one for a slow slide. `send` only travels along arrows already drawn.

`{ "op": "cell", "id": "z1", "table": "tt", "at": { "cell": [1, 2] }, "text": "0" }` writes in an
empty cell of a chalk table. Without `text` it draws a ring instead, and `at` may also be
`{ "row": 1 }` or `{ "col": 2 }`. Rows and columns count from 0, not counting the headings.

## Problem cards

A card is written as data; the site prints it. It is listed in the video's `cards`:

```json
{
  "fit": true,
  "id": "latch-turn",
  "number": 26,
  "text": "This R-S latch is holding a = 0. Then S and R change step by step, as in the table. Fill in the stored bit a after each step.",
  "drawing": { "height": 215, "svg": "<path d=\"M190 20 H230 A30 30 0 0 1 230 80 H190 Z\" fill=\"none\" stroke=\"#111\" stroke-width=\"2\"/> ..." },
  "table": { "heads": ["step", "S", "R", "a"], "rows": [["start", "1", "1", "0"], ["1", "0", "1", ""], ["2", "1", "1", ""]], "widths": [0.25, 0.25, 0.25, 0.25] }
}
```

**How a card is laid out.** The words run across the top. Under them, what the learner looks
at (the `picture`, the `drawing`) is at the left, and what they fill in (the `table`,
`choices`, `blanks`, `answers`) is beside it at the right. The card is exactly as wide and as
tall as that takes, and sits at the top left of the board. Typical sizes on the board:

- a drawing with a table beside it: about 900 to 1050 wide and 250 to 380 tall, which leaves
  the blackboard **under** the card, the full width of the board;
- a table alone, or a drawing alone: 600 wide, which leaves the blackboard **beside** the card,
  about 510 wide and the full height of the board.

A card must leave blackboard at least 300 by 120 to work on, and may not be taller than the
board, or it is refused. A card with a wide table can reach about 1120 wide. On a 600-wide card
the words wrap at about 52 characters a line and each line takes 26 units of height, so with a
tall drawing (over about 380) keep the words to three lines.

- `fit`: always `true`. (A card without it is the old fixed narrow card. Do not use it.)
- `id`: lowercase letters, digits and hyphens. `number`: its number on the imagined test.
- `text`: the task, in words. Write a name with a small number as `S_2` or `R_{t+1}`; it is
  printed with the number set low. No dollar signs on a card: Greek letters as characters (γ π).
- `drawing`: `{ "height": 215, "svg": "..." }`, a printed diagram in plain SVG (shapes, paths
  and text only, black ink `#111`, no scripts, links or images), with (0, 0) at its top left, in
  a box 482 wide. This is how a card shows a circuit, a block, a state diagram, a graph or any
  shape the problem is about. Lines 2 thick, text at least 16, parts well apart. For something
  that needs more room, add `"width"` (up to 990); wider than 482 and the table and answer
  lines go under it instead of beside it. An arrowhead is a small filled `polygon` (markers need
  `url()`, which is not allowed). The card's own font prints 0 and 1 small, like letters: give
  binary numbers in a drawing `font-family="monospace"`. The whole `svg` is at most 12,000
  characters.
- `picture`: `{ "figure": "grid-values" }`, a figure cut from their material, printed 482 wide.
  Leave `width` out unless the figure is tall and must be narrower to fit (at least 240). A
  picture too small to read is refused.
- `table`: `{ "heads": ["s", "a", "r", "p"], "rows": [["high", "search", "+2", "0.7"], ["low", "wait", "", ""]], "widths": [0.25, 0.25, 0.25, 0.25] }`.
  `widths` add up to 1. A cell left `""` is always a blank to fill in, so a row of givens (a
  "start" row) must have a value in every cell. A table of short cells is
  printed only as wide as it needs. Keep cells short (a number, a word).
- `timelines`: rows of numbers in the order they arrive, each `{ "name"?, "rewards": [...], "unit"? }`.
  `name` labels the row ("Plan A").
- `choices`: lettered options (a), (b), (c), to ring one.
- `blanks`: things to sort, each printed after a short blank to write a letter on.
- `answers`: rows of answer lines; each entry is the label printed before one line, such as
  `[["A =", "B =", "C ="]]`. Leave it out when the answer is a drawing or goes in the table's
  blanks.
- `plain`: `true` only when the problem truly is words and numbers alone, with nothing to draw
  (a sum, a count). Without it, a card that shows no picture or drawing, or only a table of
  blanks, is refused.

## Card moves

These work on the card that is up, by naming a part of it. The site works out where that is.

```json
{ "op": "card", "card": "disc-watch" }
```
Wipes the board and puts the card up. Always the first move with a new card.

```json
{ "op": "ring", "id": "w-ring1", "card": "disc-watch", "at": { "rewards": 0 } }
```
A red pen ring around a part of the card. `at` is exactly one of:
`{ "cell": [row, column] }`, `{ "row": row }`, `{ "head": column }`, `{ "heads": true }` (table;
rows and columns count from 0), `{ "choice": n }`, `{ "reward": [timeline, n] }`,
`{ "rewards": timeline }` (all of a timeline's numbers), `{ "words": "γ = 0.5" }` (words that
appear on one printed line of the card's text), or `{ "spot": [fx, fy, w, h] }`: a ring w by h
board units centred at a spot on the picture, given as shares of its width and height (0 to 1).
Add `"on": "drawing"` to ring a spot on the drawing instead.

```json
{ "op": "pen", "id": "w-ans", "card": "disc-watch", "at": { "line": [0, 0] }, "text": "8" }
```
Red pen writing on the card. `at` is one of `{ "line": [row, n] }` (an answer line),
`{ "blank": n }`, `{ "cell": [row, column] }` (a blank table cell), or `{ "spot": [fx, fy] }` on
the picture (or `"on": "drawing"`). Optional `size`. Keep it short: a number, a letter, a word.
`pen` is always red and is for answers. A spot is the middle of the writing's baseline, so aim a
little below the centre of a box. For a value in a colour that means something (a 1 or a 0 on a
wire), use a `draw` with `"on"` and a `tone` instead, as under "Drawing on a picture".

```json
{ "op": "penArrow", "id": "w-arr", "card": "grid-watch", "from": [0.2, 0.5], "to": [0.6, 0.5] }
```
A red pen arrow between two spots on the card's picture (or `"on": "drawing"`).

**Drawing on a picture.** Any `draw` can go on top of a picture: add `"on"` with the id of a
figure drawn on the board (its `image` item's id) or of the card that is up (its picture, or its
drawing if it has no picture). Positions are then shares of the picture, 0 to 1 across and down;
sizes (`w`, `h`, `size`) stay in board units. A box or shape is centred on its `x`, `y`; a text
is centred across on its `x`, and its `y` is its baseline. It is drawn
in ink: red unless you give a `tone`, and every tone comes out as a strong colour that shows on
white paper. Use whatever explains it, the way a teacher marks up a sheet: a `poly` run along a wire,
path or curve, a circle, an arrow, a label, a `shape` with your own `d`, a part tinted with
`"fill": true`. Text, shapes, lines, polys and arrows only.

- **Pick the mark that shows the point.** Where something flows or moves, trace its whole route and
  write the value beside it; do not only circle where it ends. Circles are for "this one here".
- **Colour means something**: one colour per kind of thing (a 1 in red, a 0 in blue), kept all video.
- **Point at one thing at a time.** Fade the last mark when the talk moves on, unless the two are
  being compared, so the newest mark is the one being talked about.
- **Write in the empty parts of the figure**, or just beside it, never over its own print.
- A `ring`, or a named shape such as a circle, is checked like a frame: writing must be fully
  inside it or fully outside, never across its edge, and two of them may not partly overlap.

```json
{ "op": "draw", "on": "i-grid", "item": { "kind": "shape", "id": "i-ring-a", "name": "circle", "x": 0.62, "y": 0.18, "w": 70, "h": 60 } }
{ "op": "draw", "on": "i-gates", "item": { "kind": "poly", "id": "i-wire-a", "points": [[0.12, 0.095], [0.27, 0.095], [0.27, 0.61], [0.39, 0.61]], "tone": "blue" } }
{ "op": "draw", "on": "i-grid", "item": { "kind": "text", "id": "i-lab-a", "text": "+10", "x": 0.62, "y": 0.05, "size": 26 } }
{ "op": "draw", "on": "grid-watch", "item": { "kind": "poly", "id": "w-path", "points": [[0.2, 0.3], [0.4, 0.3], [0.4, 0.7]] } }
```

```json
{ "op": "note", "id": "w-n0", "text": "$4 \\times 0.25 = 1$", "row": 0 }
```
A line of working in chalk on the free blackboard beside or under the card, one row under
another from row 0 up to row 8 at most. Optional `tone` and `size` (default 28). The space holds as many rows as fit
(a row is 50 tall; space wider than 760 takes a second column, filled after the first); if you
use a row that does not fit, the check tells you how many there are.

**Drawing on the blackboard beside a card.** For working that is a drawing (the circuit the
learner was asked to draw, a sketch, columns of numbers), use `"on": "<card id>.work"`:

```json
{ "op": "draw", "on": "draw-turn.work", "item": { "kind": "shape", "id": "s-and", "d": "M5 5 H50 A45 45 0 0 1 50 95 H5 Z", "x": 119, "y": 60, "w": 100, "h": 100 } }
{ "op": "draw", "on": "draw-turn.work", "item": { "kind": "poly", "id": "s-wire", "points": [[42, 80], [124, 80]] } }
{ "op": "draw", "on": "draw-turn.work", "item": { "kind": "text", "id": "s-a", "text": "A", "x": 20, "y": 89, "size": 26 } }
```
The free blackboard is then a small board of its own: positions are board units counted from
**its** top left corner, and a shape's `x`, `y` is its top left, as on the board. It is drawn in
chalk, so use tones as on the board. If something runs off it, the check tells you its exact
size. You may also `draw` in chalk with plain board positions, as long as nothing lands on the
card; the check tells you where the card is if something does.

All card moves take `"with"` and `"gap"` like other moves.

## Figures from the learner's material

A figure is cut from their material with the commands the message gives you, under an id you
choose. Show it on the board with an `image` item (`src` is its id), or on a card with
`picture`. Use one when the real thing teaches more than a sketch: a diagram they will be
examined on, a real chart, a map. The same figure may be shown again in a later lesson.

When a figure is up, explain it by drawing on it, one mark per step as you speak: circle the
part ("this square, A"), label it ("+10"), trace the path. A figure that is only
talked about teaches little; the learner should see each part lit up as it is named. Read the
figure's picture first, so every spot lands on the real part. Leave room beside it for working.

## What BlackboardLM checks

When the lesson is sent, BlackboardLM checks that it is in this format, that every card shows
what its problem is about and leaves blackboard to work on, that every card move points at a
real part of its card, that no chalk lands on a card, that every id is drawn before it is used and never twice,
that the math can be set, and that nothing runs off the board or lands on top of something
else. If it finds problems it sends back a list such as `Chapter 1, video 2 ("Discounting").
Step 14: ...`. Steps count from 1 within each video. Fix each one in the chapter file.

# Part 3. A short example

The start of a video and its "Your turn": the card, the stop, the solution, and the two steps that end the video. A real video
has all four beats of "The idea" (after this hook it would draw the latch in chalk, send a 0
into S and show a staying 1 after S goes back, then explain it one gate at a time), and a
"Watch one", as Part 1 says. Notice that the card draws the
latch again, in full, although the video has just taught it, and that the working is in chalk
under the card.

```json
{
  "title": "The R-S latch",
  "node": "rs-latch",
  "cards": [
    {"fit": true, "id": "latch-turn", "number": 6, "text": "This R-S latch is holding a = 0. Then S and R change step by step, as in the table. Fill in the stored bit a after each step.", "drawing": {"height": 215, "svg": "<text x=\"16\" y=\"41\" font-size=\"19\" text-anchor=\"middle\" fill=\"#111\" stroke=\"none\">S</text><polyline points=\"30,35 190,35\" fill=\"none\" stroke=\"#111\" stroke-width=\"2\" stroke-linejoin=\"round\"/><path d=\"M190 20 H230 A30 30 0 0 1 230 80 H190 Z\" fill=\"none\" stroke=\"#111\" stroke-width=\"2\" stroke-linejoin=\"round\"/><circle cx=\"265\" cy=\"50\" r=\"5\" fill=\"#fff\" stroke=\"#111\" stroke-width=\"2\"/><polyline points=\"270,50 400,50\" fill=\"none\" stroke=\"#111\" stroke-width=\"2\" stroke-linejoin=\"round\"/><text x=\"414\" y=\"56\" font-size=\"19\" text-anchor=\"middle\" fill=\"#111\" stroke=\"none\">a</text><text x=\"16\" y=\"191\" font-size=\"19\" text-anchor=\"middle\" fill=\"#111\" stroke=\"none\">R</text><polyline points=\"30,185 190,185\" fill=\"none\" stroke=\"#111\" stroke-width=\"2\" stroke-linejoin=\"round\"/><path d=\"M190 140 H230 A30 30 0 0 1 230 200 H190 Z\" fill=\"none\" stroke=\"#111\" stroke-width=\"2\" stroke-linejoin=\"round\"/><circle cx=\"265\" cy=\"170\" r=\"5\" fill=\"#fff\" stroke=\"#111\" stroke-width=\"2\"/><polyline points=\"270,170 400,170\" fill=\"none\" stroke=\"#111\" stroke-width=\"2\" stroke-linejoin=\"round\"/><text x=\"414\" y=\"176\" font-size=\"19\" text-anchor=\"middle\" fill=\"#111\" stroke=\"none\">b</text><circle cx=\"330\" cy=\"50\" r=\"3.5\" fill=\"#111\"/><polyline points=\"330,50 330,85 150,125 150,155 190,155\" fill=\"none\" stroke=\"#111\" stroke-width=\"2\" stroke-linejoin=\"round\"/><circle cx=\"330\" cy=\"170\" r=\"3.5\" fill=\"#111\"/><polyline points=\"330,170 330,135 150,95 150,65 190,65\" fill=\"none\" stroke=\"#111\" stroke-width=\"2\" stroke-linejoin=\"round\"/>"}, "table": {"heads": ["step", "S", "R", "a"], "rows": [["start", "1", "1", "0"], ["1", "0", "1", ""], ["2", "1", "1", ""], ["3", "1", "0", ""], ["4", "1", "1", ""]], "widths": [0.25, 0.25, 0.25, 0.25]}}
  ],
  "steps": [
    {"chapter": "The idea", "say": "A gate forgets its inputs the moment they change. Wire two gates into each other, and they remember a bit after the input is gone.", "do": [{"op": "draw", "item": {"kind": "text", "id": "i-title", "text": "The R-S latch", "x": 600, "y": 90, "size": 44, "align": "middle"}}]},
    {"say": "Its stored bit is the output a. Pulling S down to 0 sets a to 1. Pulling R down to 0 clears a to 0. With both at 1, it keeps what it has.", "do": [{"op": "draw", "item": {"kind": "text", "id": "i-set", "text": "S = 0:  a becomes 1", "x": 600, "y": 260, "size": 34, "align": "middle"}}, {"op": "draw", "item": {"kind": "text", "id": "i-clr", "text": "R = 0:  a becomes 0", "x": 600, "y": 330, "size": 34, "align": "middle"}}, {"op": "draw", "item": {"kind": "text", "id": "i-keep", "text": "both 1:  a stays as it is", "x": 600, "y": 400, "size": 34, "align": "middle", "tone": "accent"}}]},

    {"chapter": "Your turn", "say": "An R-S latch remembers one bit, the output a. Its two inputs change at each step, and what it stores can change with them.", "do": [{"op": "card", "card": "latch-turn"}]},
    {"yours": true, "say": "Your turn. Write a 0 or a 1 in each empty box of the a column, working down from step 1. When all four are filled, press play and I'll fill in mine.", "do": []},
    {"say": "Step 1: S drops to 0. Each gate here gives 0 only when both of its inputs are 1. The top gate has a 0 coming in, so its output a is 1.", "do": [{"op": "pen", "id": "o-s", "card": "latch-turn", "at": {"spot": [0.228, 0.116], "on": "drawing"}, "text": "0", "size": 22}, {"op": "pen", "id": "o-a", "card": "latch-turn", "at": {"spot": [0.772, 0.186], "on": "drawing"}, "text": "1", "size": 22}, {"op": "note", "id": "o-n0", "text": "S = 0:  a is set to 1", "row": 0}, {"op": "pen", "id": "o-1", "card": "latch-turn", "at": {"cell": [1, 3]}, "text": "1"}]},
    {"say": "Step 2: S goes back to 1, and R is 1. With both at 1, each gate just passes on the flipped output of the other, so nothing changes. The latch keeps its 1.", "do": [{"op": "fade", "id": ["o-s", "o-a"]}, {"op": "note", "id": "o-n1", "text": "both 1:  a keeps its value", "row": 1}, {"op": "pen", "id": "o-2", "card": "latch-turn", "at": {"cell": [2, 3]}, "text": "1"}]},
    {"say": "Step 3: R drops to 0. Now the bottom gate has a 0 coming in, so b is 1. The top gate then sees two 1s, S and b, so a is 0.", "do": [{"op": "pen", "id": "o-r", "card": "latch-turn", "at": {"spot": [0.228, 0.814], "on": "drawing"}, "text": "0", "size": 22}, {"op": "pen", "id": "o-b", "card": "latch-turn", "at": {"spot": [0.772, 0.744], "on": "drawing"}, "text": "1", "size": 22}, {"op": "note", "id": "o-n2", "text": "R = 0:  a is cleared to 0", "row": 2}, {"op": "pen", "id": "o-3", "card": "latch-turn", "at": {"cell": [3, 3]}, "text": "0"}]},
    {"say": "Step 4: both are 1 again, so the latch keeps the 0.", "do": [{"op": "fade", "id": ["o-r", "o-b"]}, {"op": "pen", "id": "o-4", "card": "latch-turn", "at": {"cell": [4, 3]}, "text": "0"}]},
    {"say": "Did you get 1, 1, 0, 0? If you wrote 0 at step 2, remember that both inputs at 1 changes nothing. The latch keeps the 1 from step 1.", "do": []},
    {"say": "So a latch is two gates feeding each other. A 0 on S sets the bit, a 0 on R clears it, and with both at 1 it remembers.", "do": []},
    {"say": "Next: a latch that only listens while a clock line is 1.", "do": []}
  ]
}
```
