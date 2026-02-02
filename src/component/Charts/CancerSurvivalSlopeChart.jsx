import { useEffect, useRef } from "react";
import * as d3 from "d3";

function dodge(positions, separation = 12, maxiter = 10) {
  positions = [...positions];
  const n = positions.length;
  if (n <= 1) return positions;

  for (let iter = 0; iter < maxiter; iter++) {
    let changed = false;
    for (let i = 1; i < n; i++) {
      const delta = positions[i] - positions[i - 1];
      if (delta < separation) {
        const shift = (separation - delta) / 2;
        positions[i - 1] -= shift;
        positions[i] += shift;
        changed = true;
      }
    }
    if (!changed) break;
  }
  return positions;
}

const CancerSurvivalSlopeChart = () => {
  const ref = useRef();

  useEffect(() => {
    const svg = d3.select(ref.current);
    svg.selectAll("*").remove();

    const width = 928;
    const height = 600;
    const marginTop = 40;
    const marginRight = 60;
    const marginBottom = 20;
    const marginLeft = 60;
    const padding = 6;

    d3.csv("/cancer.csv", d3.autoType).then(data => {
      const steps = ["5 Year", "10 Year", "15 Year", "20 Year"];

      const x = d3.scalePoint()
        .domain(steps)
        .range([marginLeft, width - marginRight])
        .padding(0.6);

      const y = d3.scaleLinear()
        .domain(d3.extent(data, d => d.survival))
        .nice()
        .range([height - marginBottom, marginTop]);

      const line = d3.line()
        .x(d => x(d.year))
        .y(d => y(d.survival));

      svg
        .attr("viewBox", `0 0 ${width} ${height}`)
        .style("background", "white")
        .style("font", "11px sans-serif");

      // X axis labels
      svg.append("g")
        .attr("text-anchor", "middle")
        .selectAll("g")
        .data(steps)
        .join("g")
        .attr("transform", d => `translate(${x(d)},25)`)
        .call(g => g.append("text").text(d => d).attr("font-weight", 600))
        .call(g => g.append("line").attr("y1", 5).attr("y2", 12).attr("stroke", "#000"));

      // Lines
      svg.append("g")
        .attr("fill", "none")
        .attr("stroke", "#000")
        .selectAll("path")
        .data(d3.group(data, d => d.name))
        .join("path")
        .attr("d", ([, values]) => line(values));

      // Labels per step
      svg.append("g")
        .selectAll("g")
        .data(d3.group(data, d => d.year))
        .join("g")
        .attr("transform", ([step]) =>
          `translate(${x(step) + (step === "5 Year" ? -padding : step === "20 Year" ? padding : 0)},0)`
        )
        .attr("text-anchor", ([step]) =>
          step === "5 Year" ? "end" : step === "20 Year" ? "start" : "middle"
        )
        .selectAll("text")
        .data(([step, values]) =>
          d3.zip(
            values.map(d =>
              step === "5 Year"
                ? `${d.name} ${d.survival}`
                : step === "20 Year"
                ? `${d.survival} ${d.name}`
                : `${d.survival}`
            ),
            dodge(values.map(d => y(d.survival)))
          )
        )
        .join("text")
        .attr("y", ([, y]) => y)
        .attr("dy", "0.35em")
        .text(([text]) => text)
        .attr("fill", "#000")
        .attr("stroke", "#fff")
        .attr("stroke-width", 4)
        .attr("paint-order", "stroke");
    });
  }, []);

  return <svg ref={ref} />;
};
 
export default CancerSurvivalSlopeChart;  
