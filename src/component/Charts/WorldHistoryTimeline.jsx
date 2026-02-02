import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";

// Parse BC / AD
const parseYear = (v) => {
  if (!v) return NaN;
  const s = v.toString().trim().toUpperCase();
  if (s.includes("BC")) return -Number(s.replace(/[^0-9]/g, ""));
  if (s.includes("AD")) return Number(s.replace(/[^0-9]/g, ""));
  return Number(s.replace(/[^0-9]/g, ""));
};

// Auto column pick
const pickByKeyword = (obj, keywords) => {
  const key = Object.keys(obj).find(k =>
    keywords.some(w => k.toLowerCase().includes(w))
  );
  return key ? obj[key] : undefined;
};

const WorldHistoryTimeline = () => {
  const svgRef = useRef(null);
  const tooltipRef = useRef(null);

  const [sortBy, setSortBy] = useState("time");
  const [data, setData] = useState([]);

  // Load CSV
  useEffect(() => {
    d3.csv("/civilization timelines - civilization timelines.csv").then(raw => {
      const parsed = raw
        .map(d => ({
          name: pickByKeyword(d, ["civilization", "name"]),
          region: pickByKeyword(d, ["region"]),
          start: parseYear(pickByKeyword(d, ["start", "from"])),
          end: parseYear(pickByKeyword(d, ["end", "to"])),
        }))
        .filter(d =>
          d.name &&
          !isNaN(d.start) &&
          !isNaN(d.end) &&
          d.end > d.start
        );

      setData(parsed);
    });
  }, []);

  // Draw chart
  useEffect(() => {
    if (!data.length) return;

    const sorted = [...data].sort(
      sortBy === "time"
        ? (a, b) => a.start - b.start
        : (a, b) => d3.ascending(a.region, b.region) || a.start - b.start 
    );

    const margin = { top: 50, right: 30, bottom: 8, left: 360 };

    const width = 1000;
    const height = sorted.length * 34 + margin.top + margin.bottom;  

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    svg
      .attr("width", width)
      .attr("height", height)
      .style("display", "block") 
      .style("background", "#fff") 
      .style("font-family", "sans-serif")
      .style("font-size", "12px");

    const x = d3.scaleLinear()
      .domain([d3.min(sorted, d => d.start), d3.max(sorted, d => d.end)])
      .range([margin.left, width - margin.right]);

    const y = d3.scaleBand()
      .domain(sorted.map(d => d.name))
      .range([margin.top, height - margin.bottom])
      .padding(0.3);

    const color = d3.scaleOrdinal(d3.schemeTableau10);
    const tooltip = d3.select(tooltipRef.current);

    // Bars
    svg.append("g")
      .selectAll("rect")
      .data(sorted)
      .join("rect")
      .attr("x", d => x(d.start))
      .attr("y", d => y(d.name))
      .attr("width", d => Math.max(2, x(d.end) - x(d.start)))
      .attr("height", y.bandwidth())
      .attr("fill", d => color(d.region))
      .on("mousemove", (event, d) => {
        tooltip
          .style("opacity", 1)
          .html(
            `<strong>${d.name}</strong><br/>
             ${d.start < 0 ? Math.abs(d.start) + " BC" : d.start + " AD"}
             →
             ${d.end < 0 ? Math.abs(d.end) + " BC" : d.end + " AD"}`
          )
          .style("left", event.pageX + 10 + "px")
          .style("top", event.pageY + 10 + "px");
      })
      .on("mouseleave", () => tooltip.style("opacity", 0));

    // Y axis
    svg.append("g")
      .attr("transform", `translate(${margin.left},0)`)
      .call(d3.axisLeft(y).tickSize(0))
      .call(g => g.select(".domain").remove());

    // X axis
    svg.append("g")
      .attr("transform", `translate(0,${height - margin.bottom})`)
      .call(
        d3.axisBottom(x)
          .ticks(10)
          .tickFormat(d => (d < 0 ? `${Math.abs(d)} BC` : `${d} AD`))
      );

  }, [data, sortBy]);

 return (
  <>
    {/* DROPDOWN */}
    <select
      value={sortBy}
      onChange={e => setSortBy(e.target.value)}
      style={{ display: "block" }}
    >
      <option value="time">Time</option>
      <option value="region">Region</option>
    </select>

    {/* SVG */}
    <svg ref={svgRef} />

    {/* TOOLTIP */}
    <div
      ref={tooltipRef}
      style={{
        position: "fixed",   
        pointerEvents: "none",
        background: "rgba(0,0,0,0.75)",
        color: "#fff",
        padding: "6px 8px",
        borderRadius: 4,
        fontSize: 12,
        opacity: 0,
        zIndex: 9999
      }}
    />
  </>
);
};

export default WorldHistoryTimeline;
