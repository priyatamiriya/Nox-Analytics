import { useEffect, useRef } from "react";
import * as d3 from "d3";

const DirectedChordDiagram = () => {
  const svgRef = useRef();

  useEffect(() => {
    const width = 600;
    const height = 600;
    const outerRadius = Math.min(width, height) * 0.4;
    const innerRadius = outerRadius - 30;

    const svg = d3
      .select(svgRef.current)
      .attr("viewBox", [-width / 2, -height / 2, width, height]);

    svg.selectAll("*").remove();

    //  LIVE CSV LOAD 
    d3.csv("/debt.csv").then(data => {
      //  type cast
      data.forEach(d => {
        d.value = +d.value;
      });

      //  unique nodes
      const nodes = Array.from(
        new Set(data.flatMap(d => [d.source, d.target]))
      );

      //  index map
      const index = new Map(nodes.map((d, i) => [d, i]));

      //  build matrix
      const matrix = Array.from({ length: nodes.length }, () =>
        Array(nodes.length).fill(0)
      );

      data.forEach(d => {
        matrix[index.get(d.source)][index.get(d.target)] = d.value;
      });

      const color = d3.scaleOrdinal()
        .domain(d3.range(nodes.length))
        .range(d3.schemeCategory10);

      const chord = d3
        .chordDirected()
        .padAngle(0.05)
        .sortSubgroups(d3.descending);

      const arc = d3
        .arc()
        .innerRadius(innerRadius)
        .outerRadius(outerRadius);

      const ribbon = d3
        .ribbonArrow()
        .radius(innerRadius - 1)
        .padAngle(1 / innerRadius);

      const chords = chord(matrix);

      // 🟢 OUTER ARCS
      const group = svg
        .append("g")
        .selectAll("g")
        .data(chords.groups)
        .enter()
        .append("g");

      group
        .append("path")
        .attr("fill", d => color(d.index))
        .attr("d", arc);

      group
        .append("title")
        .text(d => nodes[d.index]);

      // 🔵 INNER RIBBONS
      svg
        .append("g")
        .selectAll("path")
        .data(chords)
        .enter()
        .append("path")
        .attr("d", ribbon)
        .attr("fill", d => color(d.source.index))
        .attr("opacity", 0.8)
        .append("title")
        .text(d =>
          `${nodes[d.source.index]} → ${nodes[d.target.index]}
Value: ${d.source.value}`
        );
    });
  }, []);

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <h2 className="text-lg font-semibold mb-4">
        Directed Chord Diagram 
      </h2>
      <svg ref={svgRef} width="100%" height="600" />
    </div>
  );
};

export default DirectedChordDiagram;
