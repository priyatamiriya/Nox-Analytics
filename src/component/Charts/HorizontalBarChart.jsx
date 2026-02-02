import { useEffect, useRef } from "react";
import * as d3 from "d3";

const HorizontalBarChart = () => {
  const ref = useRef();

  useEffect(() => {
    const svg = d3.select(ref.current);
    svg.selectAll("*").remove();

    //  LOAD CSV 
    d3.csv("/alphabet.csv").then(rows => {

      //  auto-detect columns
      const [letterCol, freqCol] = rows.columns;

      const data = rows
        .map(d => ({
          letter: d[letterCol],
          frequency: +String(d[freqCol]).replace("%", "")
        }))
        .filter(d => d.letter && !isNaN(d.frequency));

      
      const barHeight = 18;
      const margin = { top: 30, right: 40, bottom: 20, left: 40 };
      const width = 900;
      const height =
        Math.ceil((data.length + 0.1) * barHeight) +
        margin.top +
        margin.bottom;

      const sorted = [...data].sort(
        (a, b) => b.frequency - a.frequency
      );

      const x = d3.scaleLinear()
        .domain([0, d3.max(sorted, d => d.frequency)])
        .range([margin.left, width - margin.right]);

      const y = d3.scaleBand()
        .domain(sorted.map(d => d.letter))
        .range([margin.top, height - margin.bottom])
        .padding(0.35);

      const format = d3.format(".1%");

      svg
        .attr("viewBox", `0 0 ${width} ${height}`)
        .style("background", "white")
        .style("font", "11px sans-serif");

      
      svg.append("g")
        .selectAll("rect")
        .data(sorted)
        .join("rect")
        .attr("x", x(0))
        .attr("y", d => y(d.letter))
        .attr("height", y.bandwidth())
        .attr("fill", "#2563eb")
        .attr("width", 0)
        .transition()
        .duration(900)
        .ease(d3.easeCubicOut)
        .attr("width", d => x(d.frequency) - x(0));

      //  Value labels
      svg.append("g")
        .selectAll("text")
        .data(sorted)
        .join("text")
        .attr("x", d => x(d.frequency) - 4)
        .attr("y", d => y(d.letter) + y.bandwidth() / 2)
        .attr("dy", "0.35em")
        .attr("text-anchor", "end")
        .attr("fill", "white")
        .text(d => format(d.frequency))
        .filter(d => x(d.frequency) - x(0) < 35)
        .attr("x", d => x(d.frequency) + 4)
        .attr("text-anchor", "start")
        .attr("fill", "#111");

      // ⬆ X Axis
      svg.append("g")
        .attr("transform", `translate(0,${margin.top})`)
        .call(d3.axisTop(x).ticks(10, "%"))
        .call(g => g.select(".domain").remove());

      // ⬅️ Y Axis
      svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y).tickSize(0))
        .call(g => g.select(".domain").remove());

      //  Title
      svg.append("text")
        .attr("x", margin.left)
        .attr("y", 16)
        .attr("font-weight", 600)
        .text("Relative Frequency of Letters in English Language");
    });
  }, []);

  return <svg ref={ref} />;
};

export default HorizontalBarChart;
