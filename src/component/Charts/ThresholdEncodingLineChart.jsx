import { useEffect, useRef } from "react";
import * as d3 from "d3";

export default function ThresholdEncodingLineChart() {
  const ref = useRef(null);

  useEffect(() => {
    const svg = d3.select(ref.current);
    svg.selectAll("*").remove();

    const width = 928;
    const height = 500;
    const marginTop = 20;
    const marginRight = 30;
    const marginBottom = 40;
    const marginLeft = 50;

    // 🔥 LOAD LIVE CSV
    d3.csv("/temperature.csv", d => ({
      date: new Date(d.date),
      temperature: +d.temperature
    }))
      .then(raw => {
        const data = raw.filter(
          d =>
            d.date instanceof Date &&
            !isNaN(d.date) &&
            !isNaN(d.temperature)
        );

        if (!data.length) return;

        // Scales
        const x = d3.scaleUtc()
          .domain(d3.extent(data, d => d.date))
          .range([marginLeft, width - marginRight]);

        const y = d3.scaleLinear()
          .domain(d3.extent(data, d => d.temperature))
          .nice()
          .range([height - marginBottom, marginTop]);

        const line = d3.line()
          .curve(d3.curveStep)
          .defined(d => !isNaN(d.temperature))
          .x(d => x(d.date))
          .y(d => y(d.temperature));

        const threshold = d3.median(data, d => d.temperature);

        svg
          .attr("viewBox", `0 0 ${width} ${height}`)
          .style("background", "white")
          .style("max-width", "100%");

        // X Axis
        svg.append("g")
          .attr("transform", `translate(0,${height - marginBottom})`)
          .call(d3.axisBottom(x).ticks(width / 80))
          .call(g => g.select(".domain").remove());

        // Y Axis
        svg.append("g")
          .attr("transform", `translate(${marginLeft},0)`)
          .call(d3.axisLeft(y))
          .call(g => g.select(".domain").remove())
          .call(g =>
            g.select(".tick:last-of-type text")
              .clone()
              .attr("x", 3)
              .attr("text-anchor", "start")
              .attr("font-weight", "bold")
              .text("°F")
          );

        // 🔥 THRESHOLD GRADIENT (QA SAFE)
        const gradientId = "threshold-gradient";

        const gradient = svg.append("defs")
          .append("linearGradient")
          .attr("id", gradientId)
          .attr("gradientUnits", "userSpaceOnUse")
          .attr("x1", 0)
          .attr("y1", marginTop)
          .attr("x2", 0)
          .attr("y2", height - marginBottom);

        const t = y(threshold);

        gradient.append("stop")
          .attr("offset", `${(t - marginTop) / (height - marginTop - marginBottom) * 100}%`)
          .attr("stop-color", "red");

        gradient.append("stop")
          .attr("offset", `${(t - marginTop) / (height - marginTop - marginBottom) * 100}%`)
          .attr("stop-color", "black");

        // Line
        svg.append("path")
          .datum(data)
          .attr("fill", "none")
          .attr("stroke", `url(#${gradientId})`)
          .attr("stroke-width", 2)
          .attr("stroke-linejoin", "round")
          .attr("stroke-linecap", "round")
          .attr("d", line);
      })
      .catch(err => console.error("CSV load failed", err));
  }, []);

  return (
    <div>
      <div
        style={{
          background: "white",
          color: "black",
          padding: "6px 12px",
          borderRadius: "6px",
          marginBottom: "6px",
          fontWeight: 600,
          display: "inline-block"
        }}
      >
        Threshold Encoding – Temperature (°F)
      </div>

      <svg ref={ref} />
    </div>
  );
}
