import dayjs from "dayjs";
import { useState } from "react";
import type { IActivityDay } from "@/utils/getGameStatistics";

interface IProps {
  weeks: IActivityDay[][];
}

const DAY_LABELS = [
  { key: "sun", label: "" },
  { key: "mon", label: "Mon" },
  { key: "tue", label: "" },
  { key: "wed", label: "Wed" },
  { key: "thu", label: "" },
  { key: "fri", label: "Fri" },
  { key: "sat", label: "" },
];

function getLevel(finished: number) {
  return Math.min(finished, 4);
}

function describeDay(day: IActivityDay) {
  const date = dayjs(day.date).format("ddd, MMM D");
  if (day.finished === 0) return `${date}: no games`;
  const games = `${day.finished} ${day.finished === 1 ? "game" : "games"}`;
  const wins = `${day.wins} ${day.wins === 1 ? "win" : "wins"}`;
  return `${date}: ${games}, ${wins}${day.dailySolved ? ", daily solved" : ""}`;
}

/** A GitHub-style grid of the last few months: one square per day, darker the more games finished. */
export default function ActivityGrid({ weeks }: IProps) {
  const today =
    weeks
      .flat()
      .filter((day) => !day.future)
      .at(-1) ?? null;
  const [selected, setSelected] = useState<IActivityDay | null>(today);

  // A month label sits over the first week that starts in that month.
  // The first column is skipped when the next month starts within two weeks, so labels don't overlap.
  const monthOf = (i: number) => dayjs(weeks[i]?.[0].date).format("MMM");
  const monthLabels = weeks.map((week, i) => {
    const month = monthOf(i);
    const isNewMonth =
      i === 0 ? monthOf(1) === month && monthOf(2) === month : month !== monthOf(i - 1);
    return { key: week[0].date, label: isNewMonth ? month : "" };
  });

  return (
    <section
      className="activity-grid"
      aria-label="Activity over the last weeks"
    >
      <div className="activity-grid__months">
        <span />
        {monthLabels.map(({ key, label }) => (
          <span key={key}>{label}</span>
        ))}
      </div>
      <div className="activity-grid__body">
        <div className="activity-grid__day-labels">
          {DAY_LABELS.map(({ key, label }) => (
            <span key={key}>{label}</span>
          ))}
        </div>
        <div className="activity-grid__weeks">
          {weeks.map((week, w) => (
            <div
              key={week[0].date}
              className="activity-grid__week"
            >
              {week.map((day, d) =>
                day.future ? (
                  <span
                    key={day.date}
                    className="activity-grid__day activity-grid__day--future"
                  />
                ) : (
                  <button
                    key={day.date}
                    type="button"
                    className="activity-grid__day"
                    data-level={getLevel(day.finished)}
                    data-daily={day.dailySolved || undefined}
                    aria-pressed={selected?.date === day.date}
                    aria-label={describeDay(day)}
                    title={describeDay(day)}
                    onClick={() => setSelected(day)}
                    style={{ animationDelay: `${(w * 7 + d) * 4}ms` }}
                  />
                ),
              )}
            </div>
          ))}
        </div>
      </div>
      <footer className="activity-grid__footer">
        <span
          className="activity-grid__caption"
          aria-live="polite"
        >
          {selected ? describeDay(selected) : ""}
        </span>
        <span
          className="activity-grid__legend"
          aria-hidden="true"
        >
          Less
          {[0, 1, 2, 3, 4].map((level) => (
            <span
              key={level}
              className="activity-grid__day"
              data-level={level}
            />
          ))}
          More
        </span>
      </footer>
    </section>
  );
}
