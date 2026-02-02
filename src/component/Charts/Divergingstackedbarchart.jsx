import React, { useEffect, useRef } from "react";
import * as d3 from "d3";

const Divergingstackedbarchart = ({
  csvPath = "/politifact.csv",
}) => {
  const svgRef = useRef();

  useEffect(() => {
    (async () => {
      const categories = {
        "pants-fire": "Pants on fire!",
        false: "False",
        "mostly-false": "Mostly false",
        "barely-true": "Mostly false",
        "half-true": "Half true",
        "mostly-true": "Mostly true",
        true: "True",
      };

      //  Load CSV (LIVE)
      let data = await d3.csv(csvPath, ({ speaker, ruling, count }) =>
        categories[ruling]
          ? { name: speaker, category: categories[ruling], value: +count }
          : null
      );

      //  Normalize to percentage
      d3.rollup(
        data,
        (group) => {
          const sum = d3.sum(group, (d) => d.value);
          for (const d of group) d.value /= sum;
        },
        (d) => d.name
      );

      //  Meta
      const negatives = ["Pants on fire!", "False", "Mostly false"];
      const positives = ["Half true", "Mostly true", "True"];

      const signs = new Map([
        ...negatives.map((d) => [d, -1]),
        ...positives.map((d) => [d, +1]),
      ]);

      const bias = d3.sort(
        d3.rollup(
          data,
          (v) =>
            d3.sum(v, (d) => d.value * Math.min(0, signs.get(d.category))),
          (d) => d.name
        ),
        ([, a]) => a
      );

      //  Dimensions
      const width = 1000;
      const margin = { top: 40, right: 30, bottom: 0, left: 120 };
      const height = bias.length * 33 + margin.top + margin.bottom;

      const svg = d3.select(svgRef.current);
      svg.selectAll("*").remove();
      svg.attr("width", width).attr("height", height);

      //  Stack
      const series = d3
        .stack()
        .keys([...negatives.slice().reverse(), ...positives])
        .value(([, value], key) => signs.get(key) * (value.get(key) || 0))
        .offset(d3.stackOffsetDiverging)(
          d3.rollup(
            data,
            (data) => d3.rollup(data, ([d]) => d.value, (d) => d.category),
            (d) => d.name
          )
        );

      //  Scales
      const x = d3
        .scaleLinear()
        .domain(d3.extent(series.flat(2)))
        .range([margin.left, width - margin.right]);

      const y = d3
        .scaleBand()
        .domain(bias.map(([name]) => name))
        .range([margin.top, height - margin.bottom])
        .padding(2 / 33);

      const color = d3
        .scaleOrdinal()
        .domain([...negatives, ...positives])
        .range(
          d3.schemeSpectral[negatives.length + positives.length]
        );

      const format = d3.format(".0%");

      //  Bars
      svg
        .append("g")
        .selectAll("g")
        .data(series)
        .join("g")
        .attr("fill", (d) => color(d.key))
        .selectAll("rect")
        .data((d) => d.map((v) => ({ ...v, key: d.key })))
        .join("rect")
        .attr("x", (d) => x(d[0]))
        .attr("y", ({ data: [name] }) => y(name))
        .attr("width", (d) => x(d[1]) - x(d[0]))
        .attr("height", y.bandwidth())
        .append("title")
        .text(
          ({ key, data: [name, value] }) =>
            `${name}\n${format(value.get(key))} ${key}`
        );

      //  Axes
      svg
        .append("g")
        .attr("transform", `translate(0,${margin.top})`)
        .call(
          d3
            .axisTop(x)
            .ticks(width / 80)
            .tickFormat((d) => format(Math.abs(d)))
            .tickSizeOuter(0)
        )
        .call((g) => g.select(".domain").remove());

      svg
        .append("g")
        .call(d3.axisLeft(y).tickSizeOuter(0))
        .call((g) =>
          g
            .selectAll(".tick")
            .data(bias)
            .attr(
              "transform",
              ([name, min]) =>
                `translate(${x(min)},${y(name) + y.bandwidth() / 2})`
            )
        )
        .call((g) =>
          g.select(".domain").attr("transform", `translate(${x(0)},0)`)
        );
    })();
  }, [csvPath]);

  return <svg ref={svgRef} />;
};

export default Divergingstackedbarchart; 
