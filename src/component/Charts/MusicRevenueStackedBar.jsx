import { useEffect, useRef } from "react";
import * as d3 from "d3";

const MusicRevenueStackedBar = () => {
  const ref = useRef(null);

  useEffect(() => {
    const svg = d3.select(ref.current);
    svg.selectAll("*").remove();

    const width = 928;
    const height = 500;
    const marginTop = 20;
    const marginRight = 30;
    const marginBottom = 30;
    const marginLeft = 30;

    //  COLORS (same as Observable)
    const colors = new Map([
      ["LP/EP", "#2A5784"],
      ["Vinyl Single", "#43719F"],
      ["8 - Track", "#5B8DB8"],
      ["Cassette", "#7AAAD0"],
      ["Cassette Single", "#9BC7E4"],
      ["Other Tapes", "#BADDF1"],
      ["Kiosk", "#E1575A"],
      ["CD", "#EE7423"],
      ["CD Single", "#F59D3D"],
      ["SACD", "#FFC686"],
      ["DVD Audio", "#9D7760"],
      ["Music Video (Physical)", "#F1CF63"],
      ["Download Album", "#7C4D79"],
      ["Download Single", "#9B6A97"],
      ["Ringtones & Ringbacks", "#BE89AC"],
      ["Download Music Video", "#D5A5C4"],
      ["Other Digital", "#EFC9E6"],
      ["Synchronization", "#BBB1AC"],
      ["Paid Subscription", "#24693D"],
      ["On-Demand Streaming (Ad-Supported)", "#398949"],
      ["Other Ad-Supported Streaming", "#61AA57"],
      ["SoundExchange Distributions", "#7DC470"],
      ["Limited Tier Paid Subscription", "#B4E0A7"]
    ]);

    //  LOAD LIVE CSV
    d3.csv("/music.csv").then(raw => {
      const data = raw.map(d => ({
        name: d.Format,
        year: +d.Year,
        value: +d["Revenue (Inflation Adjusted)"]
      }));

      // rollup same as Observable
      const rolled = d3.rollup(
        data,
        ([d]) => d,
        d => d.year,
        d => d.name
      );

      // stack
      const stack = d3.stack()
        .keys(colors.keys())
        .value((group, key) => group.get(key)?.value || 0)
        .order(d3.stackOrderReverse);

      const series = stack(rolled.values())
        .map(s => (s.forEach(d => d.data = d.data.get(s.key)), s));

      const years = Array.from(rolled.keys()).sort(d3.ascending);

      // scales
      const x = d3.scaleBand()
        .domain(years)
        .range([marginLeft, width - marginRight])
        .padding(0.1);

      const y = d3.scaleLinear()
        .domain([0, d3.max(series, s => d3.max(s, d => d[1]))])
        .nice()
        .range([height - marginBottom, marginTop]);

      const color = d3.scaleOrdinal()
        .domain(colors.keys())
        .range(colors.values());

      svg
        .attr("viewBox", `0 0 ${width} ${height}`)
        .style("max-width", "100%")
        .style("background", "white");

      const formatRevenue = x =>
        x / 1e9 >= 1 ? `${(x / 1e9).toFixed(2)}B` : `${(x / 1e6).toFixed(0)}M`;

      //  BARS
      svg.append("g")
        .selectAll("g")
        .data(series)
        .join("g")
        .attr("fill", d => color(d.key))
        .selectAll("rect")
        .data(d => d)
        .join("rect")
        .attr("x", d => x(d.data.year))
        .attr("y", d => y(d[1]))
        .attr("height", d => y(d[0]) - y(d[1]))
        .attr("width", x.bandwidth())
        .append("title")
        .text(d =>
`${d.data.name}, ${d.data.year}
${formatRevenue(d.data.value)}`
        );

      // axes
      svg.append("g")
        .attr("transform", `translate(0,${height - marginBottom})`)
        .call(d3.axisBottom(x).tickSizeOuter(0));

      svg.append("g")
        .attr("transform", `translate(${marginLeft},0)`)
        .call(d3.axisLeft(y).tickFormat(d => (d / 1e9).toFixed(0)))
        .call(g => g.select(".domain").remove())
        .call(g =>
          g.select(".tick:last-of-type text")
            .clone()
            .attr("x", 3)
            .attr("text-anchor", "start")
            .attr("font-weight", "bold")
            .text("Revenue (billions, adj.)")
        );
    });
  }, []);

  return <svg ref={ref} />;
};

export default MusicRevenueStackedBar;
