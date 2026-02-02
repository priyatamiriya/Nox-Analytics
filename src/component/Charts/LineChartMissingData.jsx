import { useEffect, useRef } from "react";
import * as d3 from "d3";

const LineChartMissingData = () => {
  const ref = useRef(null);

  useEffect(() => {
    const svg = d3.select(ref.current);
    svg.selectAll("*").remove();

    const width = 928;
    const height = 500;
    const margin = { top: 20, right: 30, bottom: 30, left: 40 };   

    svg
      .attr("viewBox", `0 0 ${width} ${height}`)
      .style("background", "white");

   
    svg.append("text")
      .attr("x", 20)
      .attr("y", 30)
      .text("");

    d3.csv("/aapl.csv").then(raw => {
      svg.append("text")
        .attr("x", 20)
        .attr("y", 55)
        .text(` ${raw.length}`);

     
      const aapl = raw
        .map(d => ({
          date: new Date(d.Date || d.date),
          close: +d.Close || +d.close
        }))
        .filter(d => !isNaN(d.date) && !isNaN(d.close));

      svg.append("text")
        .attr("x", 20)
        .attr("y", 80)
        .text(` ${aapl.length}`);

      // simulate missing data   
      const aaplMissing = aapl.map(d => ({
        ...d,
        close: d.date.getMonth() < 3 ? NaN : d.close
      }));

      //  USE scaleTime (not UTC)   
      const x = d3.scaleTime()
        .domain(d3.extent(aapl, d => d.date))
        .range([margin.left, width - margin.right]);

      const y = d3.scaleLinear()
        .domain([0, d3.max(aapl, d => d.close)])
        .nice()
        .range([height - margin.bottom, margin.top]);

      const line = d3.line()
        .defined(d => !isNaN(d.close))
        .x(d => x(d.date))
        .y(d => y(d.close));

      // axes    
      svg.append("g")
        .attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x));

      svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y));

      // interpolated line
      svg.append("path")
        .attr("fill", "none")
        .attr("stroke", "#ccc")
        .attr("stroke-width", 1.5)
        .attr("d", line(aaplMissing.filter(d => !isNaN(d.close))));

      // line with gaps
      svg.append("path")
        .attr("fill", "none")
        .attr("stroke", "steelblue")
        .attr("stroke-width", 1.8)
        .attr("d", line(aaplMissing));
    });
  }, []);

  return <svg ref={ref} />;
}; 

export default LineChartMissingData;   
