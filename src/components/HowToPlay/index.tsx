import { useState } from "react";
import { useNavigate } from "react-router";
import BackButton from "../BackButton";
import Layout from "../Layout";
import OptionsButton from "../OptionsButton";
import { PAGES } from "./pages";

export default function HowToPlay() {
  const navigate = useNavigate();
  const [pageIndex, setPageIndex] = useState(0);
  const page = PAGES[pageIndex];
  const isFirst = pageIndex === 0;
  const isLast = pageIndex === PAGES.length - 1;

  const handleNext = () => {
    if (isLast) navigate("/");
    else setPageIndex((i) => i + 1);
  };

  return (
    <Layout
      headerContent={{
        left: <BackButton />,
        center: <h1>How to Play</h1>,
        right: <OptionsButton />,
      }}
      parentClassName="how-to-play"
    >
      <article
        className="how-to-play__page"
        aria-roledescription="slide"
        aria-label={`${pageIndex + 1} of ${PAGES.length}: ${page.title}`}
      >
        <header className="how-to-play__header">
          <span className="how-to-play__section">{page.section}</span>
          <h2 className="how-to-play__title">{page.title}</h2>
        </header>
        <div className="how-to-play__figure">{page.figure}</div>
        <div className="how-to-play__content">{page.content}</div>
      </article>
      <nav
        className="how-to-play__nav"
        aria-label="How to Play pages"
      >
        <div className="how-to-play__dots">
          {PAGES.map(({ title }, index) => (
            <button
              key={title}
              type="button"
              className="how-to-play__dot"
              aria-label={`Page ${index + 1}: ${title}`}
              aria-current={index === pageIndex ? "step" : undefined}
              onClick={() => setPageIndex(index)}
            />
          ))}
        </div>
        <div className="how-to-play__buttons">
          <button
            type="button"
            className="how-to-play__button secondary rounded-full"
            onClick={() => setPageIndex((i) => i - 1)}
            disabled={isFirst}
          >
            Back
          </button>
          <button
            type="button"
            className="how-to-play__button rounded-full"
            onClick={handleNext}
          >
            {isLast ? "Start playing" : "Next"}
          </button>
        </div>
      </nav>
    </Layout>
  );
}
