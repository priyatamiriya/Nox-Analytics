import { useEffect, useRef } from "react";
import * as d3 from "d3";

const ProjectCompletionBarChart = () => {
  const ref = useRef(null);

  useEffect(() => {
    const svg = d3.select(ref.current);
    svg.selectAll("*").remove();

    const width = 1000;
    const height = 350;
    const margin = { top: 30, right: 30, bottom: 30, left: 200 };

    svg.attr("width", width).attr("height", height);

    
    svg.append("rect")
      .attr("width", width)
      .attr("height", height)
      .attr("fill", "white");

    //  FETCH CSV
    fetch("/alphabet.csv")
      .then(res => res.text())
      .then(text => {
        const rows = d3.csvParse(text);

        //  AUTO-DETECT COLUMNS
        const columns = rows.columns;
        const labelCol = columns[0];
        const valueCol = columns[1];

        //  SHOW WHICH COLUMNS USED
        svg.append("text")
          .attr("x", 10)
          .attr("y", 20)
          .attr("fill", "green")
          .text(`Using columns: ${labelCol}, ${valueCol}`);

        const data = rows
          .map(d => ({
            label: d[labelCol],
            value: Number(String(d[valueCol]).replace("%", "").trim())
          }))
          .filter(d => d.label && !isNaN(d.value));

        if (data.length === 0) {
          svg.append("text")
            .attr("x", 10)
            .attr("y", 50)
            .attr("fill", "red")
            .text("NO VALID NUMERIC DATA FOUND");
          return;
        }

        const x = d3.scaleLinear()
          .domain([0, d3.max(data, d => d.value)])
          .range([margin.left, width - margin.right]);

        const y = d3.scaleBand()
          .domain(data.map(d => d.label))
          .range([margin.top, height - margin.bottom])
          .padding(0.3);

        //  BARS
        svg.append("g")
          .selectAll("rect")
          .data(data)
          .enter()
          .append("rect")
          .attr("x", margin.left)
          .attr("y", d => y(d.label))
          .attr("width", d => x(d.value) - margin.left)
          .attr("height", y.bandwidth())
          .attr("fill", "steelblue");

        // axes
        svg.append("g")
          .attr("transform", `translate(0,${margin.top})`)
          .call(d3.axisTop(x));

        svg.append("g")
          .attr("transform", `translate(${margin.left},0)`)
          .call(d3.axisLeft(y));
      });

  }, []);

  return (
    <svg
      ref={ref}
      style={{ display: "block", background: "white" }}
    />
  );
};

export default ProjectCompletionBarChart;
