import React, { useEffect, useRef } from "react";
import * as d3 from "d3";

const MarimekkoChart = ({ csvPath = "/sales.csv" }) => {
  const svgRef = useRef();

  useEffect(() => {
    (async () => {
      const raw = await d3.csv(csvPath, d3.autoType);
      if (!raw || !raw.length) return;

      //  BUILD HIERARCHY MANUALLY (THIS FIXES EVERYTHING)
      const data = {
        name: "root",
        children: Array.from(
          d3.group(raw, d => d.market),
          ([market, values]) => ({
            name: market,
            children: values.map(d => ({
              name: d.segment,
              value: d.value
            }))
          })
        )
      };

      const width = 1000;
      const height = 500;
      const marginTop = 40;

      const svg = d3.select(svgRef.current);
      svg.selectAll("*").remove();

      svg
        .attr("width", width)
        .attr("height", height)
        .style("background", "#fff")
        .style("display", "block")
        .style("font-family", "sans-serif")
        .style("font-size", "11px");

      const root = d3.hierarchy(data).sum(d => d.value);

      d3.treemap()
        .tile(d3.treemapSliceDice)
        .size([width, height - marginTop])
        .round(true)(root);

      const color = d3.scaleOrdinal(d3.schemeCategory10);

    

      //  MARKETS
      const market = svg.selectAll(".market")
        .data(root.children)
        .join("g")
        .attr("transform", d => `translate(${d.x0},${d.y0 + marginTop})`);

      market.append("text")
        .attr("x", 4)
        .attr("y", -10)
        .attr("font-weight", "bold")
        .text(d => d.data.name);

      //  SEGMENTS
      const cell = market.selectAll(".cell")
        .data(d => d.children)
        .join("g")
        .attr("transform", d =>
          `translate(${d.x0 - d.parent.x0},${d.y0 - d.parent.y0})`
        );

      cell.append("rect")
        .attr("width", d => Math.max(1, d.x1 - d.x0 - 1))
        .attr("height", d => Math.max(1, d.y1 - d.y0 - 1))
        .attr("fill", d => color(d.data.name))
        .attr("stroke", "#fff");

      cell.append("text")
        .attr("x", 4)
        .attr("y", 14)
        .text(d => d.data.name);

      cell.append("text")
        .attr("x", 4)
        .attr("y", 28)
        .attr("fill", "#555")
        .text(d => d.value.toLocaleString());
    })();
  }, [csvPath]);

  return <svg ref={svgRef} />;
};

export default MarimekkoChart;
