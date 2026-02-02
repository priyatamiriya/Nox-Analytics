import React, { useEffect, useRef } from "react";
import * as d3 from "d3";

const StackedNormalizedBarChart = ({
  csvPath = "/us-population-state-age.csv",
}) => {
  const svgRef = useRef();

  useEffect(() => {
    d3.csv(csvPath, d3.autoType).then((data) => {
      console.log("CSV Loaded:", data);

      const width = 1000;
      const margin = { top: 40, right: 30, bottom: 20, left: 80 };

      const svg = d3.select(svgRef.current);
      svg.selectAll("*").remove();

      //  AGE GROUP KEYS (exclude "name")
      const ageKeys = Object.keys(data[0]).filter(
        (k) => k !== "name"
      );

      //  STACK (100% normalized)
      const series = d3
        .stack()
        .keys(ageKeys)
        .offset(d3.stackOffsetExpand)(data);

      const height =
        data.length * 25 + margin.top + margin.bottom;

      svg
        .attr("width", width)
        .attr("height", height);

      // Scales
      const x = d3
        .scaleLinear()
        .domain([0, 1])
        .range([margin.left, width - margin.right]);

      const y = d3
        .scaleBand()
        .domain(data.map((d) => d.name))
        .range([margin.top, height - margin.bottom])
        .padding(0.1);

      const color = d3
        .scaleOrdinal()
        .domain(ageKeys)
        .range(d3.schemeTableau10);

      //  DRAW BARS
      svg
        .append("g")
        .selectAll("g")
        .data(series)
        .join("g")
        .attr("fill", (d) => color(d.key))
        .selectAll("rect")
        .data((d) => d)
        .join("rect")
        .attr("x", (d) => x(d[0]))
        .attr("y", (d) => y(d.data.name))
        .attr("width", (d) => x(d[1]) - x(d[0]))
        .attr("height", y.bandwidth())
        .append("title")
        .text(
          (d, i, nodes) =>
            `${nodes[i].parentNode.__data__.key}: ${(
              (d[1] - d[0]) *
              100
            ).toFixed(1)}%`
        );

      // X Axis
      svg
        .append("g")
        .attr("transform", `translate(0,${margin.top})`)
        .call(d3.axisTop(x).ticks(5, "%"));

      // Y Axis
      svg
        .append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y));
    });
  }, [csvPath]);

  return <svg ref={svgRef} />;
};

export default StackedNormalizedBarChart;  
