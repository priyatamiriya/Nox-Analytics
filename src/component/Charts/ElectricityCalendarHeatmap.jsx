import { useEffect, useRef } from "react";
import * as d3 from "d3";

const ElectricityCalenderHeatmap = () => {
  const ref = useRef(null);

  useEffect(() => {
    const svg = d3.select(ref.current);
    svg.selectAll("*").remove();

    const cellSize = 14;          // small cells
    const hours = d3.range(24);   // 0–23
    const margin = { top: 40, right: 20, bottom: 30, left: 80 };

    const parseDate = d3.utcParse("%Y-%m-%dT%H:%M");

    d3.csv("/pge-electric-data.csv", d => ({
      date: parseDate(`${d.DATE}T${d["START TIME"]}`),
      usage: +d.USAGE
    })).then(data => {
      data = data.filter(d => d.date && !isNaN(d.usage));

      //  Filter only one year (2019 like Observable)
      data = data.filter(d => d.date.getUTCFullYear() === 2019);

      const days = d3.utcDays(
        d3.utcYear(data[0].date),
        d3.utcYear.offset(d3.utcYear(data[0].date), 1)
      );

      const height =
        days.length * cellSize + margin.top + margin.bottom;
      const width =
        hours.length * cellSize + margin.left + margin.right;

      svg
        .attr("viewBox", `0 0 ${width} ${height}`)
        .style("background", "white")
        .style("font", "10px sans-serif");

      //  scales
      const x = d3.scaleBand()
        .domain(hours)
        .range([margin.left, width - margin.right]);

      const y = d3.scaleBand()
        .domain(days.map(d => +d))
        .range([margin.top, height - margin.bottom]);

      //  color scale (same logic)
      let [min, max] = d3.extent(data, d => d.usage);
      let color;
      if (min < 0) {
        max = Math.max(-min, max);
        color = d3.scaleDiverging([-max, 0, max], t =>
          d3.interpolateRdBu(1 - t)
        );
      } else {
        color = d3.scaleSequential([0, max], d3.interpolateReds);
      }

      //  draw cells
      svg.append("g")
        .selectAll("rect")
        .data(data)
        .join("rect")
        .attr("x", d => x(d.date.getUTCHours()))
        .attr("y", d => y(+d3.utcDay(d.date)))
        .attr("width", x.bandwidth() - 1)
        .attr("height", y.bandwidth() - 1)
        .attr("fill", d => color(d.usage))
        .append("title")
        .text(d =>
          `${d3.utcFormat("%b %d, %I %p")(d.date)}\nUsage: ${d.usage}`
        );

      // X Axis (hours)
      svg.append("g")
        .attr("transform", `translate(0,${margin.top - 5})`)
        .call(
          d3.axisTop(x)
            .tickValues(hours)
            .tickFormat(h => h === 0 ? "12 AM" :
              h < 12 ? `${h} AM` :
              h === 12 ? "12 PM" :
              `${h - 12} PM`)
        )
        .call(g => g.select(".domain").remove());

      // Y Axis (months only)
      svg.append("g")
        .attr("transform", `translate(${margin.left - 6},0)`)
        .call(
          d3.axisLeft(y)
            .tickValues(
              d3.utcMonths(d3.utcYear(days[0]), d3.utcYear.offset(days[0], 1))
                .map(d => +d)
            )
            .tickFormat(d3.utcFormat("%b"))
        )
        .call(g => g.select(".domain").remove());
    });
  }, []);

  return (
    <svg
      ref={ref}
      style={{ display: "block", overflow: "visible" }}
    />
  );
};

export default ElectricityCalenderHeatmap;
