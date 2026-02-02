import { useEffect, useRef } from "react";
import * as d3 from "d3";

const MultiLineUnemploymentChart = () => {
  const ref = useRef(null);

  useEffect(() => {
    const svg = d3.select(ref.current);
    svg.selectAll("*").remove();

    const width = 928;
    const height = 600;
    const margin = { top: 20, right: 20, bottom: 30, left: 40 };

    svg
      .attr("viewBox", `0 0 ${width} ${height}`)
      .style("background", "white")
      .style("font", "10px sans-serif");

    // 🔥 Load LIVE CSV
    d3.csv("/bls-metro-unemployment.csv", d => ({
      division: d.division,
      date: new Date(d.date),
      unemployment: +d.unemployment
    })).then(unemployment => {

      // safety filter
      unemployment = unemployment.filter(
        d => d.date instanceof Date && !isNaN(d.date)
      );

      // scales
      const x = d3.scaleUtc()
        .domain(d3.extent(unemployment, d => d.date))
        .range([margin.left, width - margin.right]);

      const y = d3.scaleLinear()
        .domain([0, d3.max(unemployment, d => d.unemployment)])
        .nice()
        .range([height - margin.bottom, margin.top]);

      // axes
      svg.append("g")
        .attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x).ticks(width / 80).tickSizeOuter(0));

      svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y))
        .call(g => g.select(".domain").remove())
        .call(g => g.append("text")
          .attr("x", -margin.left)
          .attr("y", 10)
          .attr("fill", "currentColor")
          .attr("text-anchor", "start")
          .attr("font-weight", 600)
          .text("↑ Unemployment (%)"));

      // 🔥 group by division
      const series = d3.groups(unemployment, d => d.division);

      const line = d3.line()
        .x(d => x(d.date))
        .y(d => y(d.unemployment));

      // draw lines
      const paths = svg.append("g")
        .attr("fill", "none")
        .attr("stroke", "steelblue")
        .attr("stroke-width", 1.5)
        .selectAll("path")
        .data(series)
        .join("path")
        .attr("d", d => line(d[1]))
        .style("mix-blend-mode", "multiply");

      // 🔥 interaction dot
      const dot = svg.append("g")
        .attr("display", "none");

      dot.append("circle").attr("r", 3);
      dot.append("text")
        .attr("y", -8)
        .attr("text-anchor", "middle");

      const points = unemployment.map(d => [
        x(d.date),
        y(d.unemployment),
        d.division,
        d
      ]);

      svg
        .on("pointerenter", () => {
          paths.style("stroke", "#ddd");
          dot.attr("display", null);
        })
        .on("pointermove", (event) => {
          const [xm, ym] = d3.pointer(event);
          const i = d3.leastIndex(points, p =>
            Math.hypot(p[0] - xm, p[1] - ym)
          );
          const [px, py, division] = points[i];

          paths
            .style("stroke", d => d[0] === division ? "steelblue" : "#ddd")
            .filter(d => d[0] === division)
            .raise();

          dot.attr("transform", `translate(${px},${py})`);
          dot.select("text").text(division);
        })
        .on("pointerleave", () => {
          paths.style("stroke", "steelblue");
          dot.attr("display", "none");
        });
    });
  }, []);

  return <svg ref={ref} />;
};

export default MultiLineUnemploymentChart;
