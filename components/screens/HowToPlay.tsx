"use client";

import Link from "next/link";
import { MAX_PLAYERS, MIN_PLAYERS } from "@/server/types";
import { MAX_SIZE, MIN_SIZE, WORD_BY_SIZE } from "@/server/bingoGame";
import { DEFAULT_SIZE } from "@/lib/levels";
import { SHORTCUTS } from "@/lib/shortcuts";
import { useFocusOnMount } from "@/lib/hooks/useFocusOnMount";

const SECTIONS: { id: string; title: string }[] = [
  { id: "objective", title: "The objective" },
  { id: "joining", title: "Joining a room" },
  { id: "turns", title: "How turns work" },
  { id: "calling", title: "How to call a number" },
  { id: "marking", title: "How numbers get marked" },
  { id: "winning", title: "Winning conditions" },
  { id: "shortcuts", title: "Keyboard shortcuts" },
  { id: "voice", title: "Voice chat controls" },
  { id: "accessibility", title: "Accessibility features" },
  { id: "faq", title: "Frequently asked questions" },
];

const FAQ: { q: string; a: string }[] = [
  {
    q: "Do I need a screen reader to play?",
    a: "No. The game speaks every important event out loud on its own, so it is playable by ear with speech alone. If you do use a screen reader, press S to turn the built-in speech off and avoid hearing everything twice.",
  },
  {
    q: "Can I lose by calling a number that helps an opponent?",
    a: "Yes. A called number is marked on every board, including your opponents'. If a call completes someone else's last line, they win — even though you made the call.",
  },
  {
    q: "What happens if I call a number that was already called?",
    a: "Nothing changes and your turn does not pass. You will hear that the number has already been called, and you can call a different one.",
  },
  {
    q: "What if my internet drops mid-game?",
    a: "You have a minute to come back. Reopen the room and you rejoin the same seat with your board and progress intact. After that you are removed from the room.",
  },
  {
    q: "What happens if someone leaves during a game?",
    a: "Play continues without them and the turn order closes up. If only one player is left, that player wins.",
  },
  {
    q: "Can I choose where the numbers go on my board?",
    a: "Not individually — boards are filled at random. During setup you can shuffle as many times as you like before pressing Ready, and your arrangement stays secret from the other players.",
  },
  {
    q: "Why does the board not tell me which cells are already marked?",
    a: "Navigation is kept as short as possible: you hear only the number, row and column. If a number can no longer be called, the confirmation step tells you before anything happens.",
  },
  {
    q: "Can I play with a mouse instead?",
    a: "Yes. Everything reachable by keyboard is reachable by mouse. Click a cell to select it and double-click to call it.",
  },
];

/** Static help page. Client component so it can take landing focus like the
 *  in-game screens do — arriving here should not leave focus on the body. */
export function HowToPlay() {
  const headingRef = useFocusOnMount<HTMLHeadingElement>();
  const defaultWord = WORD_BY_SIZE[DEFAULT_SIZE] ?? "GAME";

  return (
    <div className="min-h-dvh">
      <header className="flex items-center justify-between gap-4 px-6 py-2.5 border-b-3 border-ink flex-wrap">
        <span className="font-extrabold text-xl tracking-[0.04em]">BINGO</span>
        <Link href="/" className="text-base">
          Back to home
        </Link>
      </header>

      <main className="w-full max-w-[760px] mx-auto px-6 py-8 flex flex-col gap-8">
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="text-[clamp(28px,5vh,40px)] font-extrabold m-0 outline-none"
        >
          How to play
        </h1>

        <nav aria-label="On this page">
          <ol className="m-0 pl-6 flex flex-col gap-1 text-base font-bold">
            {SECTIONS.map(({ id, title }) => (
              <li key={id}>
                <a href={`#${id}`}>{title}</a>
              </li>
            ))}
          </ol>
        </nav>

        <section aria-labelledby="objective" className="flex flex-col gap-3">
          <h2 id="objective" className="text-2xl font-extrabold m-0">
            The objective
          </h2>
          <p className="m-0 text-lg">
            Every player has their own {DEFAULT_SIZE}×{DEFAULT_SIZE} board holding
            the numbers 1 to {DEFAULT_SIZE * DEFAULT_SIZE}, arranged differently
            for each player. Players take turns calling numbers. A called number
            is marked on <strong>every</strong> board at once.
          </p>
          <p className="m-0 text-lg">
            Complete a line — a full row, a full column, or either diagonal — and
            you earn one letter of the word {defaultWord}. Spell the whole word
            and you win. Bigger boards use longer words, so a{" "}
            {DEFAULT_SIZE}×{DEFAULT_SIZE} board needs {DEFAULT_SIZE} lines.
          </p>
        </section>

        <section aria-labelledby="joining" className="flex flex-col gap-3">
          <h2 id="joining" className="text-2xl font-extrabold m-0">
            Joining a room
          </h2>
          <ol className="m-0 pl-6 flex flex-col gap-2 text-lg">
            <li>Enter your name on the home page.</li>
            <li>
              To start a game, choose <strong>Create a room</strong>. You become
              the host and get a two-word room code such as TIGER-MOON.
            </li>
            <li>
              Share that code, or use <strong>Copy invite link</strong> in the
              lobby to copy a link straight to the room.
            </li>
            <li>
              To join someone else&apos;s game, type their room code into the{" "}
              <strong>Room code</strong> field and press Enter. Spaces, dashes and
              capitals are all accepted.
            </li>
            <li>
              In the lobby, mark yourself <strong>Ready</strong>. Once at least{" "}
              {MIN_PLAYERS} players are ready, the host starts the game. A room
              holds up to {MAX_PLAYERS} players.
            </li>
            <li>
              The host can pick the board size before starting — from{" "}
              {MIN_SIZE}×{MIN_SIZE} up to {MAX_SIZE}×{MAX_SIZE}.
            </li>
          </ol>
          <p className="m-0 text-lg">
            You can leave at any time with the <strong>Exit room</strong> button.
            During a game it asks you to confirm first; then it returns you to the
            home page.
          </p>
        </section>

        <section aria-labelledby="turns" className="flex flex-col gap-3">
          <h2 id="turns" className="text-2xl font-extrabold m-0">
            How turns work
          </h2>
          <p className="m-0 text-lg">
            Turns go around the table in the order players joined. On your turn
            you call exactly one number, and the turn passes to the next player.
            You are told whose turn it is every time it changes, and again when it
            becomes yours.
          </p>
          <p className="m-0 text-lg">
            Calling a number that has already been called is rejected and your
            turn does <strong>not</strong> pass — you simply call another one.
          </p>
        </section>

        <section aria-labelledby="calling" className="flex flex-col gap-3">
          <h2 id="calling" className="text-2xl font-extrabold m-0">
            How to call a number
          </h2>
          <p className="m-0 text-lg">
            You call numbers directly from your own board — there is nothing to
            type. Because every board holds every number from 1 to{" "}
            {DEFAULT_SIZE * DEFAULT_SIZE}, any number you can find on your board
            is a number you can call.
          </p>
          <h3 className="text-xl font-extrabold m-0 mt-2">Using the keyboard</h3>
          <ol className="m-0 pl-6 flex flex-col gap-2 text-lg">
            <li>
              Press <strong>B</strong> to jump to your board.
            </li>
            <li>
              Move with the <strong>arrow keys</strong>. Each cell you land on is
              read out as its number, row and column. Moving past an edge wraps
              around to the other side of the same row or column.
            </li>
            <li>
              Press <strong>Enter</strong> to call the number you are on.
            </li>
            <li>
              A confirmation appears and is read out: &ldquo;You are about to call
              number 14, at Row 1, Column 2.&rdquo; Press <strong>Enter</strong>{" "}
              again to confirm, or <strong>Escape</strong> to cancel. Either way,
              focus returns to the cell you were on.
            </li>
          </ol>
          <h3 className="text-xl font-extrabold m-0 mt-2">Using the mouse</h3>
          <p className="m-0 text-lg">
            Click a cell to select it, or <strong>double-click</strong> it to call
            it. Double-clicking opens the same confirmation, so a slip of the hand
            never costs you a turn.
          </p>
        </section>

        <section aria-labelledby="marking" className="flex flex-col gap-3">
          <h2 id="marking" className="text-2xl font-extrabold m-0">
            How numbers get marked
          </h2>
          <p className="m-0 text-lg">
            Marking is automatic. You never mark your own board — as soon as any
            player calls a number, that number is marked on every board that
            contains it, which is all of them.
          </p>
          <p className="m-0 text-lg">
            When someone else calls, you hear the number and where it landed on
            your board: &ldquo;Priya called 14 — on your board, row 3, column
            2.&rdquo; When a call completes one of your lines, you hear which
            letter you just earned and how many you have.
          </p>
        </section>

        <section aria-labelledby="winning" className="flex flex-col gap-3">
          <h2 id="winning" className="text-2xl font-extrabold m-0">
            Winning conditions
          </h2>
          <ul className="m-0 pl-6 flex flex-col gap-2 text-lg">
            <li>
              A <strong>line</strong> is a complete row, a complete column, or
              either diagonal, with every number in it marked.
            </li>
            <li>
              Each completed line earns you the next letter of the word. On a{" "}
              {DEFAULT_SIZE}×{DEFAULT_SIZE} board that word is {defaultWord}, so
              you need {DEFAULT_SIZE} lines.
            </li>
            <li>
              The first player to complete the word wins immediately, and the
              game ends.
            </li>
            <li>
              If one call completes the word for more than one player at once, the
              player who made the call wins.
            </li>
            <li>
              If everyone else leaves, the last remaining player wins by walkover.
            </li>
          </ul>
          <p className="m-0 text-lg">
            After the game you stay in the room, and the host can start a rematch
            or move everyone up to the next board size.
          </p>
        </section>

        <section aria-labelledby="shortcuts" className="flex flex-col gap-3">
          <h2 id="shortcuts" className="text-2xl font-extrabold m-0">
            Keyboard shortcuts
          </h2>
          <p className="m-0 text-lg">
            These work anywhere in a room, including while your board has focus.
            Press <strong>?</strong> during a game to see the same list.
          </p>
          <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-5 gap-y-2.5">
            {SHORTCUTS.map(({ keys, action }) => (
              <div key={keys} className="contents">
                <dt className="font-mono font-extrabold whitespace-nowrap">
                  {keys}
                </dt>
                <dd className="m-0 font-bold text-ink-soft">{action}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="voice" className="flex flex-col gap-3">
          <h2 id="voice" className="text-2xl font-extrabold m-0">
            Voice chat controls
          </h2>
          <p className="m-0 text-lg">
            Everyone in a room shares a live voice call. You join able to hear the
            others, with your own microphone closed until you open it. There are
            two ways to talk:
          </p>
          <dl className="m-0 flex flex-col gap-3 text-lg">
            <div>
              <dt className="font-extrabold">Push-to-talk (the default)</dt>
              <dd className="m-0 ml-4">
                Hold <strong>Space</strong> to transmit and release to stop. A
                short tone confirms each time your microphone opens and closes.
              </dd>
            </div>
            <div>
              <dt className="font-extrabold">Always Talk</dt>
              <dd className="m-0 ml-4">
                Use the <strong>Always talk</strong> button, or press{" "}
                <strong>M</strong>, to keep your microphone open continuously.
                You will hear &ldquo;Always Talk enabled&rdquo; or &ldquo;Always
                Talk disabled&rdquo; on every change, and your choice is
                remembered for next time.
              </dd>
            </div>
          </dl>
          <p className="m-0 text-lg">
            Your microphone always closes if you switch tabs or windows. If your
            browser blocks microphone access you can still hear everyone, and the
            game tells you what happened. If voice cannot connect at all, spoken
            announcements still carry everything you need to play.
          </p>
        </section>

        <section aria-labelledby="accessibility" className="flex flex-col gap-3">
          <h2 id="accessibility" className="text-2xl font-extrabold m-0">
            Accessibility features
          </h2>
          <ul className="m-0 pl-6 flex flex-col gap-2 text-lg">
            <li>
              <strong>Spoken announcements.</strong> Turn changes, called
              numbers, completed lines, the numbers each line still needs,
              players joining and leaving, errors and the winner are all
              announced. Press <strong>S</strong> to turn the built-in speech off
              if your screen reader already covers it, and <strong>R</strong> to
              hear the last announcement again.
            </li>
            <li>
              <strong>Screen reader support.</strong> The board is a proper grid
              with labelled cells, every control is labelled, and announcements
              also go to live regions.
            </li>
            <li>
              <strong>Short cell announcements.</strong> Moving around the board
              reads only the number, row and column.
            </li>
            <li>
              <strong>Keyboard-only play.</strong> Every control is reachable by
              Tab, focus indicators are always visible, Escape closes any dialog,
              and a skip link jumps straight to your board.
            </li>
            <li>
              <strong>No information carried by colour alone.</strong> Marked
              cells, whose turn it is, ready state and microphone state are all
              given as words or shapes too.
            </li>
            <li>
              <strong>Sound cues.</strong> Distinct tones mark calls, completed
              lines, wins and the microphone opening and closing.
            </li>
            <li>
              <strong>Readable type.</strong> The whole app is set in Atkinson
              Hyperlegible, designed for low vision.
            </li>
          </ul>
        </section>

        <section aria-labelledby="faq" className="flex flex-col gap-3">
          <h2 id="faq" className="text-2xl font-extrabold m-0">
            Frequently asked questions
          </h2>
          {FAQ.map(({ q, a }) => (
            <div key={q} className="flex flex-col gap-1">
              <h3 className="text-xl font-extrabold m-0">{q}</h3>
              <p className="m-0 text-lg">{a}</p>
            </div>
          ))}
        </section>

        <p className="m-0 pt-4 border-t-3 border-ink text-lg">
          <Link href="/">Back to home</Link>
        </p>
      </main>
    </div>
  );
}
