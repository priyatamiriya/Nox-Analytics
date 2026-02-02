import { useEffect, useRef } from "react";
import * as d3 from "d3";

const VaccineHeatmap = () => {
  const ref = useRef(null);

  useEffect(() => {
    const svg = d3.select(ref.current);
    svg.selectAll("*").remove();

    d3.json("/vaccines (1).json").then(raw => {
      //  EXACT DATA PATH
      const dataset = raw[0].data.values.data;

      const names = [
        "Alaska","Ala.","Ark.","Ariz.","Calif.","Colo.","Conn.","D.C.","Del.",
        "Fla.","Ga.","Hawaii","Iowa","Idaho","Ill.","Ind.","Kan.","Ky.","La.",
        "Mass.","Md.","Maine","Mich.","Minn.","Mo.","Miss.","Mont.","N.C.",
        "N.D.","Neb.","N.H.","N.J.","N.M","Nev.","N.Y.","Ohio","Okla.","Ore.",
        "Pa.","R.I.","S.C.","S.D.","Tenn.","Texas","Utah","Va.","Vt.","Wash.",
        "Wis.","W.Va.","Wyo."
      ];

      const values = [];
      const year0 = d3.min(dataset, d => d[0]);
      const year1 = d3.max(dataset, d => d[0]);
      const years = d3.range(year0, year1 + 1);

      for (const [year, i, value] of dataset) {
        if (value == null) continue;
        (values[i] || (values[i] = []))[year - year0] = value;
      }

      const marginTop = 20;
      const marginRight = 1;
      const marginBottom = 40;
      const marginLeft = 40;
      const rowHeight = 16;
      const width = 928;
      const height = rowHeight * names.length + marginTop + marginBottom;

      svg
        .attr("viewBox", `0 0 ${width} ${height}`)
        .attr("width", width)
        .attr("height", height)
        .style("background", "white")
        .style("font", "10px sans-serif");

      const x = d3.scaleLinear()
        .domain([year0, year1 + 1])
        .range([marginLeft, width - marginRight]);

      const y = d3.scaleBand()
        .domain(names)
        .range([marginTop, height - marginBottom]);

      const color = d3.scaleSequentialSqrt(
        [0, d3.max(values, d => d3.max(d))],
        d3.interpolatePuRd
      );

      // X Axis (top)
      svg.append("g")
        .attr("transform", `translate(0,${marginTop})`)
        .call(d3.axisTop(x).ticks(10, "d"))
        .call(g => g.select(".domain").remove());

      // Y Axis
      svg.append("g")
        .attr("transform", `translate(${marginLeft},0)`)
        .call(d3.axisLeft(y).tickSize(0))
        .call(g => g.select(".domain").remove());

      //  CELLS
      svg.append("g")
        .selectAll("g")
        .data(values)
        .join("g")
        .attr("transform", (d, i) => `translate(0,${y(names[i])})`)
        .selectAll("rect")
        .data(d => d)
        .join("rect")
        .attr("x", (d, i) => x(years[i]) + 1)
        .attr("width", (d, i) => x(years[i] + 1) - x(years[i]) - 1)
        .attr("height", y.bandwidth() - 1)
        .attr("fill", d =>
          d == null ? "#eee" : d === 0 ? "#fff" : color(d)
        )
        .append("title")
        .text((d, i) =>
          `${years[i]}: ${d == null ? "N/A" : d + " cases"}`
        );
    });
  }, []);

  return <svg ref={ref} />;
};

export default VaccineHeatmap;
