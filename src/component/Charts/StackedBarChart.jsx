import { useEffect, useRef } from "react";
import * as d3 from "d3";

const StackedBarChart = () => {
  const ref = useRef(null);

  useEffect(() => {
    const svg = d3.select(ref.current);
    svg.selectAll("*").remove();

    const width = 928;
    const height = 500;
    const margin = { top: 10, right: 10, bottom: 20, left: 40 };

    d3.csv("/us-population-state-age.csv", d3.autoType).then(raw => {
      //  Convert wide → long (same as Observable)
      const ages = raw.columns.slice(1);

      const data = ages.flatMap(age =>
        raw.map(d => ({
          state: d.name,
          age,
          population: d[age]
        }))
      );

      //  Stack preparation
      const series = d3.stack()
        .keys(d3.union(data.map(d => d.age)))
        .value(([, D], key) => D.get(key)?.population || 0)
        (
          d3.index(data, d => d.state, d => d.age)
        );

      //  Scales
      const x = d3.scaleBand()
        .domain(
          d3.groupSort(
            data,
            D => -d3.sum(D, d => d.population),
            d => d.state
          )
        )
        .range([margin.left, width - margin.right])
        .padding(0.1);

      const y = d3.scaleLinear()
        .domain([0, d3.max(series, s => d3.max(s, d => d[1]))])
        .nice()
        .range([height - margin.bottom, margin.top]);

      const color = d3.scaleOrdinal()
        .domain(series.map(d => d.key))
        .range(d3.schemeSpectral[series.length]);

      const formatValue = x =>
        isNaN(x) ? "N/A" : x.toLocaleString("en-US");

      svg
        .attr("viewBox", `0 0 ${width} ${height}`)
        .style("background", "white")
        .style("max-width", "100%");

      //  Bars
      svg.append("g")
        .selectAll("g")
        .data(series)
        .join("g")
        .attr("fill", d => color(d.key))
        .selectAll("rect")
        .data(D => D.map(d => (d.key = D.key, d)))
        .join("rect")
        .attr("x", d => x(d.data[0]))
        .attr("y", d => y(d[1]))
        .attr("height", d => y(d[0]) - y(d[1]))
        .attr("width", x.bandwidth())
        .append("title")
        .text(d =>
          `${d.data[0]} | ${d.key}\n${formatValue(
            d.data[1].get(d.key).population
          )}`
        );

      // 🔥 X axis
      svg.append("g")
        .attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x).tickSizeOuter(0))
        .call(g => g.selectAll(".domain").remove());

      // 🔥 Y axis
      svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y).ticks(null, "s"))
        .call(g => g.selectAll(".domain").remove());
    });
  }, []);

  return <svg ref={ref} />;
};

export default StackedBarChart;
