import React, { useEffect, useRef } from "react";
import * as d3 from "d3";

export default function ParallelCoordinates() {
  const ref = useRef();

  useEffect(() => {
    d3.csv("/cars.csv", d3.autoType).then((data) => {
      console.log("CSV DATA:", data);

      const width = 1000;
      const height = 800;
      const margin = { top: 30, right: 20, bottom: 20, left: 20 };

      d3.select(ref.current).selectAll("*").remove();

      const keys = data.columns.slice(1);

      const y = d3.scalePoint()
        .domain(keys)
        .range([margin.top, height - margin.bottom]);

      const x = {};
      keys.forEach(k => {
        x[k] = d3.scaleLinear()
          .domain(d3.extent(data, d => d[k]))
          .range([margin.left, width - margin.right]);
      });

      const svg = d3.select(ref.current)
        .append("svg")
        .attr("width", width)
        .attr("height", height)
        .style("background", "#fff");

      /* ✅ GRADIENT ADDITION (ONLY NEW PART) */
      const defs = svg.append("defs");

      const gradient = defs.append("linearGradient")
        .attr("id", "violetBrown")
        .attr("gradientUnits", "userSpaceOnUse")
        .attr("x1", margin.left)
        .attr("x2", width - margin.right)
        .attr("y1", 0)
        .attr("y2", 0);

      gradient.append("stop")
        .attr("offset", "0%")
        .attr("stop-color", "#9568cfff"); // violet

      gradient.append("stop")
        .attr("offset", "100%")
        .attr("stop-color", "#3b2108ff"); // brown
      /* ✅ GRADIENT END */

      const line = d3.line()
        .x(d => x[d[0]](d[1]))
        .y(d => y(d[0]));

      svg.append("g")
        .selectAll("path")
        .data(data)
        .join("path")
        .attr("d", d =>
          line(keys.map(k => [k, d[k]]))
        )
        .attr("fill", "none")
        .attr("stroke", "url(#violetBrown)") 
        .attr("stroke-opacity", 0.3);

      svg.append("g")
        .selectAll("g")
        .data(keys)
        .join("g")
        .attr("transform", d => `translate(0,${y(d)})`)
        .each(function (d) {
          d3.select(this).call(d3.axisBottom(x[d]));
        })
        .append("text")
        .attr("x", margin.left)
        .attr("y", -8)
        .attr("fill", "#000")
        .attr("font-weight", 600)
        .text(d => d);
    });
  }, []);

  return <div ref={ref}></div>;
}
