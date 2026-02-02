import { useEffect, useRef } from "react";
import * as d3 from "d3";

const DirectedChordDiagram1 = () => {
  const svgRef = useRef();

  useEffect(() => {
    const width = 600;
    const height = 600;
    const innerRadius = Math.min(width, height) * 0.5 - 70;
    const outerRadius = innerRadius + 10;

    // 🔥 clear old svg
    d3.select(svgRef.current).selectAll("*").remove();

    // 🔥 LIVE CSV LOAD (nee file)
    d3.csv("/flare-imports.csv", d => ({
      source: d.source,
      target: d.target,
      value: +d.value
    })).then(data => {

      // ✅ unique names
      const names = d3.sort(
        d3.union(data.map(d => d.source), data.map(d => d.target))
      );

      // ✅ index map
      const index = new Map(names.map((n, i) => [n, i]));

      // ✅ matrix
      const matrix = Array.from({ length: names.length }, () =>
        Array(names.length).fill(0)
      );

      data.forEach(({ source, target, value }) => {
        matrix[index.get(source)][index.get(target)] += value;
      });

      const chord = d3.chordDirected()
        .padAngle(10 / innerRadius)
        .sortSubgroups(d3.descending)
        .sortChords(d3.descending);

      const arc = d3.arc()
        .innerRadius(innerRadius)
        .outerRadius(outerRadius);

      const ribbon = d3.ribbonArrow()
        .radius(innerRadius - 1)
        .padAngle(1 / innerRadius);

      const colors = d3.quantize(d3.interpolateRainbow, names.length);

      const svg = d3.select(svgRef.current)
        .append("svg")
        .attr("width", width)
        .attr("height", height)
        .attr("viewBox", [-width / 2, -height / 2, width, height]);

      const chords = chord(matrix);

      // 🟢 GROUP ARCS
      const group = svg.append("g")
        .selectAll("g")
        .data(chords.groups)
        .join("g");

      group.append("path")
        .attr("fill", d => colors[d.index])
        .attr("d", arc);

      // 🏷️ LABELS
      group.append("text")
        .each(d => (d.angle = (d.startAngle + d.endAngle) / 2))
        .attr("dy", "0.35em")
        .attr("transform", d => `
          rotate(${(d.angle * 180 / Math.PI - 90)})
          translate(${outerRadius + 6})
          ${d.angle > Math.PI ? "rotate(180)" : ""}
        `)
        .attr("text-anchor", d => d.angle > Math.PI ? "end" : null)
        .text(d => names[d.index]);

      // 🔵 RIBBONS
      svg.append("g")
        .attr("fill-opacity", 0.75)
        .selectAll("path")
        .data(chords)
        .join("path")
        .attr("fill", d => colors[d.target.index])
        .attr("d", ribbon)
        .append("title")
        .text(d =>
          `${names[d.source.index]} → ${names[d.target.index]} (${d.source.value})`
        );
    });
  }, []);

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <h2 className="text-lg font-semibold mb-4">
        Chord Dependency Diagram 
      </h2>
      <svg ref={svgRef} width="100%" height="600" />
    </div>
  );
};

export default DirectedChordDiagram1;
