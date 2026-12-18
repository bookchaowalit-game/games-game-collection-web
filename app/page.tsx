import Link from "next/link";
import { ArcadeFrame, SOURCE_URL, gameMeta } from "@/components/arcade";
import { ReaderHead, Tags } from "@/components/reader-shell";
import { GAMES, gamePath } from "@/lib/games";
import { STAGES, STATUS_LABEL, honestyCopy, liveSummary } from "@/lib/roadmap";

const [first] = GAMES;

// The first row of covers is in the first screen on tablet and desktop; the rest load as they near the viewport.
const EAGER_COVERS = 3;

export default function Home() {
  return (
    <ArcadeFrame>
      {/* On wide screens the first game's cover fills the right of the first screen; phones go straight to the list. */}
      <div className="ga-hero">
        <ReaderHead
          eyebrow="Built in public"
          title="A small arcade of games, built one playable idea at a time"
          lede={`${honestyCopy()}. Each new game adds one mechanic, genre or experiment to the collection.`}
        >
          <Link className="rs-button" href={gamePath(first.slug)}>Play {first.title}</Link>
          <a className="rs-plain" href="#games">See all {GAMES.length} games</a>
          <a className="rs-plain" href={SOURCE_URL}>Follow the build</a>
        </ReaderHead>
        <article className="rs-entry ga-feature">
          {/* CRT screen: scanlines and a slow sweep drawn over the cover in app/arcade.css (sweep off for reduced motion). */}
          <div className="ga-screen">
            {/* eslint-disable-next-line @next/next/no-img-element -- same cover file as the first card, so it loads once */}
            <img className="ga-thumb" src={`/covers/${first.slug}.webp`} alt={first.coverAlt} width={640} height={400} loading="eager" decoding="async" />
            <span className="ga-screen-sweep" aria-hidden="true" />
          </div>
          <h2><Link className="rs-entry-link" href={gamePath(first.slug)}>{first.title}</Link></h2>
          <p className="rs-entry-meta">{`Start here · ${gameMeta(first.number)}`}</p>
          <p className="rs-entry-summary">{first.summary}</p>
        </article>
      </div>

      <section id="games" aria-labelledby="games-title">
        <h2 id="games-title" className="ga-title">All games</h2>
        <ul className="rs-list ga-cards" role="list" data-layout="cards">
          {GAMES.map((game, index) => (
            <li key={game.slug}>
              <article className="rs-entry">
                {/* eslint-disable-next-line @next/next/no-img-element -- fixed-size WebP covers captured from the game (scripts/capture-covers.mjs) */}
                <img className="ga-thumb" src={`/covers/${game.slug}.webp`} alt={game.coverAlt} width={640} height={400} loading={index < EAGER_COVERS ? "eager" : "lazy"} decoding="async" />
                <h3><Link className="rs-entry-link" href={gamePath(game.slug)}>{game.title}</Link></h3>
                <p className="rs-entry-meta">{gameMeta(game.number)}</p>
                <p className="rs-entry-summary">{game.summary}</p>
              </article>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="live-title">
        <h2 id="live-title" className="ga-title">What is live right now</h2>
        <p className="ga-lede">{liveSummary()}</p>
        <ol className="rs-list ga-stages" role="list">
          {STAGES.map((stage, i) => (
            <li key={stage.label}>
              <article className="rs-entry">
                <h3>{stage.label}</h3>
                <p className="rs-entry-meta">Step {i + 1} of {STAGES.length}</p>
                <p className="rs-entry-summary">{stage.detail}</p>
                <Tags tags={[STATUS_LABEL[stage.status]]} label="Status" />
              </article>
            </li>
          ))}
        </ol>
      </section>
    </ArcadeFrame>
  );
}
