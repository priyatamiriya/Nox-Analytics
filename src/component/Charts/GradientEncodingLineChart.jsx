import { useEffect, useRef } from "react";
import * as d3 from "d3";

export default function GradientEncodingLineChart() {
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

    // LOAD LIVE CSV (QA SAFE)
    d3.csv("/temperature.csv", d => ({
      date: new Date(d.date),
      temperature: +d.temperature
    }))
      .then(data => {
        //  HARD FILTER (NO NaN / NO undefined)
        const cleanData = data.filter(
          d => d.date instanceof Date && !isNaN(d.date) && !isNaN(d.temperature)
        );

        if (!cleanData.length) {
          console.error("No valid temperature data");
          return;
        }

        // Scales
        const x = d3.scaleUtc()
          .domain(d3.extent(cleanData, d => d.date))
          .range([marginLeft, width - marginRight]);

        const y = d3.scaleLinear()
          .domain(d3.extent(cleanData, d => d.temperature))
          .nice()
          .range([height - marginBottom, marginTop]);

        const color = d3.scaleSequential(
          y.domain(),
          d3.interpolateTurbo
        );

        const line = d3.line()
          .curve(d3.curveStep)
          .defined(d => !isNaN(d.temperature))
          .x(d => x(d.date))
          .y(d => y(d.temperature));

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
              .append("tspan")
              .text(" °F")
          );

        // 🔥 GRADIENT (Observable-style, QA safe)
        const gradientId = "temperature-gradient";

        const gradient = svg.append("defs")
          .append("linearGradient")
          .attr("id", gradientId)
          .attr("gradientUnits", "userSpaceOnUse")
          .attr("x1", 0)
          .attr("y1", height - marginBottom)
          .attr("x2", 0)
          .attr("y2", marginTop);

        d3.ticks(0, 1, 12).forEach(t => {
          gradient.append("stop")
            .attr("offset", `${t * 100}%`)
            .attr("stop-color", color(
              y.invert(
                height - marginBottom - t * (height - marginTop - marginBottom)
              )
            ));
        });

        // Line path
        svg.append("path")
          .datum(cleanData)
          .attr("fill", "none")
          .attr("stroke", `url(#${gradientId})`)
          .attr("stroke-width", 2)
          .attr("stroke-linejoin", "round")
          .attr("stroke-linecap", "round")
          .attr("d", line);
      })
      .catch(err => {
        console.error("CSV load failed", err);
      });

  }, []);

  return (
    <div>
      <div
        style={{
          background: "white",
          display: "inline-block",
          padding: "6px 12px",
          borderRadius: "6px",
          marginBottom: "6px",
          fontWeight: 600
        }}
      >
        Gradient Encoding – Temperature (°F)
      </div>

      <svg ref={ref} />
    </div>
  );
}
