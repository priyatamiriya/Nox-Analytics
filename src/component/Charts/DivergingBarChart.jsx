import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";

const DivergingBarChart = () => {
  const ref = useRef(null);
  const [metric, setMetric] = useState("relative"); // "absolute" | "relative"

  useEffect(() => {
    const svg = d3.select(ref.current);
    svg.selectAll("*").remove();

    const width = 928;
    const barHeight = 25;
    const margin = { top: 30, right: 60, bottom: 10, left: 60 };

    d3.tsv("/state-population-2010-2019.tsv", d3.autoType).then(states => {
      
      const data = d3.sort(states, d => d[2019] - d[2010]).map(d => ({
        State: d.State,
        value:
          metric === "absolute"
            ? d[2019] - d[2010]
            : (d[2019] - d[2010]) / d[2010]
      }));

      const height =
        Math.ceil((data.length + 0.1) * barHeight) +
        margin.top +
        margin.bottom;

      // scales
      const x = d3.scaleLinear()
        .domain(d3.extent(data, d => d.value))
        .nice()
        .range([margin.left, width - margin.right]);

      const y = d3.scaleBand()
        .domain(data.map(d => d.State))
        .range([margin.top, height - margin.bottom])
        .padding(0.1);

      const format = d3.format(metric === "absolute" ? "+,d" : "+.1%");
      const tickFormat =
        metric === "absolute"
          ? d3.formatPrefix("+.1", 1e6)
          : d3.format("+.0%");

      svg
        .attr("viewBox", `0 0 ${width} ${height}`)
        .style("background", "white")
        .style("font", "10px sans-serif")
        .style("max-width", "100%");

      // 🔥 bars
      svg.append("g")
        .selectAll("rect")
        .data(data)
        .join("rect")
        .attr("fill", d => d3.schemeRdBu[3][d.value > 0 ? 2 : 0])
        .attr("x", d => x(Math.min(d.value, 0)))
        .attr("y", d => y(d.State))
        .attr("width", d => Math.abs(x(d.value) - x(0)))
        .attr("height", y.bandwidth());

      // 🔥 value labels
      svg.append("g")
        .selectAll("text")
        .data(data)
        .join("text")
        .attr("x", d => x(d.value) + Math.sign(d.value) * 4)
        .attr("y", d => y(d.State) + y.bandwidth() / 2)
        .attr("dy", "0.35em")
        .attr("text-anchor", d => (d.value < 0 ? "end" : "start"))
        .text(d => format(d.value));

      //  top axis + grid
      svg.append("g")
        .attr("transform", `translate(0,${margin.top})`)
        .call(d3.axisTop(x).ticks(width / 80).tickFormat(tickFormat))
        .call(g =>
          g.selectAll(".tick line")
            .clone()
            .attr("y2", height - margin.top - margin.bottom)
            .attr("stroke-opacity", 0.1)
        )
        .call(g => g.select(".domain").remove());

      //  y axis at zero
      svg.append("g")
        .attr("transform", `translate(${x(0)},0)`)
        .call(d3.axisLeft(y).tickSize(0).tickPadding(6))
        .call(g =>
          g.selectAll(".tick text")
            .filter((_, i) => data[i].value < 0)
            .attr("text-anchor", "start")
            .attr("x", 6)
        )
        .call(g => g.select(".domain").remove());
    });
  }, [metric]);

  return (
    <div>
      <div style={{ marginBottom: 8 }}>
        <button onClick={() => setMetric("absolute")}>Absolute</button>
        <button onClick={() => setMetric("relative")} style={{ marginLeft: 8 }}>
          Relative
        </button>
      </div>
      <svg ref={ref} />
    </div>
  );
};

export default DivergingBarChart;
