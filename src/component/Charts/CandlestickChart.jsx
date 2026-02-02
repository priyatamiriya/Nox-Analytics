import React, { useEffect, useRef } from "react";
import * as d3 from "d3";

export default function CandlestickChart() {
  const ref = useRef();

  useEffect(() => {
    d3.csv("/aapl.csv", d => ({
      date: new Date(d.date),
      close: +d.close
    })).then(data => {

      // SAFETY: remove bad rows
      data = data.filter(d => !isNaN(d.date) && !isNaN(d.close));

      const width = 1000;
      const height = 450;
      const margin = { top: 20, right: 30, bottom: 40, left: 70 };

      d3.select(ref.current).selectAll("*").remove();

      const x = d3.scaleTime()
        .domain(d3.extent(data, d => d.date))
        .range([margin.left, width - margin.right]);

      const y = d3.scaleLinear()
        .domain(d3.extent(data, d => d.close))
        .nice()
        .range([height - margin.bottom, margin.top]);

      const svg = d3.select(ref.current)
        .append("svg")
        .attr("width", width)
        .attr("height", height)
        .style("background", "#fff");

      // X Axis
      svg.append("g")
        .attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x))
        .call(g => g.select(".domain").remove());

      // Y Axis
      svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y))
        .call(g => g.select(".domain").remove());

      // LINE
      svg.append("path")
        .datum(data)
        .attr("fill", "none")
        .attr("stroke", "#4f46e5")
        .attr("stroke-width", 2)
        .attr("d",
          d3.line()
            .x(d => x(d.date))
            .y(d => y(d.close))
        );

      // POINTS (for clarity)
      svg.append("g")
        .selectAll("circle")
        .data(data)
        .join("circle")
        .attr("cx", d => x(d.date))
        .attr("cy", d => y(d.close))
        .attr("r", 2.5)
        .attr("fill", "#4f46e5");
    });
  }, []);

  return <div ref={ref}></div>;
}
