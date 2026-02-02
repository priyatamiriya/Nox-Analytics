import { useEffect, useRef } from "react";
import * as d3 from "d3";

const DJICalendarHeatmap = () => {
  const ref = useRef(null);

  useEffect(() => {
    const svg = d3.select(ref.current);
    svg.selectAll("*").remove();

    const cellSize = 16;
    const height = cellSize * 7;
    const width = (cellSize + 1.5) * 53;

    const formatValue = d3.format("+.2%");
    const formatClose = d3.format("$,.2f");
    const formatDate = d3.utcFormat("%x");
    const formatDay = i => "SMTWTFS"[i];
    const formatMonth = d3.utcFormat("%b");

    const timeWeek = d3.utcMonday;
    const countDay = i => (i + 6) % 7;

    //  LOAD LIVE CSV
    d3.csv("/^DJI.csv", d => ({
      Date: new Date(d.Date),
      Close: +d.Close
    })).then(rows => {

      // sort chronological
      rows.sort((a, b) => d3.ascending(a.Date, b.Date));

      // compute daily % change
      const data = d3.pairs(rows, (a, b) => ({
        date: b.Date,
        value: (b.Close - a.Close) / a.Close,
        close: b.Close
      }));

      const max = d3.quantile(
        data,
        0.9975,
        d => Math.abs(d.value)
      );

      const color = d3.scaleSequential(d3.interpolatePiYG)
        .domain([-max, max]);

      const years = d3.groups(
        data,
        d => d.date.getUTCFullYear()
      ).reverse();

      function pathMonth(t) {
        const d = Math.max(0, Math.min(5, countDay(t.getUTCDay())));
        const w = timeWeek.count(d3.utcYear(t), t);
        return `${d === 0 ? `M${w * cellSize},0`
          : d === 5 ? `M${(w + 1) * cellSize},0`
          : `M${(w + 1) * cellSize},0V${d * cellSize}H${w * cellSize}`}V${5 * cellSize}`;
      }

      svg
        .attr("width", width)
        .attr("height", height * years.length)
        .attr("viewBox", `0 0 ${width} ${height * years.length}`)
        .style("max-width", "100%")
        .style("font", "10px sans-serif");

      const year = svg.selectAll("g.year")
        .data(years)
        .join("g")
        .attr("class", "year")
        .attr(
          "transform",
          (d, i) => `translate(40.5,${height * i + cellSize * 1.5})`
        );

      // year label
      year.append("text")
        .attr("x", -5)
        .attr("y", -5)
        .attr("font-weight", "bold")
        .attr("text-anchor", "end")
        .text(([y]) => y);

      // day labels
      year.append("g")
        .attr("text-anchor", "end")
        .selectAll("text")
        .data(d3.range(1, 6))
        .join("text")
        .attr("x", -5)
        .attr("y", i => (countDay(i) + 0.5) * cellSize)
        .attr("dy", "0.31em")
        .text(formatDay);

      // cells
      year.append("g")
        .selectAll("rect")
        .data(([, values]) =>
          values.filter(d => ![0, 6].includes(d.date.getUTCDay()))
        )
        .join("rect")
        .attr("width", cellSize - 1)
        .attr("height", cellSize - 1)
        .attr("x", d =>
          timeWeek.count(d3.utcYear(d.date), d.date) * cellSize + 0.5
        )
        .attr("y", d =>
          countDay(d.date.getUTCDay()) * cellSize + 0.5
        )
        .attr("fill", d => color(d.value))
        .append("title")
        .text(
          d => `${formatDate(d.date)}
${formatValue(d.value)}
${formatClose(d.close)}`
        );

      // months
      const month = year.append("g")
        .selectAll("g")
        .data(([, values]) =>
          d3.utcMonths(
            d3.utcMonth(values[0].date),
            values.at(-1).date
          )
        )
        .join("g");

      month.filter((d, i) => i)
        .append("path")
        .attr("fill", "none")
        .attr("stroke", "#fff")
        .attr("stroke-width", 3)
        .attr("d", pathMonth);

      month.append("text")
        .attr(
          "x",
          d =>
            timeWeek.count(d3.utcYear(d), timeWeek.ceil(d)) *
              cellSize +
            2
        )
        .attr("y", -5)
        .text(formatMonth);
    });
  }, []);

  return (
    <svg
      ref={ref}
      style={{ background: "white", display: "block" }}
    />
  );
};

export default DJICalendarHeatmap;
