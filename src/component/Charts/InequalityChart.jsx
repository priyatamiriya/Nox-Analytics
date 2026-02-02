import React, { useEffect, useRef } from "react";
import * as d3 from "d3";

const InequalityChart = () => {
  const ref = useRef();

  useEffect(() => {
    const width = 928;
    const height = 640;
    const marginTop = 24;
    const marginRight = 10;
    const marginBottom = 34;
    const marginLeft = 40;

    const startColor = "#ff7f0e";
    const endColor = "#d62728";

    d3.csv("/metros.csv", d3.autoType).then((data) => {
      d3.select(ref.current).selectAll("*").remove();

      const padLinear = ([x0, x1], k) => {
        const dx = (x1 - x0) * k / 2;
        return [x0 - dx, x1 + dx];
      };

      const padLog = (x, k) =>
        padLinear(x.map(Math.log), k).map(Math.exp);

      const x = d3.scaleLog()
        .domain(
          padLog(
            d3.extent(data.flatMap(d => [d.POP_1980, d.POP_2015])),
            0.1
          )
        )
        .range([marginLeft, width - marginRight]);

      const y = d3.scaleLinear()
        .domain(
          padLinear(
            d3.extent(data.flatMap(d => [d.R90_10_1980, d.R90_10_2015])),
            0.1
          )
        )
        .range([height - marginBottom, marginTop]);

      const arc = (x1, y1, x2, y2) => {
        const r = Math.hypot(x2 - x1, y2 - y1) * 1.3;
        return `
          M ${x1},${y1}
          A ${r},${r} 0 0,1 ${x2},${y2}
        `;
      };

      const svg = d3.select(ref.current)
        .append("svg")
        .attr("viewBox", [0, 0, width, height])
        .style("max-width", "100%")
        .style("height", "auto");

      // Arrow
      svg.append("defs")
        .append("marker")
        .attr("id", "arrow")
        .attr("markerWidth", 10)
        .attr("markerHeight", 10)
        .attr("refX", 5)
        .attr("refY", 2.5)
        .attr("orient", "auto")
        .append("path")
        .attr("d", "M0,0v5l7,-2.5Z")
        .attr("fill", endColor);

      // Gradients
      const defs = svg.append("defs");

      data.forEach((d, i) => {
        const grad = defs.append("linearGradient")
          .attr("id", `grad-${i}`)
          .attr("gradientUnits", "userSpaceOnUse")
          .attr("x1", x(d.POP_1980))
          .attr("x2", x(d.POP_2015))
          .attr("y1", y(d.R90_10_1980))
          .attr("y2", y(d.R90_10_2015));

        grad.append("stop")
          .attr("stop-color", startColor)
          .attr("stop-opacity", 0.5);

        grad.append("stop")
          .attr("offset", "100%")
          .attr("stop-color", endColor);
      });

      // Grid
      svg.append("g")
        .attr("stroke", "currentColor")
        .attr("stroke-opacity", 0.1)
        .selectAll("line")
        .data(x.ticks())
        .join("line")
        .attr("x1", d => x(d))
        .attr("x2", d => x(d))
        .attr("y1", marginTop)
        .attr("y2", height - marginBottom);

      svg.append("g")
        .attr("stroke", "currentColor")
        .attr("stroke-opacity", 0.1)
        .selectAll("line")
        .data(y.ticks())
        .join("line")
        .attr("y1", d => y(d))
        .attr("y2", d => y(d))
        .attr("x1", marginLeft)
        .attr("x2", width - marginRight);

      // X Axis
      svg.append("g")
        .attr("transform", `translate(0,${height - marginBottom})`)
        .call(d3.axisBottom(x).ticks(width / 80, ".1s"))
        .call(g => g.select(".domain").remove())
        .append("text")
        .attr("x", width)
        .attr("y", 30)
        .attr("fill", "currentColor")
        .attr("text-anchor", "end")
        .text("Population →");

      // Y Axis
      svg.append("g")
        .attr("transform", `translate(${marginLeft},0)`)
        .call(d3.axisLeft(y))
        .call(g => g.select(".domain").remove())
        .append("text")
        .attr("x", -marginLeft)
        .attr("y", 12)
        .attr("fill", "currentColor")
        .attr("text-anchor", "start")
        .text("↑ Inequality");

      // Arcs
      svg.append("g")
        .attr("fill", "none")
        .selectAll("path")
        .data(data)
        .join("path")
        .attr("d", d =>
          arc(
            x(d.POP_1980),
            y(d.R90_10_1980),
            x(d.POP_2015),
            y(d.R90_10_2015)
          )
        )
        .attr("stroke", (_, i) => `url(#grad-${i})`)
        .attr("marker-end", "url(#arrow)")
        .attr("stroke-linecap", "round");

      // Start points (1980)
      svg.append("g")
        .selectAll("circle")
        .data(data)
        .join("circle")
        .attr("cx", d => x(d.POP_1980))
        .attr("cy", d => y(d.R90_10_1980))
        .attr("r", 1.75)
        .attr("fill", "currentColor")
        .attr("opacity", 0.6);

      // Labels
      svg.append("g")
        .attr("font-size", 10)
        .attr("font-family", "sans-serif")
        .attr("text-anchor", "middle")
        .attr("stroke", "white")
        .attr("stroke-width", 4)
        .attr("paint-order", "stroke fill")
        .selectAll("text")
        .data(data.filter(d => d.highlight))
        .join("text")
        .attr("x", d => x(d.POP_2015))
        .attr("y", d => y(d.R90_10_2015))
        .attr("dy", d =>
          d.R90_10_2015 > d.R90_10_1980 ? "-0.5em" : "1.2em"
        )
        .attr("fill", endColor)
        .attr("font-weight", 600)
        .text(d => d.nyt_display);
        //background colour
        svg.style("background", "#ffffff");

    });
  }, []);

  return <div ref={ref} />;
};

export default InequalityChart;
