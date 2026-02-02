import { useEffect, useRef } from "react";
import * as d3 from "d3";

export default function VariableColorLineChart() {
  const ref = useRef();

  useEffect(() => {
    const svg = d3.select(ref.current);
    svg.selectAll("*").remove();

    const width = 1000;
    const height = 500;
    const margin = { top: 20, right: 20, bottom: 40, left: 50 };

    // CONDITIONS COLOR MAP
    const conditions = new Map([
      ["CLR", "deepskyblue"],
      ["FEW", "lightskyblue"],
      ["SCT", "lightblue"],
      ["BKN", "#aaaaaa"],
      ["OVC", "#666666"],
      ["VV", "#666666"]
    ]);

    d3.csv("/fcm.csv", d => ({
      date: new Date(d.date),
      temperature: +d.temperature,
      condition: d.condition?.trim()
    })).then(data => {

      //  SAFETY FILTER (NO NaN)
      const clean = data.filter(d =>
        d.date instanceof Date &&
        !isNaN(d.temperature) &&
        conditions.has(d.condition)
      );

      console.log("ROWS:", clean.length);
      if (!clean.length) return;

      const x = d3.scaleUtc()
        .domain(d3.extent(clean, d => d.date))
        .range([margin.left, width - margin.right]);

      const y = d3.scaleLinear()
        .domain(d3.extent(clean, d => d.temperature))
        .nice()
        .range([height - margin.bottom, margin.top]);

      svg
        .attr("width", width)
        .attr("height", height)
        .style("background", "white");

      // AXES
      svg.append("g")
        .attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x).ticks(8));

      svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y));

      // GRID
      svg.append("g")
        .attr("stroke", "#000")
        .attr("stroke-opacity", 0.1)
        .selectAll("line")
        .data(y.ticks())
        .join("line")
        .attr("x1", margin.left)
        .attr("x2", width - margin.right)
        .attr("y1", d => y(d))
        .attr("y2", d => y(d));

      //  LINE GENERATOR
      const line = d3.line()
        .curve(d3.curveStep)
        .x(d => x(d.date))
        .y(d => y(d.temperature));

      //  GRADIENT
      const gradientId = "temp-gradient";

      const gradient = svg.append("defs")
        .append("linearGradient")
        .attr("id", gradientId)
        .attr("gradientUnits", "userSpaceOnUse")
        .attr("x1", margin.left)
        .attr("x2", width - margin.right);

      gradient.selectAll("stop")
        .data(clean)
        .join("stop")
        .attr("offset", d =>
          (x(d.date) - margin.left) / (width - margin.left - margin.right)
        )
        .attr("stop-color", d => conditions.get(d.condition));

      //  PATH
      svg.append("path")
        .datum(clean)
        .attr("fill", "none")
        .attr("stroke", `url(#${gradientId})`)
        .attr("stroke-width", 2.5)
        .attr("stroke-linejoin", "round")
        .attr("stroke-linecap", "round")
        .attr("d", line);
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
        marginBottom: "8px",
        fontWeight: "600"
      }}
    >
      Variable-Color Temperature Line
    </div>

    <svg ref={ref} />
  </div>
);

}
