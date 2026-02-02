import { useEffect, useRef } from "react";
import * as d3 from "d3";

const HorizontalStackedPopulationChart = () => {
  const ref = useRef(null);

  useEffect(() => {
    const svg = d3.select(ref.current);
    svg.selectAll("*").remove();

    const width = 928;
    const marginTop = 30;
    const marginRight = 10;
    const marginBottom = 0;
    const marginLeft = 30;

    d3.csv("/us-population-state-age.csv", d3.autoType).then(raw => {
      //  wide → long (same as Observable)
      const ages = raw.columns.slice(1);

      const data = ages.flatMap(age =>
        raw.map(d => ({
          state: d.name,
          age,
          population: d[age]
        }))
      );

      //  stack
      const series = d3.stack()
        .keys(d3.union(data.map(d => d.age)))
        .value(([, D], key) => D.get(key)?.population || 0)
        (
          d3.index(data, d => d.state, d => d.age)
        );

      // 🔥 dynamic height
      const height =
        series[0].length * 25 + marginTop + marginBottom;

      // 🔥 scales
      const x = d3.scaleLinear()
        .domain([0, d3.max(series, s => d3.max(s, d => d[1]))])
        .nice()
        .range([marginLeft, width - marginRight]);

      const y = d3.scaleBand()
        .domain(
          d3.groupSort(
            data,
            D => -d3.sum(D, d => d.population),
            d => d.state
          )
        )
        .range([marginTop, height - marginBottom])
        .padding(0.08);

      const color = d3.scaleOrdinal()
        .domain(series.map(d => d.key))
        .range(d3.schemeSpectral[series.length])
        .unknown("#ccc");

      const formatValue = x =>
        isNaN(x) ? "N/A" : x.toLocaleString("en-US");

      svg
        .attr("viewBox", `0 0 ${width} ${height}`)
        .style("background", "white")
        .style("max-width", "100%");

      // 🔥 bars
      svg.append("g")
        .selectAll("g")
        .data(series)
        .join("g")
        .attr("fill", d => color(d.key))
        .selectAll("rect")
        .data(D => D.map(d => (d.key = D.key, d)))
        .join("rect")
        .attr("x", d => x(d[0]))
        .attr("y", d => y(d.data[0]))
        .attr("width", d => x(d[1]) - x(d[0]))
        .attr("height", y.bandwidth())
        .append("title")
        .text(d =>
          `${d.data[0]} | ${d.key}\n${formatValue(
            d.data[1].get(d.key).population
          )}`
        );

      // 🔥 X axis (top)
      svg.append("g")
        .attr("transform", `translate(0,${marginTop})`)
        .call(d3.axisTop(x).ticks(width / 100, "s"))
        .call(g => g.selectAll(".domain").remove());

      // 🔥 Y axis
      svg.append("g")
        .attr("transform", `translate(${marginLeft},0)`)
        .call(d3.axisLeft(y).tickSizeOuter(0))
        .call(g => g.selectAll(".domain").remove());
    });
  }, []);

  return <svg ref={ref} />;
};

export default HorizontalStackedPopulationChart;
