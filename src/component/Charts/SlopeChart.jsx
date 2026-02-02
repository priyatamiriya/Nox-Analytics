import { useEffect, useRef } from "react";
import * as d3 from "d3";

function dodge(positions, separation = 10, maxiter = 10, maxerror = 0.1) {
  positions = Array.from(positions);
  const n = positions.length;
  if (n <= 1) return positions;

  const index = d3.range(n);
  for (let iter = 0; iter < maxiter; ++iter) {
    index.sort((i, j) => positions[i] - positions[j]);
    let error = 0;
    for (let i = 1; i < n; ++i) {
      const delta = positions[index[i]] - positions[index[i - 1]];
      if (delta < separation) {
        const adjust = (separation - delta) / 2;
        positions[index[i - 1]] -= adjust;
        positions[index[i]] += adjust;
        error = Math.max(error, adjust);
      }
    }
    if (error < maxerror) break;
  }
  return positions;
}

const SlopeChart = () => {  
  const ref = useRef(null);

  useEffect(() => {
    const svg = d3.select(ref.current);
    svg.selectAll("*").remove();

    const width = 900;
    const height = 600;
    const margin = { top: 40, right: 140, bottom: 20, left: 140 };
    const labelPadding = 6;

    d3.csv("/government-receipts-of-gdp.csv").then(raw => {
      const data = raw
        .map(d => ({
          country: d.country,
          v1970: +d["1970"],
          v1979: +d["1979"]
        }))
        .filter(d => isFinite(d.v1970) && isFinite(d.v1979));

      const x = d3.scalePoint()
        .domain(["1970", "1979"])
        .range([margin.left, width - margin.right])
        .padding(0.5);

      const y = d3.scaleLinear()
        .domain(d3.extent(data.flatMap(d => [d.v1970, d.v1979])))
        .nice()
        .range([height - margin.bottom, margin.top]);

      svg
        .attr("viewBox", `0 0 ${width} ${height}`)
        .style("background", "white")
        .style("font", "9px sans-serif");

      // Year labels
      svg.append("text")
        .attr("x", x("1970"))
        .attr("y", margin.top - 15)
        .attr("text-anchor", "middle")
        .attr("font-weight", 600)
        .text("1970");

      svg.append("text")
        .attr("x", x("1979"))
        .attr("y", margin.top - 15)
        .attr("text-anchor", "middle")
        .attr("font-weight", 600)
        .text("1979");

      // Lines
      svg.append("g")
        .attr("stroke", "#777")
        .attr("fill", "none")
        .selectAll("path")
        .data(data)
        .join("path")
        .attr("d", d =>
          `M${x("1970")},${y(d.v1970)}L${x("1979")},${y(d.v1979)}`
        );

      // LEFT LABELS (1970)
      const leftPositions = dodge(data.map(d => y(d.v1970)));

      svg.append("g")
        .selectAll("text.left")
        .data(d3.zip(data, leftPositions))
        .join("text")
        .attr("x", x("1970") - labelPadding)
        .attr("y", d => d[1])
        .attr("dy", "0.35em")
        .attr("text-anchor", "end")
        .text(d => `${d[0].country} ${d[0].v1970}`);

      // RIGHT LABELS (1979)
      const rightPositions = dodge(data.map(d => y(d.v1979)));

      svg.append("g")
        .selectAll("text.right")
        .data(d3.zip(data, rightPositions))
        .join("text")
        .attr("x", x("1979") + labelPadding)
        .attr("y", d => d[1])
        .attr("dy", "0.35em")
        .attr("text-anchor", "start")
        .text(d => `${d[0].v1979} ${d[0].country}`);
    });
  }, []);

  return (
    <div style={{ background: "#fff", padding: 20 }}>
      <h3>Government Receipts (% of GDP)</h3>
      <svg ref={ref} />
    </div>
  );
};

export default SlopeChart;
